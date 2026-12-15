package com.lucadani.trapthemouse.solver;

import com.lucadani.trapthemouse.model.CellState;
import com.lucadani.trapthemouse.model.Difficulty;
import com.lucadani.trapthemouse.model.HexBoard;
import com.lucadani.trapthemouse.model.HexCoord;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;

import static org.junit.jupiter.api.Assertions.*;

public class ChocoBoardGeneratorTest {
    private final ChocoBoardGenerator generator = new ChocoBoardGenerator();

    @ParameterizedTest
    @EnumSource(Difficulty.class)
    void generatesValidBoardForEveryDifficulty(Difficulty difficulty) {
        HexBoard board = generator.generate(difficulty);

        long wallCount = board.getGrid().stream()
                .filter(cell -> cell.value() == CellState.WALL)
                .count();

        assertEquals(difficulty.getInitialWalls(), wallCount,
                "Wall count must match the difficulty " + difficulty);
        assertEquals(new HexCoord(5, 5), board.getMousePos());
        assertEquals(CellState.MOUSE, board.getGrid().get(5, 5));
        assertTrue(generator.hasEscapePath(board),
                "The mouse must have at least one valid escape path to the edge initially");
    }

    @Test
    void generatedBoardsAreRandomizedAcrossRuns() {
        HexBoard first = generator.generate(Difficulty.MEDIUM);
        HexBoard second = generator.generate(Difficulty.MEDIUM);

        boolean identical = true;
        for (var cell : first.getGrid()) {
            if (cell.value() != second.getGrid().get(cell.coord())) {
                identical = false;
                break;
            }
        }
        assertFalse(identical, "Consecutive generations should not produce identical maps");
    }
}
