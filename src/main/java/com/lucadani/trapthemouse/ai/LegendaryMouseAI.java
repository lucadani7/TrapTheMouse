package com.lucadani.trapthemouse.ai;

import com.lucadani.trapthemouse.model.CellState;
import com.lucadani.trapthemouse.model.Difficulty;
import com.lucadani.trapthemouse.model.HexBoard;
import com.lucadani.trapthemouse.model.HexCoord;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Strongest mouse: iterative-deepening alpha-beta over a compact copy of the board.
 *
 * <p>The search works on plain arrays and make/unmake instead of copying {@link HexBoard}s, which
 * is what lets it look several moves further than a copy-based search in the same time budget. The
 * trapper is modelled with every wall that lies on or next to a shortest escape route (not just one
 * route), so blocks placed far ahead of the mouse are anticipated. A position in which the mouse
 * can no longer reach the border is treated as lost, because the trapper then fills the region.
 */
public class LegendaryMouseAI implements MouseAIStrategy {
  private static final int WIN_SCORE = 100_000;
  private static final int LOSS_SCORE = -100_000;

  /** Base score of a position where the border is unreachable (lost; bigger area lasts longer). */
  private static final int ENCLOSED_SCORE = -90_000;

  private static final int INF = 1_000_000;
  private static final long TIME_BUDGET_NANOS = 120_000_000L; // 120ms per move
  private static final int MAX_PLY = 40;

  /** Walls up to this many steps longer than the shortest route are considered by the trapper. */
  private static final int ROUTE_SLACK = 1;

  private static final Map<Integer, Topology> TOPOLOGIES = new ConcurrentHashMap<>();

  private final int maxDepth;

  public LegendaryMouseAI() {
    this(Difficulty.LEGENDARY.getSearchDepth());
  }

  public LegendaryMouseAI(int maxDepth) {
    this.maxDepth = Math.min(maxDepth, MAX_PLY - 2);
  }

  @Override
  public Optional<HexCoord> chooseNextMove(HexBoard board) {
    List<HexCoord> freeMoves = board.getFreeNeighbors(board.getMousePos());
    if (freeMoves.isEmpty()) {
      return Optional.empty();
    }
    // One-step immediate escape.
    for (HexCoord move : freeMoves) {
      if (board.getGrid().isBoundary(move)) {
        return Optional.of(move);
      }
    }
    if (freeMoves.size() == 1) {
      return Optional.of(freeMoves.getFirst());
    }

    Topology topology = TOPOLOGIES.computeIfAbsent(board.getSize(), n -> new Topology(board));
    Search search = new Search(board, topology);
    int best = search.chooseMove(System.nanoTime() + TIME_BUDGET_NANOS, maxDepth);
    return Optional.of(HexCoord.fromIndex(best, board.getSize()));
  }

  /** Immutable neighbour tables for one board size. */
  private static final class Topology {
    final int cells;
    final int[][] neighbors;
    final boolean[] border;
    final int[] borderDistance;

    Topology(HexBoard board) {
      int size = board.getSize();
      cells = size * size;
      neighbors = new int[cells][];
      border = new boolean[cells];
      borderDistance = new int[cells];
      for (int row = 0; row < size; row++) {
        for (int col = 0; col < size; col++) {
          HexCoord coord = new HexCoord(row, col);
          int index = coord.toIndex(size);
          neighbors[index] =
              board.getGrid().neighbors(coord).stream().mapToInt(n -> n.toIndex(size)).toArray();
          border[index] = board.getGrid().isBoundary(coord);
          borderDistance[index] =
              Math.min(Math.min(row, size - 1 - row), Math.min(col, size - 1 - col));
        }
      }
    }
  }

  /** One search; owns mutable state, so it is created per move and never shared. */
  private static final class Search {
    private final Topology topo;
    private final int[][] neighbors;
    private final boolean[] border;
    private final boolean[] wall;
    private int mouse;

    // Scratch space reused by every node (no allocation inside the search).
    private final int[] distFromMouse;
    private final int[] distToBorder;
    private final int[] queue;
    private final int[][] moveBuffers = new int[MAX_PLY + 1][];
    private final int[][] keyBuffers = new int[MAX_PLY + 1][];

