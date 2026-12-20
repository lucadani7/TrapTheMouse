package com.lucadani.trapthemouse.ai;

import static org.junit.jupiter.api.Assertions.*;

import com.lucadani.trapthemouse.model.Difficulty;
import com.lucadani.trapthemouse.model.HexBoard;
import com.lucadani.trapthemouse.model.HexCoord;
import java.time.Duration;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;

public class MouseAITest {
  @ParameterizedTest
  @EnumSource(Difficulty.class)
  void everyDifficultyChoosesValidFreeNeighborOnOpenBoard(Difficulty difficulty) {
    HexBoard board = new HexBoard();
    MouseAIStrategy ai = MouseAIFactory.forDifficulty(difficulty);

    Optional<HexCoord> move = ai.chooseNextMove(board);

    assertTrue(move.isPresent(), "AI must find a valid move on an open board");
    assertTrue(
        board.getFreeNeighbors(board.getMousePos()).contains(move.get()),
        "The selected move must be an open neighbor of the mouse");
  }

  @ParameterizedTest
  @EnumSource(Difficulty.class)
  void everyDifficultyReturnsEmptyWhenMouseIsTrapped(Difficulty difficulty) {
    HexBoard board = new HexBoard();
    HexCoord mousePos = board.getMousePos();
    board.getFreeNeighbors(mousePos).forEach(board::placeWall);

    MouseAIStrategy ai = MouseAIFactory.forDifficulty(difficulty);
    assertEquals(
        Optional.empty(),
        ai.chooseNextMove(board),
        "AI must return Optional.empty() when the mouse is completely trapped");
  }

  @ParameterizedTest
  @EnumSource(
      value = Difficulty.class,
      names = {"EASY", "MEDIUM", "HARD", "LEGENDARY"})
  void smartStrategiesTakeImmediateWinningMoveOnBoundary(Difficulty difficulty) {
    HexBoard board = new HexBoard();

    // Step the mouse from (5, 5) to one cell below the top edge: (1, 5)
    board.moveMouse(new HexCoord(4, 5));
    board.moveMouse(new HexCoord(3, 5));
    board.moveMouse(new HexCoord(2, 5));
    board.moveMouse(new HexCoord(1, 5));

    MouseAIStrategy ai = MouseAIFactory.forDifficulty(difficulty);
    Optional<HexCoord> move = ai.chooseNextMove(board);

    assertTrue(move.isPresent());
    assertTrue(
        board.getGrid().isBoundary(move.get()),
        "Strategy " + difficulty + " must escape immediately when 1 step from the edge");
  }

  @ParameterizedTest
  @EnumSource(
      value = Difficulty.class,
      names = {"MEDIUM", "HARD", "LEGENDARY"})
  void pathfindingStrategiesDetourAroundBlockedDirection(Difficulty difficulty) {
    HexBoard board = new HexBoard();
    HexCoord center = board.getMousePos(); // (5, 5)

    // Completely block left/upper-left/lower-left neighbors to force going around
    board.placeWall(new HexCoord(4, 5));
    board.placeWall(new HexCoord(5, 4));
    board.placeWall(new HexCoord(6, 5));

    MouseAIStrategy ai = MouseAIFactory.forDifficulty(difficulty);
    Optional<HexCoord> move = ai.chooseNextMove(board);

    assertTrue(move.isPresent());
    assertTrue(board.getFreeNeighbors(center).contains(move.get()));
    assertTrue(HexPathFinder.analyze(board).canEscape());
  }

  @Test
  void legendaryAiRespectsTimeBudgetAndFindsEscape() {
    HexBoard board = new HexBoard();
    board.placeWall(new HexCoord(4, 5));
    board.placeWall(new HexCoord(4, 6));
    board.placeWall(new HexCoord(5, 6));

    MouseAIStrategy legendary = MouseAIFactory.forDifficulty(Difficulty.LEGENDARY);

    Optional<HexCoord> move =
        assertTimeoutPreemptively(
            Duration.ofMillis(350),
            () -> legendary.chooseNextMove(board),
            "LegendaryMouseAI must not exceed its time budget");

    assertTrue(move.isPresent());
    assertTrue(board.getFreeNeighbors(board.getMousePos()).contains(move.get()));
  }

