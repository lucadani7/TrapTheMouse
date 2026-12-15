package com.lucadani.trapthemouse.ai;

import com.lucadani.trapthemouse.model.HexBoard;
import com.lucadani.trapthemouse.model.HexCoord;

import java.util.Optional;

@FunctionalInterface
public interface MouseAIStrategy {
    Optional<HexCoord> chooseNextMove(HexBoard board);
}
