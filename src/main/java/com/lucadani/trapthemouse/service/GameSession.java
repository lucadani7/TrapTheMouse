package com.lucadani.trapthemouse.service;

import com.lucadani.trapthemouse.domain.GameMode;
import com.lucadani.trapthemouse.domain.PlayerRole;
import com.lucadani.trapthemouse.dto.DiceDuelDto;
import com.lucadani.trapthemouse.dto.GameStateDto;
import com.lucadani.trapthemouse.model.Difficulty;
import com.lucadani.trapthemouse.model.GameStatus;
import com.lucadani.trapthemouse.model.HexBoard;
import com.lucadani.trapthemouse.model.HexCoord;
import com.lucadani.trapthemouse.security.AuthenticatedPlayerContext;
import java.time.Instant;
import java.util.UUID;
import java.util.concurrent.ThreadLocalRandom;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Sinks;

public class GameSession {
  public static final int MULTIPLAYER_TURN_SECONDS = 5;
  public static final int MULTIPLAYER_MATCH_SECONDS = 30;

  /** Pause before rounds 2 and 3, so players can see their new role before the clocks start. */
  public static final int ROUND_INTRO_SECONDS = 4;

  /** Longer pause for round 3, so players can follow the Dice Duel. */
  public static final int DICE_INTRO_SECONDS = 7;

  private final String gameId;
  private final GameMode mode;
  private final Difficulty difficulty;
  private HexBoard board;
  private final Sinks.Many<GameStateDto> stateSink;
  private volatile Instant lastActivity = Instant.now();

  private PlayerRole currentTurn;
  private GameStatus status;
  private HexCoord lastMouseMove;
  private int movesCount;
  private int totalSeriesMoves;

  private String player1Id;
  private String player2Id;
  private AuthenticatedPlayerContext.ClerkUserInfo player1Account;
  private AuthenticatedPlayerContext.ClerkUserInfo player2Account;

  private String trapperPlayerId;
  private String mousePlayerId;
  private AuthenticatedPlayerContext.ClerkUserInfo trapperAccount;
  private AuthenticatedPlayerContext.ClerkUserInfo mouseAccount;

  private int roundNumber = 1;
  private int player1SeriesWins = 0;
  private int player2SeriesWins = 0;
  private String forfeitedByPlayerId;
  private int player1PvpDelta = 0;
  private int player2PvpDelta = 0;
  private String specialOutcomeTag;
  private String round3DiceSummary;
  private DiceDuelDto diceDuel;
  private Long roundIntroEndsAtEpochMs;
  private int roundIntroSeconds = ROUND_INTRO_SECONDS;
  private int dailyAiReward = 0;
  private int dailyDmzPardonDelta = 0;
  private int dailyStreakCount = 0;

  private boolean statsRecorded;
  private Long turnDeadlineEpochMs;
  private Long matchDeadlineEpochMs;
  private int trapperTimeouts;
  private int mouseTimeouts;
  private String endReason;

  public GameSession(
      GameMode mode,
      Difficulty difficulty,
      HexBoard board,
      String creatorId,
      PlayerRole creatorRole) {
    this.gameId = UUID.randomUUID().toString();
    this.mode = mode;
    this.difficulty = difficulty;
    this.board = board;
    this.status = GameStatus.IN_PROGRESS;
    this.currentTurn = PlayerRole.TRAPPER;
    this.stateSink = Sinks.many().replay().latest();

    this.player1Id = creatorId;
    if (creatorRole == PlayerRole.TRAPPER) {
      this.trapperPlayerId = creatorId;
      if (mode == GameMode.PLAYER_VS_AI || mode == GameMode.DAILY_PUZZLE) {
        this.mousePlayerId = "AI_BOT";
        this.player2Id = "AI_BOT";
      }
    } else {
      this.mousePlayerId = creatorId;
      if (mode == GameMode.PLAYER_VS_AI || mode == GameMode.DAILY_PUZZLE) {
        this.trapperPlayerId = "AI_BOT";
        this.player2Id = "AI_BOT";
      }
    }
  }

  public boolean isReadyToStart() {
    return trapperPlayerId != null && mousePlayerId != null;
  }

  public boolean joinSecondPlayer(
      String playerId, AuthenticatedPlayerContext.ClerkUserInfo account) {
    if (mode != GameMode.MULTIPLAYER || isReadyToStart() || playerId == null) {
      return false;
    }
    if (playerId.equals(trapperPlayerId) || playerId.equals(mousePlayerId)) {
      return false;
    }
    this.player2Id = playerId;
    this.player2Account = account;
    if (trapperPlayerId == null) {
      trapperPlayerId = playerId;
      trapperAccount = account;
    } else {
      mousePlayerId = playerId;
      mouseAccount = account;
    }
    startMatchTimers();
    return true;
  }

