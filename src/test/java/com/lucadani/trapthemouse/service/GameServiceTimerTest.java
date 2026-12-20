package com.lucadani.trapthemouse.service;

import static org.junit.jupiter.api.Assertions.*;

import com.lucadani.trapthemouse.domain.PlayerRole;
import com.lucadani.trapthemouse.dto.GameStateDto;
import com.lucadani.trapthemouse.model.CellState;
import com.lucadani.trapthemouse.model.Difficulty;
import com.lucadani.trapthemouse.model.GameStatus;
import com.lucadani.trapthemouse.model.HexCoord;
import com.lucadani.trapthemouse.security.AuthenticatedPlayerContext;
import java.util.Arrays;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

/**
 * Timers, rounds and forfeits of a MULTIPLAYER series. Deadlines are expired through test hooks and
 * the scheduler method is called directly, so no test has to wait.
 */
class GameServiceTimerTest {

  private GameService gameService;
  private final AtomicInteger savedResults = new AtomicInteger();

  @BeforeEach
  void setUp() {
    savedResults.set(0);
    gameService =
        new GameService(
            new PlayerStatsService(null) {
              @Override
              public void recordTrainingMatch(
                  String clerkUserId,
                  String displayName,
                  String avatarUrl,
                  Difficulty difficulty,
                  boolean won,
                  int movesCount) {}

              @Override
              public void recordMultiplayerMatch(
                  AuthenticatedPlayerContext.ClerkUserInfo trapperAcc,
                  AuthenticatedPlayerContext.ClerkUserInfo mouseAcc,
                  Difficulty difficulty,
                  boolean trapperWon,
                  int movesCount,
                  String forfeitedUserId) {
                savedResults.incrementAndGet();
              }

              @Override
              public int getCurrentPvpRating(String clerkUserId) {
                return 0;
              }
            });
  }

  /** alice creates the room as Trapper, bob joins as Mouse. */
  private String startMatch() {
    GameStateDto created =
        gameService.createMultiplayerGame(Difficulty.MEDIUM, "alice", PlayerRole.TRAPPER);
    gameService.joinMultiplayerGame(created.gameId(), "bob");
    return created.gameId();
  }

  private GameStateDto state(String gameId) {
    return gameService.getGameState(gameId);
  }

  private void expireTurn(String gameId) {
    gameService.sessionForTesting(gameId).expireTurnTimerNow();
    gameService.enforceMultiplayerTurnTimers();
  }

  private void expireRound(String gameId) {
    gameService.sessionForTesting(gameId).expireMatchTimerNow();
    gameService.enforceMultiplayerTurnTimers();
  }

  private void skipIntro(String gameId) {
    gameService.sessionForTesting(gameId).skipRoundIntro();
  }

  private HexCoord safeWall(GameStateDto s) {
    return s.cells().stream()
        .filter(c -> c.state() == CellState.EMPTY)
        .map(c -> new HexCoord(c.row(), c.col()))
        .filter(
            c ->
                Math.abs(c.row() - s.mousePos().row()) > 1
                    || Math.abs(c.col() - s.mousePos().col()) > 1)
        .findFirst()
        .orElseThrow();
  }

  private HexCoord freeNeighbour(GameStateDto s) {
    HexCoord m = s.mousePos();
    int[][] dirs =
        (m.row() & 1) == 0
            ? new int[][] {{-1, -1}, {-1, 0}, {0, -1}, {0, 1}, {1, -1}, {1, 0}}
            : new int[][] {{-1, 0}, {-1, 1}, {0, -1}, {0, 1}, {1, 0}, {1, 1}};
    List<HexCoord> neighbours =
        Arrays.stream(dirs).map(d -> new HexCoord(m.row() + d[0], m.col() + d[1])).toList();
    return s.cells().stream()
        .filter(c -> c.state() == CellState.EMPTY)
        .map(c -> new HexCoord(c.row(), c.col()))
        .filter(neighbours::contains)
        .findFirst()
        .orElseThrow();
  }

  @Test
  @DisplayName("A missed turn is replaced by a random legal move and passes the turn")
  void missedTurnPlaysARandomMove() {
    String id = startMatch();

    expireTurn(id);

    GameStateDto after = state(id);
    assertEquals(1, after.movesCount());
    assertEquals(PlayerRole.MOUSE, after.currentTurn());
    assertEquals(GameStatus.IN_PROGRESS, after.status());
    assertEquals(1, after.roundNumber());
  }

  @Test
  @DisplayName("Two missed turns in a row lose the round and swap the roles")
  void twoMissedTurnsInARowLoseTheRound() {
    String id = startMatch();

    expireTurn(id); // alice (Trapper): 1st miss
    expireTurn(id); // bob (Mouse): 1st miss
    assertEquals(1, state(id).roundNumber(), "One miss each must not end the round");
    expireTurn(id); // alice: 2nd miss in a row

    GameStateDto after = state(id);
    assertEquals(2, after.roundNumber());
    assertEquals(0, after.player1SeriesWins(), "alice lost round 1");
    assertEquals(1, after.player2SeriesWins(), "bob won round 1");
    assertEquals("bob", after.trapperPlayerId(), "roles swap for round 2");
    assertEquals("alice", after.mousePlayerId());
  }

