package com.lucadani.trapthemouse.dto;

import org.jspecify.annotations.Nullable;
import java.util.List;

public record UserStatsDto(
    String userId,
    String displayName,
    @Nullable String avatarUrl,
    int currentStreak,
    int bestStreak,
    int totalWins,
    int totalPlayed,
    int pvpRating,
    int aiScore,
    int pvpWins,
    int pvpPlayed,
    String league,
    List<DifficultyStatDto> byDifficulty
) {}
