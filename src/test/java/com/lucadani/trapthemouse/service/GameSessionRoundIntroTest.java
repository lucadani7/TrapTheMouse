package com.lucadani.trapthemouse.service;

import static org.junit.jupiter.api.Assertions.*;

import com.lucadani.trapthemouse.domain.GameMode;
import com.lucadani.trapthemouse.domain.PlayerRole;
import com.lucadani.trapthemouse.dto.DiceDuelDto;
import com.lucadani.trapthemouse.dto.GameStateDto;
import com.lucadani.trapthemouse.model.Difficulty;
import com.lucadani.trapthemouse.model.GameStatus;
import com.lucadani.trapthemouse.model.HexBoard;
import org.junit.jupiter.api.Test;

class GameSessionRoundIntroTest {

  private static GameSession startedMatch() {
    GameSession session =
        new GameSession(
            GameMode.MULTIPLAYER, Difficulty.MEDIUM, new HexBoard(), "alice", PlayerRole.TRAPPER);
    assertTrue(session.joinSecondPlayer("bob", null));
    return session;
  }

  /** Round 1 won by the Trapper (alice). */
  private static void finishRoundOne(GameSession session) {
    assertFalse(
        session.handleMultiplayerRoundCompletion(GameStatus.PLAYER_WON, new HexBoard(), null));
  }

  /** Round 2 won by the new Trapper (bob), which makes the series 1-1. */
  private static void finishRoundTwo(GameSession session) {
    assertFalse(
        session.handleMultiplayerRoundCompletion(GameStatus.PLAYER_WON, new HexBoard(), null));
  }

  @Test
  void firstRoundStartsImmediatelyWithoutAPause() {
    GameSession session = startedMatch();

    assertFalse(session.isInRoundIntro());
    GameStateDto dto = session.toDto();
    assertNull(dto.roundIntroEndsAtEpochMs());
    assertNull(dto.diceDuel());
    assertNotNull(dto.turnDeadlineEpochMs());
  }

  @Test
  void roundTwoSwapsRolesAndStartsTheClocksOnlyAfterThePause() {
    GameSession session = startedMatch();
    long before = System.currentTimeMillis();

    finishRoundOne(session);

    assertEquals("bob", session.getTrapperPlayerId());
    assertTrue(session.isInRoundIntro());
    GameStateDto dto = session.toDto();
    assertEquals(GameSession.ROUND_INTRO_SECONDS, dto.roundIntroSeconds());
    assertNotNull(dto.roundIntroEndsAtEpochMs());
    long introMs = GameSession.ROUND_INTRO_SECONDS * 1000L;
    assertTrue(dto.roundIntroEndsAtEpochMs() >= before + introMs);
    // Neither clock may run out before the pause is over, and each still gets its full duration.
    assertTrue(
        dto.turnDeadlineEpochMs()
            >= dto.roundIntroEndsAtEpochMs() + GameSession.MULTIPLAYER_TURN_SECONDS * 1000L - 50);
    assertTrue(
        dto.matchDeadlineEpochMs()
            >= dto.roundIntroEndsAtEpochMs() + GameSession.MULTIPLAYER_MATCH_SECONDS * 1000L - 50);
    assertNull(dto.diceDuel(), "Dice are only rolled for round 3");
  }

  @Test
  void roundThreeDiceGiveTrapperToTheHigherRollAndNeverTie() {
    for (int i = 0; i < 500; i++) {
      GameSession session = startedMatch();
      finishRoundOne(session);
      finishRoundTwo(session);

      GameStateDto dto = session.toDto();
      DiceDuelDto dice = dto.diceDuel();
      assertNotNull(dice, "A 1-1 series must roll the dice");
      for (int die :
          new int[] {
            dice.player1Die1(), dice.player1Die2(), dice.player2Die1(), dice.player2Die2()
          }) {
        assertTrue(die >= 1 && die <= 6, "Each die shows 1-6 but was " + die);
      }
      assertNotEquals(dice.player1Total(), dice.player2Total(), "Ties must be rerolled");
      String expectedTrapper = dice.player1Total() > dice.player2Total() ? "alice" : "bob";
      assertEquals(expectedTrapper, dto.trapperPlayerId());
      assertEquals(expectedTrapper.equals("alice") ? "bob" : "alice", dto.mousePlayerId());
      assertEquals(3, dto.roundNumber());
      assertNotNull(dto.round3DiceSummary());
      assertTrue(session.isInRoundIntro());
      assertEquals(GameSession.DICE_INTRO_SECONDS, dto.roundIntroSeconds());
      assertTrue(
          dto.turnDeadlineEpochMs()
              >= dto.roundIntroEndsAtEpochMs() + GameSession.MULTIPLAYER_TURN_SECONDS * 1000L - 50);
    }
  }

  @Test
  void aFinishedSeriesHasNoPauseLeftOver() {
    GameSession session = startedMatch();
    finishRoundOne(session); // alice 1-0, roles swapped, pause running

    // Alice wins round 2 as the Mouse: series over 2-0.
    boolean seriesOver =
        session.handleMultiplayerRoundCompletion(GameStatus.MOUSE_WON, new HexBoard(), null);

    assertTrue(seriesOver);
    assertFalse(session.isInRoundIntro());
    assertNull(session.toDto().roundIntroEndsAtEpochMs());
  }
}
