package com.lucadani.trapthemouse.model;

public record HexCoord(int row, int col) {
    public int toIndex(int boardSize) {
        return row * boardSize + col;
    }

    public static HexCoord fromIndex(int index, int boardSize) {
        return new HexCoord(index / boardSize, index % boardSize);
    }
}
