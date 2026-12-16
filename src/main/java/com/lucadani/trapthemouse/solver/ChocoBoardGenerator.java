package com.lucadani.trapthemouse.solver;

import com.lucadani.trapthemouse.datastructure.HexCell;
import com.lucadani.trapthemouse.datastructure.HexGrid;
import com.lucadani.trapthemouse.model.CellState;
import com.lucadani.trapthemouse.model.Difficulty;
import com.lucadani.trapthemouse.model.HexBoard;
import com.lucadani.trapthemouse.model.HexCoord;
import org.chocosolver.solver.Model;
import org.chocosolver.solver.Solver;
import org.chocosolver.solver.search.strategy.Search;
import org.chocosolver.solver.variables.BoolVar;

import java.util.*;
import java.util.concurrent.ThreadLocalRandom;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.function.Predicate;
import java.util.stream.Collectors;

public class ChocoBoardGenerator {
    public HexBoard generate(Difficulty difficulty) {
        return generate(difficulty, HexBoard.DEFAULT_SIZE);
    }

    public HexBoard generate(Difficulty difficulty, int boardSize) {
        return generateWithOptionalSeed(difficulty, boardSize, null);
    }

    public HexBoard generateDeterministic(Difficulty difficulty, long seed) {
        return generateWithOptionalSeed(difficulty, HexBoard.DEFAULT_SIZE, seed);
    }

    private HexBoard generateWithOptionalSeed(Difficulty difficulty, int boardSize, Long baseSeed) {
        int centerRow = boardSize / 2;
        int centerCol = boardSize / 2;
        int centerIndex = centerRow * boardSize + centerCol;

        for (int attempt = 0; attempt < 25; attempt++) {
            long seed = (baseSeed != null)
                ? (baseSeed + attempt * 9973L)
                : ThreadLocalRandom.current().nextLong();
            HexBoard candidate = solveCspBoard(difficulty.getInitialWalls(), boardSize, centerIndex, seed);
            if (candidate != null && hasEscapePath(candidate)) {
                return candidate;
            }
        }
        return generateFallbackBoard(difficulty.getInitialWalls(), boardSize, baseSeed);
    }

    private HexBoard solveCspBoard(int targetWalls, int boardSize, int centerIndex, long seed) {
        int totalCells = boardSize * boardSize;
        Model model = new Model("TrapTheMouse-BoardGenerator");
        BoolVar[] cells = model.boolVarArray("cell", totalCells);

        model.arithm(cells[centerIndex], "=", 0).post();
        model.sum(cells, "=", targetWalls).post();

        HexGrid<BoolVar> varGrid = new HexGrid<>(boardSize, boardSize, (r, c) -> cells[r * boardSize + c]);
        HexCoord centerCoord = new HexCoord(boardSize / 2, boardSize / 2);

        for (int r = 0; r < boardSize; r++) {
            for (int c = 0; c < boardSize; c++) {
                HexCoord coord = new HexCoord(r, c);
                var neighborCoords = varGrid.neighbors(coord);
                BoolVar[] neighborVars = neighborCoords.stream().map(varGrid::get).toArray(BoolVar[]::new);
                model.sum(neighborVars, "<=", coord.equals(centerCoord) ? 2 : 3).post();
            }
        }

        Solver solver = model.getSolver();
        solver.setSearch(Search.randomSearch(cells, seed));
        solver.limitTime("150ms");

        if (!solver.solve()) {
            return null;
        }

        HexBoard board = new HexBoard(boardSize);
        for (int i = 0; i < totalCells; i++) {
            if (cells[i].getValue() == 1) {
                board.placeWall(HexCoord.fromIndex(i, boardSize));
            }
        }
        return board;
    }

    public boolean hasEscapePath(HexBoard board) {
        int size = board.getSize();
        HexGrid<CellState> grid = board.getGrid();
        BitSet visited = new BitSet(size * size);
        Queue<HexCoord> queue = new ArrayDeque<>();

        HexCoord start = board.getMousePos();
        visited.set(start.toIndex(size));
        queue.add(start);

        while (!queue.isEmpty()) {
            HexCoord current = queue.poll();
            if (grid.isBoundary(current)) {
                return true;
            }
            for (HexCoord next : board.getFreeNeighbors(current)) {
                int nextIdx = next.toIndex(size);
                if (!visited.get(nextIdx)) {
                    visited.set(nextIdx);
                    queue.add(next);
                }
            }
        }
        return false;
    }

    private HexBoard generateFallbackBoard(int targetWalls, int boardSize, Long baseSeed) {
        HexBoard board = new HexBoard(boardSize);
        HexCoord center = board.getMousePos();

        List<HexCoord> candidates = board.getGrid().stream()
                .map(HexCell::coord)
                .filter(coord -> !coord.equals(center))
                .collect(Collectors.toCollection(ArrayList::new));

        Random rng = (baseSeed != null) ? new Random(baseSeed) : ThreadLocalRandom.current();
        Collections.shuffle(candidates, rng);

        Predicate<HexCoord> tryPlaceValidWall = coord -> {
            if (!board.placeWall(coord)) {
                return false;
            }
            if (!hasEscapePath(board)) {
                board.removeWall(coord);
                return false;
            }
            return true;
        };

        AtomicInteger placed = new AtomicInteger(0);
        candidates.stream()
                .takeWhile(coord -> placed.get() < targetWalls)
                .filter(tryPlaceValidWall)
                .forEach(coord -> placed.incrementAndGet());

        return board;
    }
}
