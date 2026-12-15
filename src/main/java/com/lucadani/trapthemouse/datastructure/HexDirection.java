package com.lucadani.trapthemouse.datastructure;

public enum HexDirection {
    NORTH_WEST, NORTH_EAST,
    WEST, EAST,
    SOUTH_WEST, SOUTH_EAST;

    private static final int[][] EVEN_ROW_OFFSETS = {
            {-1, -1}, {-1, 0}, {0, -1}, {0, 1}, {1, -1}, {1, 0}
    };
    private static final int[][] ODD_ROW_OFFSETS = {
            {-1, 0}, {-1, 1}, {0, -1}, {0, 1}, {1, 0}, {1, 1}
    };

    public int[] offsetForRow(int row) {
        return (row % 2 == 0) ? EVEN_ROW_OFFSETS[ordinal()] : ODD_ROW_OFFSETS[ordinal()];
    }
}
