package com.lucadani.trapthemouse.datastructure;

import com.lucadani.trapthemouse.model.CellState;
import com.lucadani.trapthemouse.model.HexBoard;
import com.lucadani.trapthemouse.model.HexCoord;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

public class HexGridTest {
    @Test
    void supportsMatrixAccessIterationAndBoundsCheck() {
        HexGrid<CellState> grid = new HexGrid<>(11, CellState.EMPTY);
        grid.set(5, 5, CellState.MOUSE);
        grid.set(new HexCoord(2, 3), CellState.WALL);

        assertEquals(CellState.MOUSE, grid.get(5, 5));
        assertEquals(CellState.WALL, grid.get(2, 3));
        assertEquals(121, grid.stream().count());
        assertThrows(IndexOutOfBoundsException.class, () -> grid.get(-1, 0));
        assertThrows(IndexOutOfBoundsException.class, () -> grid.set(11, 5, CellState.WALL));
    }

    @Test
    void oddAndEvenRowNeighborsFollowOddROffsetGeometry() {
        HexGrid<Integer> grid = new HexGrid<>(11, 0);

        // odd row (5, 5)
        List<HexCoord> oddNeighbors = grid.neighbors(5, 5);
        assertEquals(6, oddNeighbors.size());
        assertTrue(oddNeighbors.containsAll(List.of(
                new HexCoord(4, 5), new HexCoord(4, 6),
                new HexCoord(5, 4), new HexCoord(5, 6),
                new HexCoord(6, 5), new HexCoord(6, 6)
        )));

        // even row (4, 5)
        List<HexCoord> evenNeighbors = grid.neighbors(4, 5);
        assertEquals(6, evenNeighbors.size());
        assertTrue(evenNeighbors.containsAll(List.of(
                new HexCoord(3, 4), new HexCoord(3, 5),
                new HexCoord(4, 4), new HexCoord(4, 6),
                new HexCoord(5, 4), new HexCoord(5, 5)
        )));
    }

    @Test
    void hexDistanceMatchesShortestStepCount() {
        HexGrid<Integer> grid = new HexGrid<>(11, 0);
        HexCoord center = new HexCoord(5, 5);

        assertEquals(0, grid.hexDistance(center, center));
        assertEquals(1, grid.hexDistance(center, new HexCoord(4, 6)));
        assertEquals(5, grid.hexDistance(center, new HexCoord(0, 5)));
    }

    @Test
    void copyProducesIndependentGrid() {
        HexGrid<CellState> original = new HexGrid<>(5, CellState.EMPTY);
        original.set(2, 2, CellState.MOUSE);

        HexGrid<CellState> clone = original.copy();
        clone.set(2, 2, CellState.WALL);

        assertEquals(CellState.MOUSE, original.get(2, 2));
        assertEquals(CellState.WALL, clone.get(2, 2));
    }

    @Test
    void hexBoardMovesMouseAndDetectsTrapOrEscape() {
        HexBoard board = new HexBoard();
        HexCoord center = new HexCoord(5, 5);

        assertEquals(center, board.getMousePos());
        assertFalse(board.placeWall(center));

        // Move the mouse to a valid neighbor
        HexCoord step = new HexCoord(4, 6);
        assertTrue(board.moveMouse(step));
        assertEquals(step, board.getMousePos());
        assertEquals(CellState.EMPTY, board.getGrid().get(center));
        assertEquals(CellState.MOUSE, board.getGrid().get(step));

        // Full Mouse Surround
        for (HexCoord neighbor : board.getFreeNeighbors(step)) {
            assertFalse(board.isMouseTrapped());
            assertTrue(board.placeWall(neighbor));
        }
        assertTrue(board.isMouseTrapped());
    }
}
