package com.lucadani.trapthemouse.model;

public enum Difficulty {
    AMATEUR(17, 1),
    EASY(14, 1),
    MEDIUM(11, 2),
    HARD(8, 3),
    LEGENDARY(6, 12);

    private final int initialWalls;
    private final int searchDepth;

    Difficulty(int initialWalls, int searchDepth) {
        this.initialWalls = initialWalls;
        this.searchDepth = searchDepth;
    }

    public int getInitialWalls() {
        return initialWalls;
    }

    public int getSearchDepth() {
        return searchDepth;
    }
}
