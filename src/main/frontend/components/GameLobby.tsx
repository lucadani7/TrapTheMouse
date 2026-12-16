import React, { useEffect, useMemo, useState } from 'react';
import { useUser } from '@clerk/react';
import {
  Bot,
  Users,
  Shield,
  MousePointerClick,
  ArrowRight,
  Sparkles,
  Flame,
  Brain,
  Zap,
  Crown,
  Trophy,
  BarChart3,
  Trash2,
  Swords,
  Loader2,
  X,
  CalendarClock,
  CheckCircle2,
  Dices,
} from 'lucide-react';
import { GameEndpoint, PlayerStatsEndpoint } from 'Frontend/generated/endpoints';
import type LeaderboardEntryDto from 'Frontend/generated/com/lucadani/trapthemouse/dto/LeaderboardEntryDto';
import type DailyLeaderboardEntryDto from 'Frontend/generated/com/lucadani/trapthemouse/dto/DailyLeaderboardEntryDto';
import type DailyPuzzleStatusDto from 'Frontend/generated/com/lucadani/trapthemouse/dto/DailyPuzzleStatusDto';
import type UserStatsDto from 'Frontend/generated/com/lucadani/trapthemouse/dto/UserStatsDto';
import Difficulty from 'Frontend/generated/com/lucadani/trapthemouse/model/Difficulty';
import PlayerRole from 'Frontend/generated/com/lucadani/trapthemouse/domain/PlayerRole';
import { LobbyBackdrop3D } from './LobbyBackdrop3D';
import { AccountAndLeaderboardPanel } from './AccountAndLeaderboardPanel';
import { loadPlayerStats, resetPlayerStats, type PlayerStats } from '../utils/matchStats';
import { getOrCreatePlayerId } from '../utils/playerIdentity';

const HAS_CLERK_KEY = Boolean(import.meta.env.VITE_CLERK_PUBLISHABLE_KEY);

interface GameLobbyProps {
  loading: boolean;
  isSearchingMatch: boolean;
  error: string | null;
  onStartDailyPuzzle: () => void;
  onStartSinglePlayer: (difficulty: Difficulty) => void;
  onStartQuickMatch: (difficulty: Difficulty) => void;
  onCancelQuickMatch: () => void;
  onCreateMultiplayer: (difficulty: Difficulty, role: PlayerRole) => void;
  onJoinMultiplayer: (gameId: string) => void;
}

interface DifficultyMeta {
  value: Difficulty;
  label: string;
  tagline: string;
  icon: React.ReactNode;
}

const DIFFICULTY_OPTIONS: DifficultyMeta[] = [
  {
    value: Difficulty.AMATEUR,
    label: 'Amateur',
    tagline: 'Open board • +10 PvP pts',
    icon: <Sparkles className="h-4 w-4" />,
  },
  {
    value: Difficulty.EASY,
    label: 'Easy',
    tagline: 'Extra walls • +15 PvP pts',
    icon: <Zap className="h-4 w-4" />,
  },
  {
    value: Difficulty.MEDIUM,
    label: 'Medium',
    tagline: 'Balanced • +25 PvP pts',
    icon: <Brain className="h-4 w-4" />,
  },
  {
    value: Difficulty.HARD,
    label: 'Hard',
    tagline: 'Few walls • +40 PvP pts',
    icon: <Flame className="h-4 w-4" />,
  },
  {
    value: Difficulty.LEGENDARY,
    label: 'Legendary',
    tagline: 'Minimal cover • +65 PvP pts',
    icon: <Crown className="h-4 w-4" />,
  },
];

