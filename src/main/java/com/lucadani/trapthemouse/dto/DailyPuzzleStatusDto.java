package com.lucadani.trapthemouse.dto;

import com.lucadani.trapthemouse.model.Difficulty;
import org.jspecify.annotations.NonNull;
import org.jspecify.annotations.Nullable;

public record DailyPuzzleStatusDto(
    @NonNull String utcDate,
    @NonNull String dayLabel,
    boolean isWeekendChallenge,
    @NonNull Difficulty difficulty,
    int baseAiReward,
    boolean waveOpen,
    @NonNull String activeOrNextWaveLabel,
    long secondsUntilTransition,
    boolean alreadyAttemptedToday,
    boolean solvedToday,
    @Nullable Integer todayMoves,
    int currentDailyStreak,
    int bestDailyStreak,
    boolean eligibleForDmzPardon
) {}
