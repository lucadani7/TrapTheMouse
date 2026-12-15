package com.lucadani.trapthemouse.ai;

import com.lucadani.trapthemouse.datastructure.HexGrid;
import com.lucadani.trapthemouse.model.CellState;
import com.lucadani.trapthemouse.model.HexBoard;
import com.lucadani.trapthemouse.model.HexCoord;

import java.util.*;

public class HexPathFinder {
    // Fully analyze the mouse's escape options via a single BitSet-backed BFS
    public static EscapeAnalysis analyze(HexBoard board) {
        int size = board.getSize();
        int totalCells = size * size;
        HexGrid<CellState> grid = board.getGrid();
        HexCoord start = board.getMousePos();
        if (grid.isBoundary(start)) {
            return new EscapeAnalysis(0, 1, 1, List.of(start));
        }

        BitSet visited = new BitSet(totalCells);
        int[] parent = new int[totalCells];
        int[] dist = new int[totalCells];
        Arrays.fill(parent, -1);
        Arrays.fill(dist, -1);

        Queue<HexCoord> queue = new ArrayDeque<>();
        int startIdx = start.toIndex(size);
        visited.set(startIdx);
        dist[startIdx] = 0;
        queue.add(start);

        int firstBoundaryIdx = -1;
        int boundaryExits = 0;
        int reachableCount = 0;

        while (!queue.isEmpty()) {
            HexCoord current = queue.poll();
            int currIdx = current.toIndex(size);
            reachableCount++;

            if (grid.isBoundary(current)) {
                boundaryExits++;
                if (firstBoundaryIdx == -1) {
                    firstBoundaryIdx = currIdx;
                }
                continue; // Once the mouse reaches the edge, it escapes!
            }

            for (HexCoord next : board.getFreeNeighbors(current)) {
                int nextIdx = next.toIndex(size);
                if (!visited.get(nextIdx)) {
                    visited.set(nextIdx);
                    dist[nextIdx] = dist[currIdx] + 1;
                    parent[nextIdx] = currIdx;
                    queue.add(next);
                }
            }
        }

        if (firstBoundaryIdx == -1) {
            return new EscapeAnalysis(-1, 0, reachableCount, List.of());
        }

        List<HexCoord> path = reconstructPath(parent, firstBoundaryIdx, size);
        return new EscapeAnalysis(dist[firstBoundaryIdx], boundaryExits, reachableCount, path);
    }

    private static List<HexCoord> reconstructPath(int[] parent, int goalIdx, int size) {
        List<HexCoord> path = new ArrayList<>();
        for (int curr = goalIdx; curr != -1; curr = parent[curr]) {
            path.add(HexCoord.fromIndex(curr, size));
        }
        Collections.reverse(path);
        return List.copyOf(path);
    }
}
