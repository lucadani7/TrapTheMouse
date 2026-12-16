import type CellDto from 'Frontend/generated/com/lucadani/trapthemouse/dto/CellDto';
import type HexCoord from 'Frontend/generated/com/lucadani/trapthemouse/model/HexCoord';
import CellState from 'Frontend/generated/com/lucadani/trapthemouse/model/CellState';

export interface HintSuggestion {
  primary: HexCoord;
  secondary?: HexCoord;
  reason: string;
}

const EVEN_ROW_OFFSETS = [
  [-1, -1],
  [-1, 0],
  [0, -1],
  [0, 1],
  [1, -1],
  [1, 0],
];

const ODD_ROW_OFFSETS = [
  [-1, 0],
  [-1, 1],
  [0, -1],
  [0, 1],
  [1, 0],
  [1, 1],
];

function getNeighbors(row: number, col: number, size: number): HexCoord[] {
  const offsets = (row & 1) === 0 ? EVEN_ROW_OFFSETS : ODD_ROW_OFFSETS;
  const result: HexCoord[] = [];
  for (const [dr, dc] of offsets) {
    const nr = row + dr;
    const nc = col + dc;
    if (nr >= 0 && nr < size && nc >= 0 && nc < size) {
      result.push({ row: nr, col: nc });
    }
  }
  return result;
}

function isBoundary(row: number, col: number, size: number): boolean {
  return row === 0 || row === size - 1 || col === 0 || col === size - 1;
}

interface EscapeStats {
  canEscape: boolean;
  shortestDistance: number;
  boundaryExits: number;
  reachableArea: number;
  shortestPath: HexCoord[];
}

function analyzeEscape(grid: CellState[][], mouse: HexCoord, size: number): EscapeStats {
  if (isBoundary(mouse.row, mouse.col, size)) {
    return {
      canEscape: true,
      shortestDistance: 0,
      boundaryExits: 1,
      reachableArea: 1,
      shortestPath: [mouse],
    };
  }

  const total = size * size;
  const visited = new Uint8Array(total);
  const parent = new Int32Array(total).fill(-1);
  const dist = new Int32Array(total).fill(-1);

  const startIdx = mouse.row * size + mouse.col;
  visited[startIdx] = 1;
  dist[startIdx] = 0;

  const queue: number[] = [startIdx];
  let head = 0;
  let firstBoundaryIdx = -1;
  let boundaryExits = 0;
  let reachableArea = 0;

  while (head < queue.length) {
    const currIdx = queue[head++];
    const r = Math.floor(currIdx / size);
    const c = currIdx % size;
    reachableArea++;

    if (isBoundary(r, c, size)) {
      boundaryExits++;
      if (firstBoundaryIdx === -1) {
        firstBoundaryIdx = currIdx;
      }
      continue;
    }

    for (const next of getNeighbors(r, c, size)) {
      if (grid[next.row][next.col] !== CellState.EMPTY) continue;
      const nextIdx = next.row * size + next.col;
      if (!visited[nextIdx]) {
        visited[nextIdx] = 1;
        dist[nextIdx] = dist[currIdx] + 1;
        parent[nextIdx] = currIdx;
        queue.push(nextIdx);
      }
    }
  }

  if (firstBoundaryIdx === -1) {
    return {
      canEscape: false,
      shortestDistance: -1,
      boundaryExits: 0,
      reachableArea,
      shortestPath: [],
    };
  }

  const path: HexCoord[] = [];
  for (let curr = firstBoundaryIdx; curr !== -1; curr = parent[curr]) {
    path.push({ row: Math.floor(curr / size), col: curr % size });
  }
  path.reverse();

  return {
    canEscape: true,
    shortestDistance: dist[firstBoundaryIdx],
    boundaryExits,
    reachableArea,
    shortestPath: path,
  };
}

function evaluateMouseAdvantage(grid: CellState[][], mouse: HexCoord, size: number): number {
  if (isBoundary(mouse.row, mouse.col, size)) {
    return 100_000;
  }
  const freeNeighbors = getNeighbors(mouse.row, mouse.col, size).filter(
    (n) => grid[n.row][n.col] === CellState.EMPTY
  );
  if (freeNeighbors.length === 0) {
    return -100_000;
  }

  const analysis = analyzeEscape(grid, mouse, size);
  const mobility = freeNeighbors.length;

  if (!analysis.canEscape) {
    return -50_000 + analysis.reachableArea * 150 + mobility * 50;
  }

  return (
    (20 - analysis.shortestDistance) * 1_000 +
    analysis.boundaryExits * 120 +
    mobility * 80 +
    analysis.reachableArea * 10
  );
}

