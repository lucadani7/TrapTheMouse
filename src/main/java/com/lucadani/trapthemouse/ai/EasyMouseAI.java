package com.lucadani.trapthemouse.ai;

import com.lucadani.trapthemouse.model.HexBoard;
import com.lucadani.trapthemouse.model.HexCoord;

import java.util.Comparator;
import java.util.List;
import java.util.Optional;

public class EasyMouseAI implements MouseAIStrategy {
    @Override
    public Optional<HexCoord> chooseNextMove(HexBoard board) {
        List<HexCoord> moves = board.getFreeNeighbors(board.getMousePos());
        if (moves.isEmpty()) {
            return Optional.empty();
        }
        int size = board.getSize();

        // Selects the geometrically nearest neighbor to the border, disregarding distant walls.
        return moves.stream().min(Comparator.comparingInt(c -> geometricDistanceToEdge(c, size)));
    }

    private int geometricDistanceToEdge(HexCoord coord, int size) {
        int top = coord.row();
        int bottom = size - 1 - coord.row();
        int left = coord.col();
        int right = size - 1 - coord.col();
        return Math.min(Math.min(top, bottom), Math.min(left, right));
    }
}
