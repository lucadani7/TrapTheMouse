package com.lucadani.trapthemouse.persistence;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

@Embeddable
public class DifficultyStatEmbeddable {

    @Column(name = "played", nullable = false)
    private int played;

    @Column(name = "won", nullable = false)
    private int won;

    @Column(name = "best_moves")
    private Integer bestMoves;

    public int getPlayed() {
        return played;
    }

    public void setPlayed(int played) {
        this.played = played;
    }

    public int getWon() {
        return won;
    }

    public void setWon(int won) {
        this.won = won;
    }

    public Integer getBestMoves() {
        return bestMoves;
    }

    public void setBestMoves(Integer bestMoves) {
        this.bestMoves = bestMoves;
    }
}