export function computeTacticalHint(
  boardSize: number,
  cells: CellDto[],
  mousePos: HexCoord
): HintSuggestion | null {
  const grid: CellState[][] = Array.from({ length: boardSize }, () =>
    Array.from({ length: boardSize }, () => CellState.EMPTY)
  );

  for (const cell of cells) {
    if (cell.state) {
      grid[cell.row][cell.col] = cell.state;
    }
  }
  grid[mousePos.row][mousePos.col] = CellState.MOUSE;

  const baseAnalysis = analyzeEscape(grid, mousePos, boardSize);
  const candidateMap = new Map<string, HexCoord>();

  const addCandidate = (coord: HexCoord) => {
    if (coord.row === mousePos.row && coord.col === mousePos.col) return;
    if (grid[coord.row][coord.col] !== CellState.EMPTY) return;
    candidateMap.set(`${coord.row},${coord.col}`, coord);
  };

  // Immediate neighbors + 2-step perimeter + shortest escape path tiles
  for (const n1 of getNeighbors(mousePos.row, mousePos.col, boardSize)) {
    addCandidate(n1);
    for (const n2 of getNeighbors(n1.row, n1.col, boardSize)) {
      addCandidate(n2);
    }
  }
  for (const step of baseAnalysis.shortestPath) {
    addCandidate(step);
    for (const n of getNeighbors(step.row, step.col, boardSize)) {
      addCandidate(n);
    }
  }

  // Fallback if candidate set is small
  if (candidateMap.size < 4) {
    for (let r = 0; r < boardSize; r++) {
      for (let c = 0; c < boardSize; c++) {
        addCandidate({ row: r, col: c });
      }
    }
  }

  const scored: { coord: HexCoord; mouseWorstScore: number; afterAnalysis: EscapeStats }[] = [];

  for (const candidate of candidateMap.values()) {
    grid[candidate.row][candidate.col] = CellState.WALL;

    const mouseMoves = getNeighbors(mousePos.row, mousePos.col, boardSize).filter(
      (n) => grid[n.row][n.col] === CellState.EMPTY
    );

    let bestMouseReplyScore = -100_000;
    if (mouseMoves.length > 0) {
      for (const mMove of mouseMoves) {
        grid[mousePos.row][mousePos.col] = CellState.EMPTY;
        grid[mMove.row][mMove.col] = CellState.MOUSE;

        const score = evaluateMouseAdvantage(grid, mMove, boardSize);
        if (score > bestMouseReplyScore) {
          bestMouseReplyScore = score;
        }

        grid[mMove.row][mMove.col] = CellState.EMPTY;
        grid[mousePos.row][mousePos.col] = CellState.MOUSE;
      }
    }

    const afterAnalysis = analyzeEscape(grid, mousePos, boardSize);
    scored.push({
      coord: candidate,
      mouseWorstScore: bestMouseReplyScore,
      afterAnalysis,
    });

    grid[candidate.row][candidate.col] = CellState.EMPTY;
  }

  if (scored.length === 0) return null;

  // Lower mouseWorstScore = better wall for the Trapper
  scored.sort((a, b) => a.mouseWorstScore - b.mouseWorstScore);

  const best = scored[0];
  const second = scored.length > 1 ? scored[1] : undefined;

  let reason = 'Narrows escape angles and reduces border exits.';
  if (best.mouseWorstScore <= -100_000) {
    reason = 'Checkmate! Completely traps the mouse immediately.';
  } else if (!best.afterAnalysis.canEscape && baseAnalysis.canEscape) {
    reason = `Seals the perimeter! Mouse is enclosed in a ${best.afterAnalysis.reachableArea}-tile pocket.`;
  } else if (best.afterAnalysis.shortestDistance > baseAnalysis.shortestDistance) {
    reason = `Forces a detour (+${best.afterAnalysis.shortestDistance - baseAnalysis.shortestDistance} steps to edge).`;
  } else if (best.afterAnalysis.boundaryExits < baseAnalysis.boundaryExits) {
    reason = `Cuts off ${baseAnalysis.boundaryExits - best.afterAnalysis.boundaryExits} border exit(s).`;
  }

  return {
    primary: best.coord,
    secondary: second?.coord,
    reason,
  };
}
