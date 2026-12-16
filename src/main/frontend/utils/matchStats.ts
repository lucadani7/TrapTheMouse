import Difficulty from 'Frontend/generated/com/lucadani/trapthemouse/model/Difficulty';

export interface DifficultyRecord {
  played: number;
  won: number;
  bestMoves: number | null;
}

export interface PlayerStats {
  byDifficulty: Record<Difficulty, DifficultyRecord>;
  currentStreak: number;
  bestStreak: number;
}

const STATS_STORAGE_KEY = 'trap_the_mouse_career_stats_v1';

const ALL_DIFFICULTIES: Difficulty[] = [
  Difficulty.AMATEUR,
  Difficulty.EASY,
  Difficulty.MEDIUM,
  Difficulty.HARD,
  Difficulty.LEGENDARY,
];

function createDefaultStats(): PlayerStats {
  const byDifficulty = {} as Record<Difficulty, DifficultyRecord>;
  for (const d of ALL_DIFFICULTIES) {
    byDifficulty[d] = { played: 0, won: 0, bestMoves: null };
  }
  return {
    byDifficulty,
    currentStreak: 0,
    bestStreak: 0,
  };
}

export function loadPlayerStats(): PlayerStats {
  if (typeof window === 'undefined') return createDefaultStats();
  try {
    const raw = localStorage.getItem(STATS_STORAGE_KEY);
    if (!raw) return createDefaultStats();
    const parsed = JSON.parse(raw) as Partial<PlayerStats>;
    const base = createDefaultStats();
    for (const d of ALL_DIFFICULTIES) {
      if (parsed.byDifficulty?.[d]) {
        base.byDifficulty[d] = {
          played: parsed.byDifficulty[d].played ?? 0,
          won: parsed.byDifficulty[d].won ?? 0,
          bestMoves: parsed.byDifficulty[d].bestMoves ?? null,
        };
      }
    }
    base.currentStreak = parsed.currentStreak ?? 0;
    base.bestStreak = parsed.bestStreak ?? 0;
    return base;
  } catch {
    return createDefaultStats();
  }
}

export function recordMatchOutcome(
  difficulty: Difficulty,
  won: boolean,
  movesCount: number
): { stats: PlayerStats; isNewBest: boolean } {
  const stats = loadPlayerStats();
  const entry = stats.byDifficulty[difficulty] ?? { played: 0, won: 0, bestMoves: null };

  entry.played += 1;
  let isNewBest = false;

  if (won) {
    entry.won += 1;
    stats.currentStreak += 1;
    stats.bestStreak = Math.max(stats.bestStreak, stats.currentStreak);
    if (entry.bestMoves === null || movesCount < entry.bestMoves) {
      entry.bestMoves = movesCount;
      isNewBest = true;
    }
  } else {
    stats.currentStreak = 0;
  }

  stats.byDifficulty[difficulty] = entry;

  if (typeof window !== 'undefined') {
    localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(stats));
  }
  return { stats, isNewBest };
}

export function resetPlayerStats(): PlayerStats {
  const fresh = createDefaultStats();
  if (typeof window !== 'undefined') {
    localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(fresh));
  }
  return fresh;
}
