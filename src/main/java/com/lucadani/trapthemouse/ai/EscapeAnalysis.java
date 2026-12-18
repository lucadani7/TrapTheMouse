package com.lucadani.trapthemouse.ai;

import com.lucadani.trapthemouse.model.HexCoord;
import java.util.List;
import java.util.Optional;

public record EscapeAnalysis(
    int shortestDistanceToEdge,
    int reachableBoundaryCells,
    int reachableAreaSize,
    List<HexCoord> shortestPath) {
  public boolean canEscape() {
    return shortestDistanceToEdge >= 0;
  }

  public Optional<HexCoord> nextStep() {
    return (canEscape() && shortestPath.size() >= 2)
        ? Optional.of(shortestPath.get(1))
        : Optional.empty();
  }
}
