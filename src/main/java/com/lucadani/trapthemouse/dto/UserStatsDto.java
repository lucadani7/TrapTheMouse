package com.lucadani.trapthemouse.dto;

import java.util.List;
import org.jspecify.annotations.Nullable;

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
    List<DifficultyStatDto> byDifficulty) {}
