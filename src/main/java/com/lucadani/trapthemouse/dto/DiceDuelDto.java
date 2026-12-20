package com.lucadani.trapthemouse.dto;

/**
 * The 2d6 roll that decides who plays Trapper in round 3. Player 1 is the player who created the
 * room (or was first in the matchmaking queue); {@code rerolls} counts how many ties were rolled
 * again before the winning roll.
 */
public record DiceDuelDto(
    int player1Die1, int player1Die2, int player2Die1, int player2Die2, int rerolls) {
  public int player1Total() {
    return player1Die1 + player1Die2;
  }

  public int player2Total() {
    return player2Die1 + player2Die2;
  }
}