function formatCountdown(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m ${String(sec).padStart(2, '0')}s`;
}

const LobbyInner: React.FC<
  GameLobbyProps & {
    isSignedIn: boolean;
    clerkDisplayName?: string;
    clerkAvatarUrl?: string;
  }
> = ({
  loading,
  isSearchingMatch,
  error,
  onStartDailyPuzzle,
  onStartSinglePlayer,
  onStartQuickMatch,
  onCancelQuickMatch,
  onCreateMultiplayer,
  onJoinMultiplayer,
  isSignedIn,
  clerkDisplayName,
  clerkAvatarUrl,
}) => {
  const playerId = useMemo(() => getOrCreatePlayerId(), []);
  const [difficulty, setDifficulty] = useState<Difficulty>(Difficulty.MEDIUM);
  const [selectedRole, setSelectedRole] = useState<PlayerRole>(PlayerRole.TRAPPER);
  const [joinGameId, setJoinGameId] = useState('');
  const [guestStats, setGuestStats] = useState<PlayerStats>(() => loadPlayerStats());
  const [cloudStats, setCloudStats] = useState<UserStatsDto | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntryDto[]>([]);
  const [dailyStatus, setDailyStatus] = useState<DailyPuzzleStatusDto | null>(null);
  const [dailyLeaderboard, setDailyLeaderboard] = useState<DailyLeaderboardEntryDto[]>([]);
  const [dailySecondsLeft, setDailySecondsLeft] = useState<number>(0);

  useEffect(() => {
    let active = true;
    PlayerStatsEndpoint.getGlobalLeaderboard()
      .then((list) => {
        if (active) setLeaderboard(list);
      })
      .catch(() => {});

    PlayerStatsEndpoint.getDailyPuzzleLeaderboard()
      .then((list) => {
        if (active) setDailyLeaderboard(list);
      })
      .catch(() => {});

    GameEndpoint.getDailyPuzzleStatus(playerId)
      .then((st) => {
        if (active) {
          setDailyStatus(st);
          setDailySecondsLeft(Number(st.secondsUntilTransition ?? 0));
        }
      })
      .catch(() => {});

    if (isSignedIn) {
      setGuestStats(resetPlayerStats());
      PlayerStatsEndpoint.getMyAccountStats(clerkDisplayName, clerkAvatarUrl)
        .then((profile) => {
          if (active) setCloudStats(profile ?? null);
        })
        .catch(() => {});
    } else {
      setCloudStats(null);
      setGuestStats(loadPlayerStats());
    }

    return () => {
      active = false;
    };
  }, [isSignedIn, clerkDisplayName, clerkAvatarUrl, playerId]);

  useEffect(() => {
    if (!dailyStatus) return;
    const timer = window.setInterval(() => {
      setDailySecondsLeft((prev) => {
        if (prev <= 1) {
          GameEndpoint.getDailyPuzzleStatus(playerId)
            .then((st) => {
              setDailyStatus(st);
              setDailySecondsLeft(Number(st.secondsUntilTransition ?? 0));
            })
            .catch(() => {});
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [dailyStatus, playerId]);

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (joinGameId.trim()) {
      onJoinMultiplayer(joinGameId.trim());
    }
  };

  const handleResetGuestStats = () => {
    setGuestStats(resetPlayerStats());
  };

  const effectiveByDiff = DIFFICULTY_OPTIONS.reduce((acc, opt) => {
    if (isSignedIn && cloudStats) {
      const found = cloudStats.byDifficulty?.find((d) => d?.difficulty === opt.value);
      acc[opt.value] = {
        played: found?.played ?? 0,
        won: found?.won ?? 0,
        bestMoves: found?.bestMoves ?? null,
      };
    } else {
      acc[opt.value] = guestStats.byDifficulty[opt.value];
    }
    return acc;
  }, {} as Record<Difficulty, { played: number; won: number; bestMoves: number | null }>);

  const totalPlayed = isSignedIn
    ? cloudStats?.totalPlayed ?? 0
    : Object.values(guestStats.byDifficulty).reduce((acc, r) => acc + r.played, 0);
  const totalWon = isSignedIn
    ? cloudStats?.totalWins ?? 0
    : Object.values(guestStats.byDifficulty).reduce((acc, r) => acc + r.won, 0);
  const currentStreak = isSignedIn ? cloudStats?.currentStreak ?? 0 : guestStats.currentStreak;
  const bestStreak = isSignedIn ? cloudStats?.bestStreak ?? 0 : guestStats.bestStreak;

  return (
    <>
      <LobbyBackdrop3D />

      <div className="relative z-10 mx-auto w-full max-w-5xl space-y-2">
        <div className="text-center space-y-0.5">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/50 bg-slate-900/95 px-3.5 py-1 text-[11px] font-bold tracking-wide text-emerald-300 shadow-md">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            3D HEXAGONAL STRATEGY ENGINE
          </div>
          <h1
            style={{ textShadow: '0 4px 24px rgba(16, 185, 129, 0.25)' }}
            className="text-3xl font-black tracking-tight text-white sm:text-4xl leading-tight"
          >
            Trap the Mouse
          </h1>
          <p className="mx-auto max-w-xl text-xs text-slate-200">
            Outsmart the escape path on a constraint-generated 3D hex arena. Place amber pillars to seal every exit before the mouse reaches the border.
          </p>
        </div>

        {HAS_CLERK_KEY && (
          <AccountAndLeaderboardPanel
            guestTotalPlayed={Object.values(guestStats.byDifficulty).reduce((a, r) => a + r.played, 0)}
            guestTotalWon={Object.values(guestStats.byDifficulty).reduce((a, r) => a + r.won, 0)}
            cloudStats={cloudStats}
            leaderboard={leaderboard}
            onConfirmDiscardGuest={handleResetGuestStats}
          />
        )}

        {error && (
          <div className="rounded-2xl border border-rose-500/60 bg-rose-950/95 px-4 py-2.5 text-center text-xs font-semibold text-rose-100 shadow-lg">
            {error}
          </div>
        )}

        {/* GLOBAL DAILY PUZZLE BANNER */}
        {dailyStatus && (
          <div className="rounded-2xl border border-indigo-400/50 bg-slate-900/92 px-4 py-2.5 shadow-2xl">
            <div className="flex flex-col justify-between gap-2.5 md:flex-row md:items-center">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-full border border-indigo-400/60 bg-indigo-600/35 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-indigo-100">
                    <CalendarClock className="h-3.5 w-3.5 text-indigo-300" />
                    Global Daily Puzzle • {dailyStatus.dayLabel} ({dailyStatus.utcDate} UTC)
                  </span>

                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wider ${
                      dailyStatus.isWeekendChallenge
                        ? 'border-amber-400/70 bg-amber-500/30 text-amber-100'
                        : 'border-sky-400/60 bg-sky-500/25 text-sky-100'
                    }`}
                  >
                    {dailyStatus.isWeekendChallenge
                      ? `TODAY: HARD (WEEKEND 2× • +${dailyStatus.baseAiReward} AI PTS)`
                      : `TODAY: MEDIUM (WEEKDAY • +${dailyStatus.baseAiReward} AI PTS)`}
                  </span>

                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                      dailyStatus.waveOpen
                        ? 'animate-pulse bg-emerald-500/35 text-emerald-100 border border-emerald-400/70'
                        : 'bg-slate-800 text-slate-100 border border-slate-600'
                    }`}
                  >
                    {dailyStatus.activeOrNextWaveLabel} • {formatCountdown(dailySecondsLeft)}
                  </span>
                </div>

                <p className="text-xs text-slate-100">
                  Same deterministic board worldwide • <strong className="text-white">3 UTC Waves</strong> (03:00 • 12:00 • 21:00 UTC, 1h each) •{' '}
                  <strong className="text-amber-300">No Hints • 1 Attempt/Day • Zero PvP Loss</strong>.
                  {dailyStatus.eligibleForDmzPardon && (
                    <span className="ml-1 font-bold text-rose-300">
                      [1953 DMZ Pardon: +100 PvP pts every 3-day streak, capped at 0 pts!]
                    </span>
                  )}
                </p>

                <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-200">
                  <span>
                    Daily Streak: <strong className="text-indigo-300">{dailyStatus.currentDailyStreak}d</strong> (Best:{' '}
                    <strong className="text-amber-300">{dailyStatus.bestDailyStreak}d</strong>)
                  </span>
                  {dailyStatus.solvedToday && dailyStatus.todayMoves != null && (
                    <span className="inline-flex items-center gap-1 font-bold text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Solved today in {dailyStatus.todayMoves} moves!
                    </span>
                  )}
                </div>
              </div>

              <div className="shrink-0">
                <button
                  type="button"
                  disabled={loading || isSearchingMatch || !dailyStatus.waveOpen || dailyStatus.alreadyAttemptedToday}
                  onClick={onStartDailyPuzzle}
                  className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold transition ${
                    dailyStatus.waveOpen && !dailyStatus.alreadyAttemptedToday
                      ? 'bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 text-slate-950 shadow-lg shadow-indigo-500/30 hover:brightness-110 cursor-pointer'
                      : 'border border-indigo-400/40 bg-indigo-950/90 text-indigo-100 cursor-not-allowed'
                  }`}
                >
                  {dailyStatus.solvedToday
                    ? 'Completed Today ✓'
                    : dailyStatus.alreadyAttemptedToday
                    ? 'Attempt Used Today'
                    : !dailyStatus.waveOpen
                    ? 'Wave Closed (Wait for UTC Window)'
                    : 'Play Daily Puzzle Now'}
                </button>
              </div>
            </div>

            {dailyLeaderboard.length > 0 && (
              <div className="mt-2 border-t border-slate-700/80 pt-2">
                <div className="mb-1 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-indigo-200">
                  <span>Today&apos;s Daily Puzzle Top Solvers ({dailyStatus.utcDate} UTC)</span>
                  <span className="text-slate-300">Ranked by Fewest Moves</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {dailyLeaderboard.slice(0, 5).map((entry) => (
                    <div
                      key={entry.userId}
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs"
                    >
                      <span className="font-black text-indigo-300">#{entry.rank}</span>
                      <span className="font-bold text-white">{entry.displayName}</span>
                      <span className="rounded bg-emerald-500/25 px-1.5 py-0.5 text-[10px] font-extrabold text-emerald-200">
                        {entry.movesCount} moves
                      </span>
                      {entry.dailyStreak > 1 && (
                        <span className="text-[10px] font-bold text-amber-300">🔥{entry.dailyStreak}d</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        <div className="rounded-2xl border border-slate-700/90 bg-slate-900/92 px-4 py-2.5 shadow-2xl space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-widest text-slate-200">
              1. Select Arena &amp; AI Tier
            </span>
            <span className="text-xs font-bold text-emerald-300">
              {DIFFICULTY_OPTIONS.find((d) => d.value === difficulty)?.tagline}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {DIFFICULTY_OPTIONS.map((item) => {
              const active = difficulty === item.value;
              const rec = effectiveByDiff[item.value];
              return (
                <button
                  key={item.value}
                  type="button"
                  disabled={isSearchingMatch}
                  onClick={() => setDifficulty(item.value)}
                  className={`group relative flex flex-col items-start gap-1 rounded-xl border p-2 text-left transition-all duration-200 cursor-pointer disabled:opacity-60 ${
                    active
                      ? 'border-emerald-400 bg-emerald-950/90 shadow-lg shadow-emerald-500/20 -translate-y-0.5'
                      : 'border-slate-700/80 bg-slate-950/90 hover:border-slate-500 hover:bg-slate-900'
                  }`}
                >
                  <div className="flex w-full items-center justify-between">
                    <div
                      className={`inline-flex items-center justify-center rounded-lg p-1 ${
                        active
                          ? 'bg-emerald-400 text-slate-950'
                          : 'bg-slate-800 text-slate-200 group-hover:text-white'
                      }`}
                    >
                      {item.icon}
                    </div>
                    {rec.won > 0 && (
                      <span className="inline-flex items-center gap-0.5 rounded-md bg-amber-500/30 px-1.5 py-0.5 text-[10px] font-bold text-amber-200">
                        <Trophy className="h-2.5 w-2.5" />
                        {rec.won}
                      </span>
                    )}
                  </div>
                  <span className="text-sm font-extrabold text-white">{item.label}</span>
                  <span className="text-[11px] leading-tight text-slate-300">
                    {item.tagline.split('•')[0].trim()}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <div className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-700/90 bg-slate-900/92 p-3.5 shadow-2xl transition-all hover:border-emerald-400/70">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-400/50 bg-emerald-500/20 text-emerald-300">
                  <Bot className="h-5 w-5" />
                </div>
                <span className="rounded-full border border-emerald-400/50 bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-200">
                  Training Mode • No Forfeit Penalty
                </span>
              </div>
              <div className="space-y-1">
                <h2 className="text-xl font-black text-white">Player vs AI</h2>
                <p className="text-xs leading-relaxed text-slate-200">
                  Practice your trapping tactics in solo training duels. AI Training points are tracked separately and never affect your Multiplayer PvP rank.
                </p>
              </div>
            </div>

            <div className="pt-2.5">
              <button
                type="button"
                disabled={loading || isSearchingMatch}
                onClick={() => onStartSinglePlayer(difficulty)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-300 px-4 py-2 text-sm font-black text-slate-950 shadow-lg shadow-emerald-500/25 transition-all hover:brightness-110 active:scale-[0.99] disabled:opacity-50 cursor-pointer"
              >
                {loading ? 'Generating 3D Arena...' : 'Start Player vs AI'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-700/90 bg-slate-900/92 p-3.5 shadow-2xl transition-all hover:border-amber-400/70">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-amber-400/50 bg-amber-500/20 text-amber-300">
                  <Users className="h-5 w-5" />
                </div>
                <span className="rounded-full border border-amber-400/50 bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-bold text-amber-200">
                  First to 2 Wins • 30s Blitz • 1953 Anti-Quit
                </span>
              </div>

              <div className="space-y-1">
                <h2 className="text-xl font-black text-white">Multiplayer Arena</h2>
                <p className="text-xs leading-relaxed text-slate-200">
                  <strong className="text-white">First to 2 Wins (Max 3 Rounds):</strong> R1 &amp; R2 swap Trapper ↔ Mouse automatically so both try each role. At <strong className="text-amber-300">1–1</strong>, a <span className="inline-flex items-center gap-0.5 font-bold text-amber-200"><Dices className="h-3 w-3" /> 2d6 Dice Duel</span> (auto re-roll on ties) awards <strong className="text-white">Trapper</strong> for Round 3!
                </p>
              </div>

              {!isSearchingMatch ? (
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => onStartQuickMatch(difficulty)}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 via-orange-400 to-rose-400 px-4 py-2 text-sm font-black text-slate-950 shadow-lg shadow-amber-500/25 transition-all hover:brightness-110 active:scale-[0.99] disabled:opacity-50 cursor-pointer"
                >
                  <Swords className="h-4 w-4" />
                  Find Online Opponent (Quick Match)
                </button>
              ) : (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-400/70 bg-amber-500/25 px-3.5 py-2 text-xs text-amber-100">
                  <div className="flex items-center gap-2 font-bold">
                    <Loader2 className="h-4 w-4 animate-spin text-amber-300" />
                    <span>Searching for opponent...</span>
                  </div>
                  <button
                    type="button"
                    onClick={onCancelQuickMatch}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-400/60 bg-rose-500/30 px-2.5 py-1 text-[11px] font-bold text-rose-100 hover:bg-rose-500/40 cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                    Cancel
                  </button>
                </div>
              )}

              <div className="border-t border-slate-700/80 pt-2 space-y-1.5">
                <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-300">
                  Or Host Private Room As (Round 1 Role)
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={isSearchingMatch}
                    onClick={() => setSelectedRole(PlayerRole.TRAPPER)}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-extrabold transition cursor-pointer ${
                      selectedRole === PlayerRole.TRAPPER
                        ? 'border-amber-400 bg-amber-500/30 text-amber-100'
                        : 'border-slate-700 bg-slate-950 text-slate-300 hover:text-white'
                    }`}
                  >
                    <Shield className="h-3.5 w-3.5" />
                    Trapper
                  </button>
                  <button
                    type="button"
                    disabled={isSearchingMatch}
                    onClick={() => setSelectedRole(PlayerRole.MOUSE)}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-extrabold transition cursor-pointer ${
                      selectedRole === PlayerRole.MOUSE
                        ? 'border-rose-400 bg-rose-500/30 text-rose-100'
                        : 'border-slate-700 bg-slate-950 text-slate-300 hover:text-white'
                    }`}
                  >
                    <MousePointerClick className="h-3.5 w-3.5" />
                    Mouse
                  </button>
                </div>

                <button
                  type="button"
                  disabled={loading || isSearchingMatch}
                  onClick={() => onCreateMultiplayer(difficulty, selectedRole)}
                  className="w-full rounded-xl border border-amber-400/60 bg-amber-500/25 px-4 py-1.5 text-xs font-extrabold text-amber-100 transition hover:bg-amber-500/35 disabled:opacity-50 cursor-pointer"
                >
                  Create Private Room
                </button>
              </div>
            </div>

            <form onSubmit={handleJoinSubmit} className="mt-2 border-t border-slate-700/80 pt-2">
              <div className="flex gap-2">
                <input
                  type="text"
                  disabled={isSearchingMatch}
                  value={joinGameId}
                  onChange={(e) => setJoinGameId(e.target.value)}
                  placeholder="Paste private Room ID..."
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white placeholder-slate-400 focus:border-amber-400 focus:outline-none disabled:opacity-50"
                />
                <button
                  type="submit"
                  disabled={loading || isSearchingMatch || !joinGameId.trim()}
                  className="rounded-xl border border-slate-600 bg-slate-800 px-3.5 py-1.5 text-xs font-extrabold text-white transition hover:bg-slate-700 disabled:opacity-45 cursor-pointer"
                >
                  Join
                </button>
              </div>
            </form>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-700/90 bg-slate-900/92 px-4 py-2.5 shadow-xl space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-emerald-400" />
              <span className="text-xs font-extrabold uppercase tracking-widest text-slate-100">
                {isSignedIn ? 'Account Career Records' : 'Guest Local Records'}
              </span>
            </div>

            <div className="flex items-center gap-4 text-xs text-slate-200">
              <span>
                Wins: <strong className="text-white">{totalWon}</strong> / {totalPlayed}
              </span>
              <span>
                Streak: <strong className="text-emerald-300">{currentStreak}</strong> (Best:{' '}
                <strong className="text-amber-300">{bestStreak}</strong>)
              </span>
              {!isSignedIn && totalPlayed > 0 && (
                <button
                  type="button"
                  onClick={handleResetGuestStats}
                  title="Reset Local Guest Stats"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] text-slate-200 hover:text-rose-300 cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" />
                  Reset
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {DIFFICULTY_OPTIONS.map((item) => {
              const rec = effectiveByDiff[item.value];
              const winRate = rec.played > 0 ? Math.round((rec.won / rec.played) * 100) : 0;
              return (
                <div
                  key={item.value}
                  className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-1.5 space-y-0.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">{item.label}</span>
                    <span className="text-[11px] font-bold text-emerald-300">{winRate}%</span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-300">
                    <span>
                      {rec.won}W - {rec.played - rec.won}L
                    </span>
                    <span>
                      Best: <strong className="text-amber-300">{rec.bestMoves ?? '—'}</strong>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
};

const ClerkAwareLobby: React.FC<GameLobbyProps> = (props) => {
  const { isSignedIn, user } = useUser();
  return (
    <LobbyInner
      {...props}
      isSignedIn={Boolean(isSignedIn)}
      clerkDisplayName={user?.fullName || user?.username || user?.primaryEmailAddress?.emailAddress || undefined}
      clerkAvatarUrl={user?.imageUrl || undefined}
    />
  );
};

export const GameLobby: React.FC<GameLobbyProps> = (props) => {
  if (!HAS_CLERK_KEY) {
    return <LobbyInner {...props} isSignedIn={false} />;
  }
  return <ClerkAwareLobby {...props} />;
};