    // Result of the last analyze(): shortest distance to the border (-1 if unreachable),
    // number of reachable border cells and reachable area.
    private int shortest;
    private int exits;
    private int area;

    private long deadline;
    private long nodes;
    private boolean aborted;

    Search(HexBoard board, Topology topo) {
      this.topo = topo;
      this.neighbors = topo.neighbors;
      this.border = topo.border;
      this.wall = new boolean[topo.cells];
      for (var cell : board.getGrid()) {
        wall[cell.coord().toIndex(board.getSize())] = cell.value() == CellState.WALL;
      }
      this.mouse = board.getMousePos().toIndex(board.getSize());
      this.distFromMouse = new int[topo.cells];
      this.distToBorder = new int[topo.cells];
      this.queue = new int[topo.cells];
      for (int i = 0; i < moveBuffers.length; i++) {
        moveBuffers[i] = new int[topo.cells];
        keyBuffers[i] = new int[topo.cells];
      }
    }

    /** Returns the chosen destination. Needs at least two free moves, none on the border. */
    int chooseMove(long deadlineNanos, int maxPlies) {
      this.deadline = deadlineNanos;
      int[] moves = new int[neighbors[mouse].length];
      int count = 0;
      for (int next : neighbors[mouse]) {
        if (!wall[next]) {
          moves[count++] = next;
        }
      }
      int best = moves[0];
      int origin = mouse;

      for (int depth = 2; depth <= maxPlies; depth += 2) {
        int bestScore = -INF;
        int bestMove = -1;
        for (int i = 0; i < count; i++) {
          mouse = moves[i];
          int score = trapperNode(depth - 1, bestScore, INF, 0);
          mouse = origin;
          if (aborted) {
            break;
          }
          if (score > bestScore) {
            bestScore = score;
            bestMove = moves[i];
          }
        }
        if (aborted) {
          break; // keep the previous completed iteration
        }
        best = bestMove;
        moveToFront(moves, count, bestMove);
        if (bestScore >= WIN_SCORE - 50 || bestScore <= LOSS_SCORE + 50) {
          break; // forced result, deeper search cannot change it
        }
      }
      mouse = origin;
      return best;
    }

    private static void moveToFront(int[] moves, int count, int move) {
      for (int i = 0; i < count; i++) {
        if (moves[i] == move) {
          System.arraycopy(moves, 0, moves, 1, i);
          moves[0] = move;
          return;
        }
      }
    }

    /** Mouse to move; returns the score from the mouse's point of view. */
    private int mouseNode(int depth, int alpha, int beta, int ply) {
      if (outOfTime()) {
        return 0;
      }
      int[] moves = moveBuffers[ply];
      int count = 0;
      for (int next : neighbors[mouse]) {
        if (wall[next]) {
          continue;
        }
        if (border[next]) {
          return WIN_SCORE + depth;
        }
        moves[count++] = next;
      }
      if (count == 0) {
        return LOSS_SCORE - depth;
      }
      if (depth == 0) {
        analyze();
        return evaluate();
      }
      sortByBorderDistance(moves, count);

      int best = -INF;
      int origin = mouse;
      for (int i = 0; i < count; i++) {
        mouse = moves[i];
        int score = trapperNode(depth - 1, alpha, beta, ply + 1);
        mouse = origin;
        if (aborted) {
          return 0;
        }
        best = Math.max(best, score);
        alpha = Math.max(alpha, best);
        if (alpha >= beta) {
          break;
        }
      }
      return best;
    }

    /** Trapper to move; returns the score from the mouse's point of view. */
    private int trapperNode(int depth, int alpha, int beta, int ply) {
      if (outOfTime()) {
        return 0;
      }
      analyze();
      if (shortest < 0) {
        return ENCLOSED_SCORE + area;
      }
      if (depth == 0) {
        return evaluate();
      }
      int count = generateWalls(ply);
      int[] walls = moveBuffers[ply];

      int best = INF;
      for (int i = 0; i < count; i++) {
        int placed = walls[i];
        wall[placed] = true;
        int score = mouseNode(depth - 1, alpha, beta, ply + 1);
        wall[placed] = false;
        if (aborted) {
          return 0;
        }
        best = Math.min(best, score);
        beta = Math.min(beta, best);
        if (alpha >= beta) {
          break;
        }
      }
      return best;
    }

