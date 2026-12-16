package com.lucadani.trapthemouse.service;

import com.lucadani.trapthemouse.ai.MouseAIFactory;
import com.lucadani.trapthemouse.domain.GameMode;
import com.lucadani.trapthemouse.domain.PlayerRole;
import com.lucadani.trapthemouse.dto.DailyPuzzleStatusDto;
import com.lucadani.trapthemouse.dto.GameStateDto;
import com.lucadani.trapthemouse.dto.MatchmakingStatusDto;
import com.lucadani.trapthemouse.model.Difficulty;
import com.lucadani.trapthemouse.model.GameStatus;
import com.lucadani.trapthemouse.model.HexBoard;
import com.lucadani.trapthemouse.model.HexCoord;
import com.lucadani.trapthemouse.persistence.PlayerProfileEntity;
import com.lucadani.trapthemouse.security.AuthenticatedPlayerContext;
import com.lucadani.trapthemouse.solver.ChocoBoardGenerator;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.ZonedDateTime;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentLinkedDeque;
import java.util.concurrent.ThreadLocalRandom;

@Service
public class GameService {
    private record QueuedPlayer(
        String playerId,
        Difficulty preferredDifficulty,
        AuthenticatedPlayerContext.ClerkUserInfo account,
        long enqueuedAtMs
    ) {}

    private record MatchedAssignment(String gameId, PlayerRole assignedRole) {}

    private final ChocoBoardGenerator boardGenerator = new ChocoBoardGenerator();
    private final Map<String, GameSession> sessions = new ConcurrentHashMap<>();
    private final Deque<QueuedPlayer> matchmakingQueue = new ConcurrentLinkedDeque<>();
    private final Map<String, MatchedAssignment> matchedAssignments = new ConcurrentHashMap<>();
    private final Set<String> dailyAttemptsInMemory = ConcurrentHashMap.newKeySet();
    private final PlayerStatsService playerStatsService;

    public GameService(PlayerStatsService playerStatsService) {
        this.playerStatsService = playerStatsService;
    }

    public DailyPuzzleStatusDto getDailyPuzzleStatus(String playerId) {
        var accountOpt = AuthenticatedPlayerContext.currentUser();
        String todayStr = LocalDate.now(ZoneOffset.UTC).toString();
        String accountKey = accountOpt.map(AuthenticatedPlayerContext.ClerkUserInfo::userId).orElse(playerId);
        boolean memAttempted = dailyAttemptsInMemory.contains(todayStr + ":" + accountKey);
        return playerStatsService.getDailyPuzzleStatus(accountOpt.orElse(null), memAttempted);
    }

    public GameStateDto startDailyPuzzleGame(String playerId) {
        ZonedDateTime nowUtc = ZonedDateTime.now(ZoneOffset.UTC);
        int hour = nowUtc.getHour();
        if (hour != 3 && hour != 12 && hour != 21) {
            throw new IllegalStateException("Daily Puzzle wave is closed. Join during 03:00, 12:00, or 21:00 UTC.");
        }

        String todayStr = nowUtc.toLocalDate().toString();
        var accountOpt = AuthenticatedPlayerContext.currentUser();
        String accountKey = accountOpt.map(AuthenticatedPlayerContext.ClerkUserInfo::userId).orElse(playerId);
        String attemptKey = todayStr + ":" + accountKey;

        DailyPuzzleStatusDto statusDto = playerStatsService.getDailyPuzzleStatus(
            accountOpt.orElse(null),
            dailyAttemptsInMemory.contains(attemptKey)
        );
        if (statusDto.alreadyAttemptedToday() || !dailyAttemptsInMemory.add(attemptKey)) {
            throw new IllegalStateException("You have already used your 1 Daily Puzzle attempt for " + todayStr + " UTC.");
        }

        accountOpt.ifPresent(acc -> playerStatsService.markDailyPuzzleAttempted(acc, todayStr));

        Difficulty dailyDiff = statusDto.difficulty();
        long seed = Objects.hash("TRAP_DAILY_UTC", todayStr) * 1000003L;
        HexBoard board = boardGenerator.generateDeterministic(dailyDiff, seed);

        GameSession session = new GameSession(GameMode.DAILY_PUZZLE, dailyDiff, board, playerId, PlayerRole.TRAPPER);
        accountOpt.ifPresent(session::setCreatorAccount);
        sessions.put(session.getGameId(), session);
        session.emitCurrentState();
        return session.toDto();
    }

