package com.lucadani.trapthemouse.ai;

import com.lucadani.trapthemouse.model.HexBoard;
import com.lucadani.trapthemouse.model.HexCoord;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;

public class MediumMouseAI implements MouseAIStrategy {
  @Override
  public Optional<HexCoord> chooseNextMove(HexBoard board) {
    List<HexCoord> moves = board.getFreeNeighbors(board.getMousePos());
    if (moves.isEmpty()) {
      return Optional.empty();
    }

    // // Follow the shortest BFS path to the edge; if trapped, maximize open neighbors
    return HexPathFinder.analyze(board)
        .nextStep()
        .or(
            () ->
                moves.stream().max(Comparator.comparingInt(c -> board.getFreeNeighbors(c).size())));
  }
}
