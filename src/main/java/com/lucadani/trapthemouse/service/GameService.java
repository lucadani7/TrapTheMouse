package com.lucadani.trapthemouse.service;

import com.lucadani.trapthemouse.ai.MouseAIFactory;
import com.lucadani.trapthemouse.domain.GameMode;
import com.lucadani.trapthemouse.domain.PlayerRole;
import com.lucadani.trapthemouse.dto.GameStateDto;
import com.lucadani.trapthemouse.model.Difficulty;
import com.lucadani.trapthemouse.model.GameStatus;
import com.lucadani.trapthemouse.model.HexBoard;
import com.lucadani.trapthemouse.model.HexCoord;
import com.lucadani.trapthemouse.solver.ChocoBoardGenerator;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import reactor.core.publisher.Flux;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class GameService {
    private final ChocoBoardGenerator boardGenerator = new ChocoBoardGenerator();
    private final Map<String, GameSession> sessions = new ConcurrentHashMap<>();

    public GameStateDto startSinglePlayerGame(Difficulty difficulty, String playerId) {
        Difficulty effectiveDifficulty = difficulty != null ? difficulty : Difficulty.MEDIUM;
        HexBoard board = boardGenerator.generate(effectiveDifficulty);
        GameSession session = new GameSession(GameMode.PLAYER_VS_AI, effectiveDifficulty, board, playerId, PlayerRole.TRAPPER);
        sessions.put(session.getGameId(), session);
        session.emitCurrentState();
        return session.toDto();
    }

    public GameStateDto createMultiplayerGame(Difficulty difficulty, String creatorId, PlayerRole creatorRole) {
        Difficulty effectiveDifficulty = difficulty != null ? difficulty : Difficulty.MEDIUM;
        PlayerRole effectiveRole = creatorRole != null ? creatorRole : PlayerRole.TRAPPER;
        HexBoard board = boardGenerator.generate(effectiveDifficulty);
        GameSession session = new GameSession(GameMode.MULTIPLAYER, effectiveDifficulty, board, creatorId, effectiveRole);
        sessions.put(session.getGameId(), session);
        session.emitCurrentState();
        return session.toDto();
    }

    public GameStateDto joinMultiplayerGame(String gameId, String playerId) {
        GameSession session = getSessionOrThrow(gameId);
        synchronized (session) {
            if (!session.joinSecondPlayer(playerId)) {
                throw new IllegalStateException("Cannot join match: game is already full, invalid, or not in MULTIPLAYER mode.");
            }
            session.touch();
            session.emitCurrentState();
            return session.toDto();
        }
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

            if (session.getMode() == GameMode.PLAYER_VS_AI) {
                handleSinglePlayerTurn(session, target);
            } else {
                handleMultiplayerTurn(session, target);
            }

            session.touch();
            session.emitCurrentState();
            return session.toDto();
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

    private void handleMultiplayerTurn(GameSession session, HexCoord target) {
        HexBoard board = session.getBoard();
        if (session.getCurrentTurn() == PlayerRole.TRAPPER) {
            if (board.placeWall(target)) {
                session.incrementMoves();
                session.setStatus(evaluateStatus(board));
                if (session.getStatus() == GameStatus.IN_PROGRESS) {
                    session.switchTurn();
                }
            }
        } else {
            if (board.moveMouse(target)) {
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