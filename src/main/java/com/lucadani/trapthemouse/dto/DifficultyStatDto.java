package com.lucadani.trapthemouse.dto;

import com.lucadani.trapthemouse.model.Difficulty;
import org.jspecify.annotations.Nullable;

public record DifficultyStatDto(
    Difficulty difficulty,
    int played,
    int won,
    @Nullable Integer bestMoves
) {}
