package com.lucadani.trapthemouse.ai;

import com.lucadani.trapthemouse.model.CellState;
import com.lucadani.trapthemouse.model.Difficulty;
import com.lucadani.trapthemouse.model.HexBoard;
import com.lucadani.trapthemouse.model.HexCoord;

import java.util.*;
import java.util.stream.IntStream;

public class LegendaryMouseAI implements MouseAIStrategy {
    private static final List<EnumMap<CellState, Long>> ZOBRIST_TABLE = initZobrist();
    private static final long ZOBRIST_MOUSE_TURN = 0x9E3779B97F4A7C15L;
    private static final int INF = 1_000_000;
    private static final int WIN_SCORE = 100_000;
    private static final int LOSS_SCORE = -100_000;
    private static final long TIME_BUDGET_NANOS = 120_000_000L; // 120ms per move
    private final int maxDepth;

    public LegendaryMouseAI() {
        this(Difficulty.LEGENDARY.getSearchDepth());
    }

    public LegendaryMouseAI(int maxDepth) {
        this.maxDepth = maxDepth;
    }

    @Override
    public Optional<HexCoord> chooseNextMove(HexBoard board) {
        List<HexCoord> moves = orderMouseMoves(board, board.getFreeNeighbors(board.getMousePos()));
        if (moves.size() <= 1) {
            return moves.stream().findFirst();
        }

        // One-step immediate escape
        Optional<HexCoord> immediateEscape = moves.stream().filter(move -> board.getGrid().isBoundary(move)).findFirst();
        if (immediateEscape.isPresent()) {
            return immediateEscape;
        }

        long deadline = System.nanoTime() + TIME_BUDGET_NANOS;
        Map<Long, Integer> transpositionTable = new HashMap<>(4096);
        ScoredMove best = new ScoredMove(moves.getFirst(), -INF);

        for (int depth = 2; depth <= maxDepth && System.nanoTime() <= deadline; depth += 2) {
            Optional<ScoredMove> candidate = searchAtDepth(board, moves, depth, deadline, transpositionTable);
            if (candidate.isEmpty()) {
                break; // Time expired mid-depth; keeping the previous completed result
            }
            best = candidate.get();
            if (best.score() >= WIN_SCORE - 50) {
                break; // Forced escape found
            }
        }

        return Optional.of(best.move());
    }

    private Optional<ScoredMove> searchAtDepth(HexBoard board, List<HexCoord> moves, int depth, long deadline, Map<Long, Integer> tt) {
        ScoredMove best = new ScoredMove(moves.getFirst(), -INF);

        for (HexCoord move : moves) {
            if (System.nanoTime() > deadline) {
                return Optional.empty();
            }
            HexBoard next = board.copy();
            next.moveMouse(move);

            int score = -negaMax(next, depth - 1, -INF, INF, false, deadline, tt);
            if (score > best.score()) {
                best = new ScoredMove(move, score);
            }
        }
        return Optional.of(best);
    }

    private int negaMax(HexBoard board, int depth, int alpha, int beta, boolean mouseTurn, long deadline, Map<Long, Integer> tt) {
        int perspective = mouseTurn ? 1 : -1;

        if (board.isMouseOnEdge()) {
            return perspective * (WIN_SCORE + depth);
        }
        if (board.isMouseTrapped()) {
            return perspective * (LOSS_SCORE - depth);
        }
        if (depth == 0 || System.nanoTime() > deadline) {
            return perspective * HardMouseAI.scoreBoard(board);
        }

        long stateKey = computeBoardHash(board, mouseTurn, depth);
        Integer cached = tt.get(stateKey);
        if (cached != null) {
            return cached;
        }

        int bestScore = -INF;
        for (HexBoard nextState : generateNextStates(board, mouseTurn)) {
            int score = -negaMax(nextState, depth - 1, -beta, -alpha, !mouseTurn, deadline, tt);
            bestScore = Math.max(bestScore, score);
            alpha = Math.max(alpha, score);
            if (alpha >= beta) {
                break; // Pruning (Alpha-Beta cutoff)
            }
        }

        tt.put(stateKey, bestScore);
        return bestScore;
    }

    private List<HexBoard> generateNextStates(HexBoard board, boolean mouseTurn) {
        if (mouseTurn) {
            return orderMouseMoves(board, board.getFreeNeighbors(board.getMousePos())).stream()
                    .map(move -> {
                        HexBoard next = board.copy();
                        next.moveMouse(move);
                        return next;
                    })
                    .toList();
        }
        return getTacticalWallCandidates(board).stream()
                .map(wall -> {
                    HexBoard next = board.copy();
                    next.placeWall(wall);
                    return next;
                })
                .toList();
    }

    private List<HexCoord> orderMouseMoves(HexBoard board, List<HexCoord> moves) {
        int size = board.getSize();
        List<HexCoord> ordered = new ArrayList<>(moves);
        ordered.sort(Comparator.comparingInt(c ->
                Math.min(Math.min(c.row(), size - 1 - c.row()), Math.min(c.col(), size - 1 - c.col()))
        ));
        return ordered;
    }

    /**
     * Reduces the branching factor from ~100 to ~8-12 tactically relevant walls
     * (along the shortest escape route and in the mouse's immediate vicinity).
     */
    private List<HexCoord> getTacticalWallCandidates(HexBoard board) {
        Set<HexCoord> candidates = new LinkedHashSet<>(board.getFreeNeighbors(board.getMousePos()));
        var analysis = HexPathFinder.analyze(board);
        if (analysis.canEscape()) {
            candidates.addAll(analysis.shortestPath());
        }
        candidates.remove(board.getMousePos());
        return List.copyOf(candidates);
    }

    private static List<EnumMap<CellState, Long>> initZobrist() {
        SplittableRandom rng = new SplittableRandom(42L);
        return IntStream.range(0, HexBoard.DEFAULT_SIZE * HexBoard.DEFAULT_SIZE)
                .mapToObj(i -> {
                    EnumMap<CellState, Long> stateHashes = new EnumMap<>(CellState.class);
                    for (CellState state : CellState.values()) {
                        stateHashes.put(state, rng.nextLong());
                    }
                    return stateHashes;
                })
                .toList();
    }

    private long computeBoardHash(HexBoard board, boolean mouseTurn, int depth) {
        int size = board.getSize();
        long cellsHash = board.getGrid().stream()
                .filter(cell -> cell.value() != CellState.EMPTY)
                .mapToLong(cell -> ZOBRIST_TABLE.get(cell.coord().toIndex(size)).get(cell.value()))
                .reduce(0L, (a, b) -> a ^ b);

        return cellsHash ^ (mouseTurn ? ZOBRIST_MOUSE_TURN : 0L) ^ ((long) depth * 0xBF58476D1CE4E5B9L);
    }
}