  public void setCreatorAccount(AuthenticatedPlayerContext.ClerkUserInfo account) {
    this.player1Account = account;
    if (player1Id != null && player1Id.equals(trapperPlayerId)) {
      this.trapperAccount = account;
    } else {
      this.mouseAccount = account;
    }
  }

  public boolean handleMultiplayerRoundCompletion(
      GameStatus roundOutcome, HexBoard nextRoundBoard, String roundSummary) {
    String roundWinnerId =
        (roundOutcome == GameStatus.PLAYER_WON) ? trapperPlayerId : mousePlayerId;
    if (roundWinnerId != null && roundWinnerId.equals(player1Id)) {
      player1SeriesWins++;
    } else {
      player2SeriesWins++;
    }
    this.totalSeriesMoves += this.movesCount;

    if (player1SeriesWins >= 2 || player2SeriesWins >= 2) {
      this.roundIntroEndsAtEpochMs = null;
      boolean player1WonSeries = player1SeriesWins >= 2;
      String seriesWinnerId = player1WonSeries ? player1Id : player2Id;
      if (seriesWinnerId != null && seriesWinnerId.equals(trapperPlayerId)) {
        setStatus(GameStatus.PLAYER_WON);
      } else {
        setStatus(GameStatus.MOUSE_WON);
      }
      this.endReason =
          String.format(
                  "Series Won (%d–%d)! %s",
                  Math.max(player1SeriesWins, player2SeriesWins),
                  Math.min(player1SeriesWins, player2SeriesWins),
                  roundSummary != null ? roundSummary : "")
              .trim();
      return true;
    }

    this.roundNumber++;
    this.board = nextRoundBoard;
    this.movesCount = 0;
    this.lastMouseMove = null;
    this.trapperTimeouts = 0;
    this.mouseTimeouts = 0;

    if (this.roundNumber == 2) {
      String prevTrapperId = this.trapperPlayerId;
      AuthenticatedPlayerContext.ClerkUserInfo prevTrapperAcc = this.trapperAccount;
      this.trapperPlayerId = this.mousePlayerId;
      this.trapperAccount = this.mouseAccount;
      this.mousePlayerId = prevTrapperId;
      this.mouseAccount = prevTrapperAcc;
      this.round3DiceSummary = null;
      this.diceDuel = null;
      this.endReason = "Round 1 complete (1–0) — Roles swapped automatically for Round 2!";
    } else {
      var rng = ThreadLocalRandom.current();
      int rerolls = 0;
      int p1d1, p1d2, p2d1, p2d2, p1Sum, p2Sum;
      do {
        p1d1 = rng.nextInt(1, 7);
        p1d2 = rng.nextInt(1, 7);
        p2d1 = rng.nextInt(1, 7);
        p2d2 = rng.nextInt(1, 7);
        p1Sum = p1d1 + p1d2;
        p2Sum = p2d1 + p2d2;
        if (p1Sum == p2Sum) {
          rerolls++;
        }
      } while (p1Sum == p2Sum);

      boolean p1WinsTrapper = p1Sum > p2Sum;
      this.diceDuel = new DiceDuelDto(p1d1, p1d2, p2d1, p2d2, rerolls);
      if (p1WinsTrapper) {
        this.trapperPlayerId = this.player1Id;
        this.trapperAccount = this.player1Account;
        this.mousePlayerId = this.player2Id;
        this.mouseAccount = this.player2Account;
      } else {
        this.trapperPlayerId = this.player2Id;
        this.trapperAccount = this.player2Account;
        this.mousePlayerId = this.player1Id;
        this.mouseAccount = this.player1Account;
      }

      String p1Name = player1Account != null ? player1Account.displayName() : "Player 1";
      String p2Name = player2Account != null ? player2Account.displayName() : "Player 2";
      String winnerName = p1WinsTrapper ? p1Name : p2Name;
      String tieNote =
          rerolls > 0
              ? String.format(" (after %d tie re-roll%s)", rerolls, rerolls > 1 ? "s" : "")
              : "";
      this.round3DiceSummary =
          String.format(
              "1–1 Dice Duel%s: %s rolled [%d+%d=%d] vs %s [%d+%d=%d] → %s won TRAPPER!",
              tieNote, p1Name, p1d1, p1d2, p1Sum, p2Name, p2d1, p2d2, p2Sum, winnerName);
      this.endReason = this.round3DiceSummary;
    }

    this.currentTurn = PlayerRole.TRAPPER;
    this.status = GameStatus.IN_PROGRESS;
    startRoundIntro();
    return false;
  }

