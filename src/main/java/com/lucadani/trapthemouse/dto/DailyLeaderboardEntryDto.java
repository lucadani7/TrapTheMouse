package com.lucadani.trapthemouse.dto;

import org.jspecify.annotations.NonNull;
import org.jspecify.annotations.Nullable;

public record DailyLeaderboardEntryDto(
    int rank,
    @NonNull String userId,
    @NonNull String displayName,
    @Nullable String avatarUrl,
    int movesCount,
    int dailyStreak,
    @NonNull String league
) {}
