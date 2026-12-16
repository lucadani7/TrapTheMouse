package com.lucadani.trapthemouse.dto;

import org.jspecify.annotations.Nullable;

public record LeaderboardEntryDto(
    int rank,
    String userId,
    String displayName,
    @Nullable String avatarUrl,
    int pvpWins,
    int pvpPlayed,
    int bestStreak,
    int pvpRating,
    String league
) {}