    public GameStateDto startSinglePlayerGame(Difficulty difficulty, String playerId) {
        Difficulty effectiveDifficulty = difficulty != null ? difficulty : Difficulty.MEDIUM;
        HexBoard board = boardGenerator.generate(effectiveDifficulty);
        GameSession session = new GameSession(GameMode.PLAYER_VS_AI, effectiveDifficulty, board, playerId, PlayerRole.TRAPPER);
        AuthenticatedPlayerContext.currentUser().ifPresent(session::setCreatorAccount);
        sessions.put(session.getGameId(), session);
        session.emitCurrentState();
        return session.toDto();
    }

    public GameStateDto createMultiplayerGame(Difficulty difficulty, String creatorId, PlayerRole creatorRole) {
        Difficulty effectiveDifficulty = difficulty != null ? difficulty : Difficulty.MEDIUM;
        PlayerRole effectiveRole = creatorRole != null ? creatorRole : PlayerRole.TRAPPER;
        HexBoard board = boardGenerator.generate(effectiveDifficulty);
        GameSession session = new GameSession(GameMode.MULTIPLAYER, effectiveDifficulty, board, creatorId, effectiveRole);
        AuthenticatedPlayerContext.currentUser().ifPresent(session::setCreatorAccount);
        sessions.put(session.getGameId(), session);
        session.emitCurrentState();
        return session.toDto();
    }

    public GameStateDto joinMultiplayerGame(String gameId, String playerId) {
        GameSession session = getSessionOrThrow(gameId);
        synchronized (session) {
            AuthenticatedPlayerContext.ClerkUserInfo account = AuthenticatedPlayerContext.currentUser().orElse(null);
            if (!session.joinSecondPlayer(playerId, account)) {
                throw new IllegalStateException("Cannot join match: game is already full, invalid, or not in MULTIPLAYER mode.");
            }
            session.touch();
            session.emitCurrentState();
            return session.toDto();
        }
    }

    public synchronized MatchmakingStatusDto findOrPollQuickMatch(String playerId, Difficulty preferredDifficulty) {
        MatchedAssignment existingMatch = matchedAssignments.remove(playerId);
        if (existingMatch != null) {
            GameSession existingSession = sessions.get(existingMatch.gameId());
            if (existingSession != null && existingSession.getStatus() == GameStatus.IN_PROGRESS) {
                return MatchmakingStatusDto.matched(existingSession.toDto(), existingMatch.assignedRole());
            }
        }

        long staleCutoff = System.currentTimeMillis() - 45_000L;
        matchmakingQueue.removeIf(q -> q.enqueuedAtMs() < staleCutoff);

        QueuedPlayer currentInQueue = null;
        for (QueuedPlayer q : matchmakingQueue) {
            if (q.playerId().equals(playerId)) {
                currentInQueue = q;
                break;
            }
        }

        AuthenticatedPlayerContext.ClerkUserInfo myAccount = AuthenticatedPlayerContext.currentUser().orElse(null);
        Difficulty effectiveDiff = preferredDifficulty != null ? preferredDifficulty : Difficulty.MEDIUM;

        QueuedPlayer opponent = null;
        for (QueuedPlayer q : matchmakingQueue) {
            if (!q.playerId().equals(playerId) && q.preferredDifficulty() == effectiveDiff) {
                opponent = q;
                break;
            }
        }

        if (opponent != null) {
            matchmakingQueue.remove(opponent);
            if (currentInQueue != null) {
                matchmakingQueue.remove(currentInQueue);
            }

            boolean iAmTrapper = ThreadLocalRandom.current().nextBoolean();
            PlayerRole myRole = iAmTrapper ? PlayerRole.TRAPPER : PlayerRole.MOUSE;
            PlayerRole opponentRole = iAmTrapper ? PlayerRole.MOUSE : PlayerRole.TRAPPER;

            HexBoard board = boardGenerator.generate(effectiveDiff);
            GameSession session = new GameSession(GameMode.MULTIPLAYER, effectiveDiff, board, playerId, myRole);
            session.setCreatorAccount(myAccount);
            session.joinSecondPlayer(opponent.playerId(), opponent.account());
            sessions.put(session.getGameId(), session);
            session.emitCurrentState();

            matchedAssignments.put(opponent.playerId(), new MatchedAssignment(session.getGameId(), opponentRole));
            return MatchmakingStatusDto.matched(session.toDto(), myRole);
        }

        if (currentInQueue != null) {
            matchmakingQueue.remove(currentInQueue);
        }
        matchmakingQueue.addLast(new QueuedPlayer(playerId, effectiveDiff, myAccount, System.currentTimeMillis()));
        return MatchmakingStatusDto.searching();
    }