  @Test
  void legendaryAiPicksTheNeighborThatCannotBeSealedOff() {
    // The mouse is two rows below the border. One upward neighbor keeps two free border cells (a
    // double threat the trapper cannot block in one turn); the other keeps only one.
    HexBoard board = new HexBoard();
    board.moveMouse(new HexCoord(4, 5));
    board.moveMouse(new HexCoord(3, 5));
    board.moveMouse(new HexCoord(2, 5));
    HexCoord mouse = board.getMousePos();

    List<HexCoord> upward =
        board.getFreeNeighbors(mouse).stream().filter(c -> c.row() == 1).toList();
    assertEquals(2, upward.size());
    HexCoord weak = upward.get(0);
    HexCoord strong = upward.get(1);

    List<HexCoord> weakExits =
        board.getGrid().neighbors(weak).stream()
            .filter(c -> board.getGrid().isBoundary(c))
            .toList();
    List<HexCoord> sharedWithStrong = board.getGrid().neighbors(strong);
    for (HexCoord exit : weakExits) {
      if (!sharedWithStrong.contains(exit)) {
        board.placeWall(exit); // leave the weak neighbor with only the exit it shares
      }
    }
    long strongExits =
        board.getGrid().neighbors(strong).stream()
            .filter(
                c -> board.getGrid().isBoundary(c) && board.getFreeNeighbors(strong).contains(c))
            .count();
    assertTrue(strongExits >= 2, "Test setup: the strong neighbor must keep two exits");

    Optional<HexCoord> move = new LegendaryMouseAI().chooseNextMove(board);

    assertEquals(Optional.of(strong), move);
  }

  @Test
  void legendaryAiAvoidsADeadEndPocketThatTheTrapperCanSealImmediately() {
    HexBoard board = new HexBoard();
    HexCoord mouse = board.getMousePos();
    HexCoord pocketEntrance = board.getFreeNeighbors(mouse).getFirst();

    // Build a two-cell pocket behind the entrance: wall every other neighbor of the pocket cells
    // except the mouse's current cell and the second pocket cell.
    HexCoord pocketTail =
        board.getFreeNeighbors(pocketEntrance).stream()
            .filter(c -> !c.equals(mouse))
            .findFirst()
            .orElseThrow();
    for (HexCoord around : List.of(pocketEntrance, pocketTail)) {
      for (HexCoord cell : board.getGrid().neighbors(around)) {
        if (!cell.equals(mouse) && !cell.equals(pocketEntrance) && !cell.equals(pocketTail)) {
          board.placeWall(cell);
        }
      }
    }
    assertTrue(board.getFreeNeighbors(mouse).size() >= 2, "Test setup: other moves must remain");

    for (int i = 0; i < 10; i++) {
      HexCoord move = new LegendaryMouseAI().chooseNextMove(board).orElseThrow();
      assertNotEquals(pocketEntrance, move, "Legendary stepped into a pocket the trapper seals");
    }
  }

  @Test
  void legendaryAiBeatsAGreedyTrapperOnAnOpenBoard() {
    HexBoard board = new HexBoard();
    for (HexCoord wall :
        new HexCoord[] {
          new HexCoord(3, 3), new HexCoord(3, 7), new HexCoord(7, 3), new HexCoord(7, 7)
        }) {
      board.placeWall(wall);
    }
    MouseAIStrategy ai = new LegendaryMouseAI();

    for (int turn = 0; turn < 60; turn++) {
      // Trapper blocks the first cell of the mouse's shortest route.
      var analysis = HexPathFinder.analyze(board);
      if (!analysis.canEscape()) {
        fail("Mouse got enclosed by a greedy trapper on an open board");
      }
      analysis.nextStep().ifPresent(board::placeWall);
      if (board.isMouseTrapped()) {
        fail("Mouse got trapped by a greedy trapper on an open board");
      }
      HexCoord move = ai.chooseNextMove(board).orElseThrow();
      board.moveMouse(move);
      if (board.isMouseOnEdge()) {
        return;
      }
    }
    fail("Mouse never reached the border");
  }
}