    private boolean outOfTime() {
      if (aborted) {
        return true;
      }
      if ((++nodes & 1023) == 0 && System.nanoTime() > deadline) {
        aborted = true;
      }
      return aborted;
    }

    /** Breadth-first search from the mouse; fills distFromMouse and the summary fields. */
    private void analyze() {
      Arrays.fill(distFromMouse, -1);
      int head = 0;
      int tail = 0;
      queue[tail++] = mouse;
      distFromMouse[mouse] = 0;
      shortest = -1;
      exits = 0;
      area = 0;
      while (head < tail) {
        int current = queue[head++];
        area++;
        if (border[current]) {
          exits++;
          if (shortest < 0) {
            shortest = distFromMouse[current];
          }
          continue; // reaching the border ends the escape; no need to expand it
        }
        for (int next : neighbors[current]) {
          if (!wall[next] && distFromMouse[next] < 0) {
            distFromMouse[next] = distFromMouse[current] + 1;
            queue[tail++] = next;
          }
        }
      }
    }

    private int evaluate() {
      if (shortest < 0) {
        return ENCLOSED_SCORE + area;
      }
      int mobility = 0;
      for (int next : neighbors[mouse]) {
        if (!wall[next]) {
          mobility++;
        }
      }
      // Short distance, several distinct exits, room to manoeuvre.
      return (20 - shortest) * 1_000 + exits * 120 + mobility * 80 + area * 10;
    }

    /**
     * Fills moveBuffers[ply] with the walls worth trying, best first: cells on (or one step off) a
     * shortest escape route plus every free neighbour of the mouse. Needs a fresh analyze().
     */
    private int generateWalls(int ply) {
      // Distance from every free cell to the border, not passing through border cells.
      Arrays.fill(distToBorder, -1);
      int head = 0;
      int tail = 0;
      for (int i = 0; i < topo.cells; i++) {
        if (border[i] && !wall[i]) {
          distToBorder[i] = 0;
          queue[tail++] = i;
        }
      }
      while (head < tail) {
        int current = queue[head++];
        for (int next : neighbors[current]) {
          if (!wall[next] && !border[next] && distToBorder[next] < 0) {
            distToBorder[next] = distToBorder[current] + 1;
            queue[tail++] = next;
          }
        }
      }

      int[] walls = moveBuffers[ply];
      int[] keys = keyBuffers[ply];
      int count = 0;
      for (int cell = 0; cell < topo.cells; cell++) {
        if (cell == mouse || wall[cell] || distFromMouse[cell] < 0 || distToBorder[cell] < 0) {
          continue;
        }
        int routeLength = distFromMouse[cell] + distToBorder[cell];
        if (routeLength <= shortest + ROUTE_SLACK || distFromMouse[cell] == 1) {
          walls[count] = cell;
          keys[count] = routeLength * 16 + Math.min(distFromMouse[cell], 15);
          count++;
        }
      }
      // Insertion sort: short routes first, then closest to the mouse (best cut-offs).
      for (int i = 1; i < count; i++) {
        int cell = walls[i];
        int key = keys[i];
        int j = i - 1;
        while (j >= 0 && keys[j] > key) {
          walls[j + 1] = walls[j];
          keys[j + 1] = keys[j];
          j--;
        }
        walls[j + 1] = cell;
        keys[j + 1] = key;
      }
      return count;
    }

    private void sortByBorderDistance(int[] moves, int count) {
      for (int i = 1; i < count; i++) {
        int cell = moves[i];
        int key = topo.borderDistance[cell];
        int j = i - 1;
        while (j >= 0 && topo.borderDistance[moves[j]] > key) {
          moves[j + 1] = moves[j];
          j--;
        }
        moves[j + 1] = cell;
      }
    }
  }
}