    public synchronized void cancelQuickMatch(String playerId) {
        matchmakingQueue.removeIf(q -> q.playerId().equals(playerId));
        matchedAssignments.remove(playerId);
    }

    public GameStateDto getGameState(String gameId) {
        GameSession session = getSessionOrThrow(gameId);
        synchronized (session) {
            return session.toDto();
        }
    }

    public Flux<GameStateDto> subscribeToGame(String gameId) {
        return getSessionOrThrow(gameId).stateStream();
    }

    public GameStateDto makeMove(String gameId, String playerId, int row, int col) {
        GameSession session = getSessionOrThrow(gameId);
        synchronized (session) {
            if (!session.isReadyToStart()) {
                throw new IllegalStateException("Waiting for opponent to join...");
            }
            if (session.getStatus() != GameStatus.IN_PROGRESS) {
                return session.toDto();
            }

            validatePlayerTurn(session, playerId);
            HexCoord target = new HexCoord(row, col);

            if (session.getMode() == GameMode.PLAYER_VS_AI || session.getMode() == GameMode.DAILY_PUZZLE) {
                handleSinglePlayerTurn(session, target);
            } else {
                handleMultiplayerTurn(session, target, true);
                if (session.getStatus() != GameStatus.IN_PROGRESS) {
                    finalizeMultiplayerRound(session, null);
                }
            }

            if (session.getStatus() != GameStatus.IN_PROGRESS && session.markStatsRecorded()) {
                persistCompletedMatchStats(session);
            }

            session.touch();
            session.emitCurrentState();
            return session.toDto();
        }
    }

    public GameStateDto forfeitMultiplayerGame(String gameId, String playerId) {
        GameSession session = getSessionOrThrow(gameId);
        synchronized (session) {
            if (session.getMode() != GameMode.MULTIPLAYER) {
                throw new IllegalStateException("Forfeit 1953 protocol applies only to Multiplayer matches.");
            }
            if (!session.isReadyToStart() || session.getStatus() != GameStatus.IN_PROGRESS) {
                return session.toDto();
            }
            if (!playerId.equals(session.getPlayer1Id()) && !playerId.equals(session.getPlayer2Id())) {
                throw new IllegalStateException("You are not a participant in this match.");
            }

            session.applyForfeitSweep(playerId);
            if (session.markStatsRecorded()) {
                persistCompletedMatchStats(session);
            }

            session.touch();
            session.emitCurrentState();
            return session.toDto();
        }
    }

    @Scheduled(fixedRate = 500)
    public void enforceMultiplayerTurnTimers() {
        long now = System.currentTimeMillis();
        for (GameSession session : sessions.values()) {
            if (session.getMode() != GameMode.MULTIPLAYER || !session.isReadyToStart()) {
                continue;
            }
            Long matchDeadline = session.getMatchDeadlineEpochMs();
            Long turnDeadline = session.getTurnDeadlineEpochMs();
            boolean matchExpired = matchDeadline != null && now >= matchDeadline;
            boolean turnExpired = turnDeadline != null && now >= turnDeadline;

            if (!matchExpired && !turnExpired) {
                continue;
            }

            synchronized (session) {
                if (session.getStatus() != GameStatus.IN_PROGRESS) {
                    continue;
                }
                long currentNow = System.currentTimeMillis();
                Long curMatchDeadline = session.getMatchDeadlineEpochMs();
                Long curTurnDeadline = session.getTurnDeadlineEpochMs();

                if (curMatchDeadline != null && currentNow >= curMatchDeadline) {
                    session.setStatus(GameStatus.MOUSE_WON);
                    finalizeMultiplayerRound(session, "30s Blitz timer expired — The Mouse survived!");
                } else if (curTurnDeadline != null && currentNow >= curTurnDeadline) {
                    int timeouts = session.recordTimeoutForCurrentTurn();
                    if (timeouts >= 2) {
                        PlayerRole timedOutRole = session.getCurrentTurn();
                        if (timedOutRole == PlayerRole.TRAPPER) {
                            session.setStatus(GameStatus.MOUSE_WON);
                            finalizeMultiplayerRound(session, "Trapper timed out twice.");
                        } else {
                            session.setStatus(GameStatus.PLAYER_WON);
                            finalizeMultiplayerRound(session, "Mouse timed out twice.");
                        }
                    } else {
                        performRandomValidMoveForCurrentTurn(session);
                        if (session.getStatus() != GameStatus.IN_PROGRESS) {
                            finalizeMultiplayerRound(session, null);
                        }
                    }
                } else {
                    continue;
                }

                if (session.getStatus() != GameStatus.IN_PROGRESS && session.markStatsRecorded()) {
                    persistCompletedMatchStats(session);
                }

                session.touch();
                session.emitCurrentState();
            }
        }
    }

