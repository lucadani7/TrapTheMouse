package com.lucadani.trapthemouse.model;

import com.lucadani.trapthemouse.datastructure.HexGrid;

import java.util.List;

public class HexBoard {
    public static final int DEFAULT_SIZE = 11;

    private final HexGrid<CellState> grid;
    private HexCoord mousePos;

    public HexBoard() {
        this(DEFAULT_SIZE);
    }

    public HexBoard(int size) {
        this.grid = new HexGrid<>(size, CellState.EMPTY);
        this.mousePos = new HexCoord(size / 2, size / 2);
        this.grid.set(mousePos, CellState.MOUSE);
    }

    private HexBoard(HexBoard source) {
        this.grid = source.grid.copy();
        this.mousePos = source.mousePos;
    }

    public boolean placeWall(HexCoord coord) {
        if (!grid.isValid(coord) || grid.get(coord) != CellState.EMPTY) {
            return false;
        }
        grid.set(coord, CellState.WALL);
        return true;
    }

    public void removeWall(HexCoord coord) {
        if (grid.isValid(coord) && grid.get(coord) == CellState.WALL) {
            grid.set(coord, CellState.EMPTY);
        }
    }

    public boolean moveMouse(HexCoord target) {
        if (!grid.neighbors(mousePos).contains(target) || grid.get(target) != CellState.EMPTY) {
            return false;
        }
        grid.set(mousePos, CellState.EMPTY);
        this.mousePos = target;
        grid.set(mousePos, CellState.MOUSE);
        return true;
    }

    public List<HexCoord> getFreeNeighbors(HexCoord coord) {
        return grid.matchingNeighbors(coord, state -> state == CellState.EMPTY);
    }

    public boolean isMouseOnEdge() {
        return grid.isBoundary(mousePos);
    }

    public boolean isMouseTrapped() {
        return getFreeNeighbors(mousePos).isEmpty();
    }

    public HexGrid<CellState> getGrid() {
        return grid;
    }

    public HexCoord getMousePos() {
        return mousePos;
    }

    public int getSize() {
        return grid.rows();
    }

    public HexBoard copy() {
        return new HexBoard(this);
    }
}