  /**
   * Gives players a short pause to see their new role (and the dice result) before round 2 or 3.
   * Moves are rejected during the pause and both clocks start only once it has ended.
   */
  private void startRoundIntro() {
    this.roundIntroSeconds = diceDuel != null ? DICE_INTRO_SECONDS : ROUND_INTRO_SECONDS;
    long introMs = roundIntroSeconds * 1000L;
    this.roundIntroEndsAtEpochMs = System.currentTimeMillis() + introMs;
    startMatchTimers(introMs);
  }

  /** Test hook: makes the current turn timer run out on the next scheduler tick. */
  void expireTurnTimerNow() {
    this.turnDeadlineEpochMs = System.currentTimeMillis() - 1;
  }

  /** Test hook: makes the round timer run out on the next scheduler tick. */
  void expireMatchTimerNow() {
    this.matchDeadlineEpochMs = System.currentTimeMillis() - 1;
  }

  /** Test hook: ends the pause before a round and starts both clocks right away. */
  void skipRoundIntro() {
    this.roundIntroEndsAtEpochMs = null;
    startMatchTimers();
  }

  public boolean isInRoundIntro() {
    return roundIntroEndsAtEpochMs != null && System.currentTimeMillis() < roundIntroEndsAtEpochMs;
  }

  public void applyForfeitSweep(String deserterPlayerId) {
    this.forfeitedByPlayerId = deserterPlayerId;
    this.totalSeriesMoves += this.movesCount;

    if (deserterPlayerId != null && deserterPlayerId.equals(player1Id)) {
      this.player1SeriesWins = 0;
      this.player2SeriesWins = 3;
    } else {
      this.player1SeriesWins = 3;
      this.player2SeriesWins = 0;
    }

    if (deserterPlayerId != null && deserterPlayerId.equals(trapperPlayerId)) {
      setStatus(GameStatus.MOUSE_WON);
    } else {
      setStatus(GameStatus.PLAYER_WON);
    }
    this.endReason =
        "3–0 FORFEIT SWEEP (3:0 몰수패) — Opponent abandoned the front line (-1953 PvP pts)!";
  }

  public void startMatchTimers() {
    startMatchTimers(0L);
  }

  private void startMatchTimers(long delayMs) {
    if (mode == GameMode.MULTIPLAYER && isReadyToStart() && status == GameStatus.IN_PROGRESS) {
      long now = System.currentTimeMillis() + delayMs;
      this.matchDeadlineEpochMs = now + (MULTIPLAYER_MATCH_SECONDS * 1000L);
      this.turnDeadlineEpochMs = now + (MULTIPLAYER_TURN_SECONDS * 1000L);
    } else {
      this.matchDeadlineEpochMs = null;
      this.turnDeadlineEpochMs = null;
    }
  }

  public void resetTurnTimer() {
    if (mode == GameMode.MULTIPLAYER && isReadyToStart() && status == GameStatus.IN_PROGRESS) {
      long nextTurnDeadline = System.currentTimeMillis() + (MULTIPLAYER_TURN_SECONDS * 1000L);
      this.turnDeadlineEpochMs =
          (matchDeadlineEpochMs != null)
              ? Math.min(nextTurnDeadline, matchDeadlineEpochMs)
              : nextTurnDeadline;
    } else {
      this.turnDeadlineEpochMs = null;
    }
  }

  public void clearTimers() {
    this.turnDeadlineEpochMs = null;
    this.matchDeadlineEpochMs = null;
  }

  public int recordTimeoutForCurrentTurn() {
    if (currentTurn == PlayerRole.TRAPPER) {
      trapperTimeouts++;
      return trapperTimeouts;
    } else {
      mouseTimeouts++;
      return mouseTimeouts;
    }
  }

  public void resetTimeoutsForCurrentTurn() {
    if (currentTurn == PlayerRole.TRAPPER) {
      trapperTimeouts = 0;
    } else {
      mouseTimeouts = 0;
    }
  }

  public void switchTurn() {
    this.currentTurn =
        (this.currentTurn == PlayerRole.TRAPPER) ? PlayerRole.MOUSE : PlayerRole.TRAPPER;
    resetTurnTimer();
  }

