package com.lucadani.trapthemouse.persistence;

import static org.junit.jupiter.api.Assertions.assertEquals;

import com.lucadani.trapthemouse.model.Difficulty;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class PlayerRatingTest {
  @ParameterizedTest
  @CsvSource({"220,47", "224,47", "225,48", "230,48", "435,55", "3000,55"})
  void roundsHardWinBonusBeforeApplyingCap(int gap, int expectedPoints) {
    var player = new PlayerProfileEntity("player", "Player", null);
    assertEquals(expectedPoints, player.recordMultiplayerMatch(Difficulty.HARD, true, 1, gap));
  }

  private final PlayerProfileEntity account = new PlayerProfileEntity("daily", "Player", null);

  private PlayerProfileEntity.DailyRewardOutcome daily(int day, boolean won) {
    LocalDate date = LocalDate.of(2026, 1, day);
    return account.recordDailyPuzzleOutcome(
        date.toString(), date.minusDays(1).toString(), Difficulty.MEDIUM, won, 1);
  }

  @Test
  void dailyRecoveryCountsWinsBeforeForfeitAndRepeatsEveryThirdWin() {
    daily(1, true);
    daily(2, true);
    account.recordMultiplayerForfeit(Difficulty.HARD, 1);
    assertEquals(100, daily(3, true).dmzPardonPvpDelta());
    assertEquals(0, daily(4, true).dmzPardonPvpDelta());
    assertEquals(0, daily(5, true).dmzPardonPvpDelta());
    assertEquals(100, daily(6, true).dmzPardonPvpDelta());
    assertEquals(-1753, account.getPvpRating());
  }

  @Test
  void dailyRecoveryStopsAtZeroWithoutReducingAiReward() {
    for (int i = 0; i < 29; i++) {
      account.recordMultiplayerMatch(Difficulty.LEGENDARY, true, 1, account.getPvpRating());
    }
    account.recordMultiplayerMatch(Difficulty.MEDIUM, true, 1, account.getPvpRating() + 90);
    account.recordMultiplayerForfeit(Difficulty.HARD, 1);
    assertEquals(-40, account.getPvpRating());
    daily(1, true);
    daily(2, true);
    var result = daily(3, true);
    assertEquals(40, result.dmzPardonPvpDelta());
    assertEquals(18, result.aiBonusEarned());
    assertEquals(0, account.getPvpRating());
    assertEquals("Bronze", account.getLeague());
    daily(4, true);
    daily(5, true);
    assertEquals(0, daily(6, true).dmzPardonPvpDelta());
  }

  @Test
  void missedDayAndLossBreakDailyStreak() {
    account.recordMultiplayerForfeit(Difficulty.HARD, 1);
    daily(1, true);
    daily(2, true);
    assertEquals(1, daily(4, true).newDailyStreak());
    daily(5, true);
    assertEquals(new PlayerProfileEntity.DailyRewardOutcome(0, 0, 0), daily(6, false));
    assertEquals(1, daily(7, true).newDailyStreak());
    assertEquals(-1953, account.getPvpRating());
  }

  @Test
  void normalLegendaryLossAtZeroCostsNothing() {
    assertEquals(30, PlayerProfileEntity.baseLossPointsForDifficulty(Difficulty.LEGENDARY));
    assertEquals(0, account.recordMultiplayerMatch(Difficulty.LEGENDARY, false, 1, 600));
    assertEquals(0, account.getPvpRating());
  }
}
