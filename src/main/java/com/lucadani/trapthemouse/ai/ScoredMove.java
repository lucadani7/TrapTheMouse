package com.lucadani.trapthemouse.ai;

import com.lucadani.trapthemouse.model.HexCoord;

public record ScoredMove(HexCoord move, int score) {
}