  public void incrementMoves() {
    this.movesCount++;
  }

  public GameStateDto toDto() {
    return GameStateDto.from(
        gameId,
        mode,
        currentTurn,
        isReadyToStart(),
        board,
        difficulty,
        status,
        lastMouseMove,
        movesCount,
        turnDeadlineEpochMs,
        MULTIPLAYER_TURN_SECONDS,
        matchDeadlineEpochMs,
        MULTIPLAYER_MATCH_SECONDS,
        endReason,
        roundNumber,
        player1SeriesWins,
        player2SeriesWins,
        player1Id,
        player2Id,
        trapperPlayerId,
        mousePlayerId,
        forfeitedByPlayerId,
        player1PvpDelta,
        player2PvpDelta,
        specialOutcomeTag,
        round3DiceSummary,
        dailyAiReward,
        dailyDmzPardonDelta,
        dailyStreakCount,
        roundIntroEndsAtEpochMs,
        roundIntroSeconds,
        diceDuel,
        player1Account != null,
        player2Account != null);
  }

  public void emitCurrentState() {
    stateSink.tryEmitNext(toDto());
  }

  public Flux<GameStateDto> stateStream() {
    return stateSink.asFlux();
  }

  public String getGameId() {
    return gameId;
  }

  public GameMode getMode() {
    return mode;
  }

  public Difficulty getDifficulty() {
    return difficulty;
  }

  public HexBoard getBoard() {
    return board;
  }

  public PlayerRole getCurrentTurn() {
    return currentTurn;
  }

  public GameStatus getStatus() {
    return status;
  }

  public void setStatus(GameStatus status) {
    this.status = status;
    if (status != GameStatus.IN_PROGRESS) {
      clearTimers();
    }
  }

  public HexCoord getLastMouseMove() {
    return lastMouseMove;
  }

  public void setLastMouseMove(HexCoord lastMouseMove) {
    this.lastMouseMove = lastMouseMove;
  }

  public int getMovesCount() {
    return movesCount;
  }

  public int getTotalSeriesMoves() {
    return totalSeriesMoves > 0 ? totalSeriesMoves : movesCount;
  }

  public String getPlayer1Id() {
    return player1Id;
  }

  public String getPlayer2Id() {
    return player2Id;
  }

  public AuthenticatedPlayerContext.ClerkUserInfo getPlayer1Account() {
    return player1Account;
  }

  public AuthenticatedPlayerContext.ClerkUserInfo getPlayer2Account() {
    return player2Account;
  }

  public String getTrapperPlayerId() {
    return trapperPlayerId;
  }

  public String getMousePlayerId() {
    return mousePlayerId;
  }

  public AuthenticatedPlayerContext.ClerkUserInfo getTrapperAccount() {
    return trapperAccount;
  }

  public void setTrapperAccount(AuthenticatedPlayerContext.ClerkUserInfo trapperAccount) {
    this.trapperAccount = trapperAccount;
  }

  public AuthenticatedPlayerContext.ClerkUserInfo getMouseAccount() {
    return mouseAccount;
  }

  public void setMouseAccount(AuthenticatedPlayerContext.ClerkUserInfo mouseAccount) {
    this.mouseAccount = mouseAccount;
  }

  public Long getTurnDeadlineEpochMs() {
    return turnDeadlineEpochMs;
  }

  public Long getMatchDeadlineEpochMs() {
    return matchDeadlineEpochMs;
  }

  public String getEndReason() {
    return endReason;
  }

  public void setEndReason(String endReason) {
    this.endReason = endReason;
  }

  public String getForfeitedByPlayerId() {
    return forfeitedByPlayerId;
  }

  public void setPvpOutcomeDetails(int p1Delta, int p2Delta, String specialTag) {
    this.player1PvpDelta = p1Delta;
    this.player2PvpDelta = p2Delta;
    this.specialOutcomeTag = specialTag;
  }

  public void setDailyOutcomeDetails(int aiReward, int dmzPardonDelta, int streakCount) {
    this.dailyAiReward = aiReward;
    this.dailyDmzPardonDelta = dmzPardonDelta;
    this.dailyStreakCount = streakCount;
  }

  public boolean markStatsRecorded() {
    if (this.statsRecorded) {
      return false;
    }
    this.statsRecorded = true;
    return true;
  }

  public void touch() {
    this.lastActivity = Instant.now();
  }

  public Instant getLastActivity() {
    return lastActivity;
  }
}