    private void finalizeMultiplayerRound(GameSession session, String roundSummary) {
        GameStatus roundOutcome = session.getStatus();
        HexBoard nextBoard = boardGenerator.generate(session.getDifficulty());
        session.handleMultiplayerRoundCompletion(roundOutcome, nextBoard, roundSummary);
    }

    private void performRandomValidMoveForCurrentTurn(GameSession session) {
        HexBoard board = session.getBoard();
        List<HexCoord> allCoords = new ArrayList<>(
            board.getGrid().stream()
                .map(c -> c.coord())
                .toList()
        );
        Collections.shuffle(allCoords);

        if (session.getCurrentTurn() == PlayerRole.TRAPPER) {
            for (HexCoord candidate : allCoords) {
                if (board.placeWall(candidate)) {
                    session.incrementMoves();
                    session.setStatus(evaluateStatus(board));
                    if (session.getStatus() == GameStatus.IN_PROGRESS) {
                        session.switchTurn();
                    }
                    return;
                }
            }
        } else {
            for (HexCoord candidate : allCoords) {
                if (board.moveMouse(candidate)) {
                    session.setLastMouseMove(candidate);
                    session.setStatus(evaluateStatus(board));
                    if (session.getStatus() == GameStatus.IN_PROGRESS) {
                        session.switchTurn();
                    }
                    return;
                }
            }
            session.setStatus(GameStatus.PLAYER_WON);
        }
    }

    private void persistCompletedMatchStats(GameSession session) {
        boolean trapperWon = session.getStatus() == GameStatus.PLAYER_WON;
        if (session.getMode() == GameMode.DAILY_PUZZLE) {
            var trapperAcc = session.getTrapperAccount();
            if (trapperAcc != null) {
                LocalDate todayUtc = LocalDate.now(ZoneOffset.UTC);
                var outcome = playerStatsService.recordDailyPuzzleResult(
                    trapperAcc,
                    todayUtc.toString(),
                    todayUtc.minusDays(1).toString(),
                    session.getDifficulty(),
                    trapperWon,
                    session.getMovesCount()
                );
                session.setDailyOutcomeDetails(
                    outcome.aiBonusEarned(),
                    outcome.dmzPardonPvpDelta(),
                    outcome.newDailyStreak()
                );
            }
            return;
        }

        if (session.getMode() == GameMode.PLAYER_VS_AI) {
            var trapperAcc = session.getTrapperAccount();
            if (trapperAcc != null) {
                playerStatsService.recordTrainingMatch(
                    trapperAcc.userId(),
                    trapperAcc.displayName(),
                    trapperAcc.avatarUrl(),
                    session.getDifficulty(),
                    trapperWon,
                    session.getMovesCount()
                );
            }
        } else {
            var p1Acc = session.getPlayer1Account();
            var p2Acc = session.getPlayer2Account();
            int p1Prev = p1Acc != null ? playerStatsService.getCurrentPvpRating(p1Acc.userId()) : 0;
            int p2Prev = p2Acc != null ? playerStatsService.getCurrentPvpRating(p2Acc.userId()) : 0;

            String forfeitedUserId = null;
            if (session.getForfeitedByPlayerId() != null) {
                if (session.getForfeitedByPlayerId().equals(session.getPlayer1Id()) && p1Acc != null) {
                    forfeitedUserId = p1Acc.userId();
                } else if (session.getForfeitedByPlayerId().equals(session.getPlayer2Id()) && p2Acc != null) {
                    forfeitedUserId = p2Acc.userId();
                }
            }

            playerStatsService.recordMultiplayerMatch(
                session.getTrapperAccount(),
                session.getMouseAccount(),
                session.getDifficulty(),
                trapperWon,
                session.getTotalSeriesMoves(),
                forfeitedUserId
            );

            int p1After = p1Acc != null ? playerStatsService.getCurrentPvpRating(p1Acc.userId()) : p1Prev;
            int p2After = p2Acc != null ? playerStatsService.getCurrentPvpRating(p2Acc.userId()) : p2Prev;
            int p1Delta = p1After - p1Prev;
            int p2Delta = p2After - p2Prev;

            String specialTag = null;
            if (forfeitedUserId != null) {
                specialTag = "FORFEIT_1953";
            } else {
                boolean p1Won = (trapperWon && session.getPlayer1Id().equals(session.getTrapperPlayerId()))
                    || (!trapperWon && session.getPlayer1Id().equals(session.getMousePlayerId()));
                int winnerPrev = p1Won ? p1Prev : p2Prev;
                int loserPrev = p1Won ? p2Prev : p1Prev;
                if (winnerPrev < 0 && loserPrev >= 600) {
                    specialTag = "HEROIC_UPSET_MASTER";
                } else if (winnerPrev < 0 && loserPrev >= 100) {
                    specialTag = "HEROIC_UPSET_TIER";
                }
            }

            session.setPvpOutcomeDetails(
                forfeitedUserId != null && session.getForfeitedByPlayerId().equals(session.getPlayer1Id()) ? -PlayerProfileEntity.FORFEIT_1953_PENALTY : p1Delta,
                forfeitedUserId != null && session.getForfeitedByPlayerId().equals(session.getPlayer2Id()) ? -PlayerProfileEntity.FORFEIT_1953_PENALTY : p2Delta,
                specialTag
            );
        }
    }