  @Test
  @DisplayName("A manual move resets the player's missed-turn count")
  void manualMoveResetsTheMissedTurnCount() {
    String id = startMatch();

    expireTurn(id); // alice: miss #1
    expireTurn(id); // bob: miss #1
    gameService.makeMove(id, "alice", safeWall(state(id)).row(), safeWall(state(id)).col());
    HexCoord step = freeNeighbour(state(id));
    gameService.makeMove(id, "bob", step.row(), step.col());

    expireTurn(id); // alice: would be miss #2 without the reset

    GameStateDto after = state(id);
    assertEquals(1, after.roundNumber(), "The count restarted, so the round goes on");
    assertEquals(GameStatus.IN_PROGRESS, after.status());
  }

  @Test
  @DisplayName("When the 30 s round timer ends, the Mouse wins the round")
  void roundTimerGivesTheRoundToTheMouse() {
    String id = startMatch();

    expireRound(id);

    GameStateDto after = state(id);
    assertEquals(2, after.roundNumber());
    assertEquals(1, after.player2SeriesWins(), "bob was the Mouse in round 1");
    assertEquals(0, after.player1SeriesWins());
    assertEquals(0, after.movesCount(), "round 2 starts with a fresh board");
  }

  @Test
  @DisplayName("The pause before round 2 blocks moves and does not start the clocks")
  void introPauseBlocksMovesAndTimers() {
    String id = startMatch();
    expireRound(id);

    GameStateDto intro = state(id);
    assertNotNull(intro.roundIntroEndsAtEpochMs());
    // Round 2: bob is the Trapper now.
    assertThrows(
        IllegalStateException.class,
        () -> gameService.makeMove(id, "bob", safeWall(intro).row(), safeWall(intro).col()));

    gameService.enforceMultiplayerTurnTimers(); // nothing may expire during the pause
    assertEquals(0, state(id).movesCount());
    assertEquals(2, state(id).roundNumber());

    skipIntro(id);
    GameStateDto live = state(id);
    GameStateDto afterMove =
        gameService.makeMove(id, "bob", safeWall(live).row(), safeWall(live).col());
    assertEquals(1, afterMove.movesCount());
  }

  @Test
  @DisplayName("A 1-1 series goes to round 3 with a dice duel, and the result is saved once")
  void seriesDecidedInRoundThreeIsSavedOnce() {
    String id = startMatch();

    expireRound(id); // round 1: bob (Mouse) wins
    skipIntro(id);
    expireRound(id); // round 2: alice is the Mouse now and wins -> 1-1
    GameStateDto round3 = state(id);
    assertEquals(3, round3.roundNumber());
    assertEquals(1, round3.player1SeriesWins());
    assertEquals(1, round3.player2SeriesWins());
    assertNotNull(round3.diceDuel(), "1-1 must roll the dice");
    assertEquals(0, savedResults.get(), "nothing is saved before the series ends");

    skipIntro(id);
    String mouseId = round3.mousePlayerId();
    expireRound(id); // round 3: the Mouse survives and wins the series

    GameStateDto end = state(id);
    assertNotEquals(GameStatus.IN_PROGRESS, end.status());
    int mouseWins = mouseId.equals("alice") ? end.player1SeriesWins() : end.player2SeriesWins();
    assertEquals(2, mouseWins);
    assertEquals(1, savedResults.get());

    gameService.enforceMultiplayerTurnTimers();
    assertEquals(1, savedResults.get(), "a finished match is never saved twice");
  }

  @Test
  @DisplayName("Forfeiting gives the opponent a 3-0 sweep and is saved once")
  void forfeitEndsTheSeriesWithASweep() {
    String id = startMatch();

    GameStateDto after = gameService.forfeitMultiplayerGame(id, "bob");

    assertEquals("bob", after.forfeitedByPlayerId());
    assertEquals(3, after.player1SeriesWins());
    assertEquals(0, after.player2SeriesWins());
    assertEquals(GameStatus.PLAYER_WON, after.status(), "bob was the Mouse, so the Trapper wins");
    assertEquals(1, savedResults.get());

    gameService.forfeitMultiplayerGame(id, "bob");
    assertEquals(1, savedResults.get(), "a second forfeit changes nothing");
  }

  @Test
  @DisplayName("Only the two players of a match can forfeit it")
  void outsidersCannotForfeit() {
    String id = startMatch();

    assertThrows(
        IllegalStateException.class, () -> gameService.forfeitMultiplayerGame(id, "mallory"));
    assertEquals(GameStatus.IN_PROGRESS, state(id).status());
  }

  @Test
  @DisplayName("Guests cannot start the Daily Challenge, whatever playerId they send")
  void guestsCannotPlayTheDailyChallenge() {
    for (String fakeId : new String[] {"guest-1", "guest-2", "guest-3"}) {
      IllegalStateException error =
          assertThrows(IllegalStateException.class, () -> gameService.startDailyPuzzleGame(fakeId));
      assertTrue(error.getMessage().contains("Sign in"), error.getMessage());
    }
  }
}
