package com.lucadani.trapthemouse.ai;

import com.lucadani.trapthemouse.model.HexBoard;
import com.lucadani.trapthemouse.model.HexCoord;

import java.util.List;
import java.util.Optional;
import java.util.concurrent.ThreadLocalRandom;

public class AmateurMouseAI implements MouseAIStrategy {
    @Override
    public Optional<HexCoord> chooseNextMove(HexBoard board) {
        List<HexCoord> moves = board.getFreeNeighbors(board.getMousePos());
        if (moves.isEmpty()) {
            return Optional.empty();
        }
        int idx = ThreadLocalRandom.current().nextInt(moves.size());
        return Optional.of(moves.get(idx));
    }
}
