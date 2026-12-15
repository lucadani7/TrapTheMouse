package com.lucadani.trapthemouse.ai;

import com.lucadani.trapthemouse.model.HexBoard;
import com.lucadani.trapthemouse.model.HexCoord;

import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;

public class HardMouseAI implements MouseAIStrategy {
    @Override
    public Optional<HexCoord> chooseNextMove(HexBoard board) {
        List<HexCoord> mouseMoves = board.getFreeNeighbors(board.getMousePos());
        if (mouseMoves.isEmpty()) {
            return Optional.empty();
        }

        HexCoord bestMove = mouseMoves.getFirst();
        int bestScore = Integer.MIN_VALUE;

        for (HexCoord move : mouseMoves) {
            HexBoard afterMouse = board.copy();
            afterMouse.moveMouse(move);

            if (afterMouse.isMouseOnEdge()) {
                return Optional.of(move); // Instant win
            }

            // Simulates the player's best counter-move by placing a wall on the escape path or next to the mouse.
            int worstCaseForMouse = evaluateAfterOptimalHumanWall(afterMouse);
            if (worstCaseForMouse > bestScore) {
                bestScore = worstCaseForMouse;
                bestMove = move;
            }
        }

        return Optional.of(bestMove);
    }

    private int evaluateAfterOptimalHumanWall(HexBoard boardAfterMouse) {
        var current = HexPathFinder.analyze(boardAfterMouse);
        Set<HexCoord> wallCandidates = new HashSet<>(boardAfterMouse.getFreeNeighbors(boardAfterMouse.getMousePos()));
        if (current.canEscape()) {
            wallCandidates.addAll(current.shortestPath());
        }
        wallCandidates.remove(boardAfterMouse.getMousePos());
        if (wallCandidates.isEmpty()) {
            return scoreBoard(boardAfterMouse);
        }
        int minScore = Integer.MAX_VALUE;
        for (HexCoord wall : wallCandidates) {
            HexBoard afterWall = boardAfterMouse.copy();
            if (afterWall.placeWall(wall)) {
                int score = scoreBoard(afterWall);
                minScore = Math.min(minScore, score);
            }
        }
        return minScore;
    }

    public static int scoreBoard(HexBoard board) {
        if (board.isMouseOnEdge()) {
            return 100_000;
        }
        if (board.isMouseTrapped()) {
            return -100_000;
        }

        var analysis = HexPathFinder.analyze(board);
        int mobility = board.getFreeNeighbors(board.getMousePos()).size();
        if (!analysis.canEscape()) {
            // Encircled, but still has space to move around
            return -50_000 + analysis.reachableAreaSize() * 150 + mobility * 50;
        }

        // Rewards states with shorter distance to the edge, multiple distinct exits, and high local mobility.
        return (20 - analysis.shortestDistanceToEdge()) * 1_000 + analysis.reachableBoundaryCells() * 120
                + mobility * 80
                + analysis.reachableAreaSize() * 10;
    }
}
