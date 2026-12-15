package com.lucadani.trapthemouse.ai;

import com.lucadani.trapthemouse.model.Difficulty;
import com.lucadani.trapthemouse.model.HexBoard;
import com.lucadani.trapthemouse.model.HexCoord;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;

import java.time.Duration;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;

public class MouseAITest {
    @ParameterizedTest
    @EnumSource(Difficulty.class)
    void everyDifficultyChoosesValidFreeNeighborOnOpenBoard(Difficulty difficulty) {
        HexBoard board = new HexBoard();
        MouseAIStrategy ai = MouseAIFactory.forDifficulty(difficulty);

        Optional<HexCoord> move = ai.chooseNextMove(board);

        assertTrue(move.isPresent(), "AI must find a valid move on an open board");
        assertTrue(board.getFreeNeighbors(board.getMousePos()).contains(move.get()),
                "The selected move must be an open neighbor of the mouse");
    }

    @ParameterizedTest
    @EnumSource(Difficulty.class)
    void everyDifficultyReturnsEmptyWhenMouseIsTrapped(Difficulty difficulty) {
        HexBoard board = new HexBoard();
        HexCoord mousePos = board.getMousePos();
        board.getFreeNeighbors(mousePos).forEach(board::placeWall);

        MouseAIStrategy ai = MouseAIFactory.forDifficulty(difficulty);
        assertEquals(Optional.empty(), ai.chooseNextMove(board),
                "AI must return Optional.empty() when the mouse is completely trapped");
    }

    @ParameterizedTest
    @EnumSource(value = Difficulty.class, names = {"EASY", "MEDIUM", "HARD", "LEGENDARY"})
    void smartStrategiesTakeImmediateWinningMoveOnBoundary(Difficulty difficulty) {
        HexBoard board = new HexBoard();

        // Step the mouse from (5, 5) to one cell below the top edge: (1, 5)
        board.moveMouse(new HexCoord(4, 5));
        board.moveMouse(new HexCoord(3, 5));
        board.moveMouse(new HexCoord(2, 5));
        board.moveMouse(new HexCoord(1, 5));

        MouseAIStrategy ai = MouseAIFactory.forDifficulty(difficulty);
        Optional<HexCoord> move = ai.chooseNextMove(board);

        assertTrue(move.isPresent());
        assertTrue(board.getGrid().isBoundary(move.get()),
                "Strategy " + difficulty + " must escape immediately when 1 step from the edge");
    }

    @ParameterizedTest
    @EnumSource(value = Difficulty.class, names = {"MEDIUM", "HARD", "LEGENDARY"})
    void pathfindingStrategiesDetourAroundBlockedDirection(Difficulty difficulty) {
        HexBoard board = new HexBoard();
        HexCoord center = board.getMousePos(); // (5, 5)

        // Completely block left/upper-left/lower-left neighbors to force going around
        board.placeWall(new HexCoord(4, 5));
        board.placeWall(new HexCoord(5, 4));
        board.placeWall(new HexCoord(6, 5));

        MouseAIStrategy ai = MouseAIFactory.forDifficulty(difficulty);
        Optional<HexCoord> move = ai.chooseNextMove(board);

        assertTrue(move.isPresent());
        assertTrue(board.getFreeNeighbors(center).contains(move.get()));
        assertTrue(HexPathFinder.analyze(board).canEscape());
    }

    @Test
    void legendaryAiRespectsTimeBudgetAndFindsEscape() {
        HexBoard board = new HexBoard();
        board.placeWall(new HexCoord(4, 5));
        board.placeWall(new HexCoord(4, 6));
        board.placeWall(new HexCoord(5, 6));

        MouseAIStrategy legendary = MouseAIFactory.forDifficulty(Difficulty.LEGENDARY);

        Optional<HexCoord> move = assertTimeoutPreemptively(
                Duration.ofMillis(350),
                () -> legendary.chooseNextMove(board),
                "LegendaryMouseAI must not exceed its time budget"
        );

        assertTrue(move.isPresent());
        assertTrue(board.getFreeNeighbors(board.getMousePos()).contains(move.get()));
    }
}