    @Scheduled(fixedRate = 300_000)
    public void evictExpiredSessions() {
        Instant cutoff = Instant.now().minus(Duration.ofMinutes(30));
        sessions.entrySet().removeIf(entry -> entry.getValue().getLastActivity().isBefore(cutoff));
    }

    private void handleSinglePlayerTurn(GameSession session, HexCoord wallCoord) {
        HexBoard board = session.getBoard();
        if (board.placeWall(wallCoord)) {
            session.incrementMoves();
            session.setStatus(evaluateStatus(board));

            if (session.getStatus() == GameStatus.IN_PROGRESS) {
                MouseAIFactory.forDifficulty(session.getDifficulty())
                        .chooseNextMove(board)
                        .ifPresentOrElse(nextPos -> applyMouseMove(session, nextPos), () -> session.setStatus(GameStatus.PLAYER_WON));
            }
        }
    }

    private void handleMultiplayerTurn(GameSession session, HexCoord target, boolean manualMove) {
        HexBoard board = session.getBoard();
        if (session.getCurrentTurn() == PlayerRole.TRAPPER) {
            if (board.placeWall(target)) {
                if (manualMove) {
                    session.resetTimeoutsForCurrentTurn();
                }
                session.incrementMoves();
                session.setStatus(evaluateStatus(board));
                if (session.getStatus() == GameStatus.IN_PROGRESS) {
                    session.switchTurn();
                }
            }
        } else {
            if (board.moveMouse(target)) {
                if (manualMove) {
                    session.resetTimeoutsForCurrentTurn();
                }
                session.setLastMouseMove(target);
                session.setStatus(evaluateStatus(board));
                if (session.getStatus() == GameStatus.IN_PROGRESS) {
                    session.switchTurn();
                }
            }
        }
    }

    private void applyMouseMove(GameSession session, HexCoord nextPos) {
        HexBoard board = session.getBoard();
        if (board.moveMouse(nextPos)) {
            session.setLastMouseMove(nextPos);
            session.setStatus(evaluateStatus(board));
        }
    }

    private void validatePlayerTurn(GameSession session, String playerId) {
        String expectedPlayerId = (session.getCurrentTurn() == PlayerRole.TRAPPER) ? session.getTrapperPlayerId() : session.getMousePlayerId();
        if (!expectedPlayerId.equals(playerId)) {
            throw new IllegalStateException("Hold on, it's not your turn yet!");
        }
    }

    private GameStatus evaluateStatus(HexBoard board) {
        return switch (board) {
            case HexBoard b when b.isMouseOnEdge() -> GameStatus.MOUSE_WON;
            case HexBoard b when b.isMouseTrapped() -> GameStatus.PLAYER_WON;
            default -> GameStatus.IN_PROGRESS;
        };
    }

    private GameSession getSessionOrThrow(String gameId) {
        GameSession session = sessions.get(gameId);
        if (session == null) {
            throw new IllegalArgumentException(String.format("Match with ID %s does not exist.", gameId));
        }
        return session;
    }
}
