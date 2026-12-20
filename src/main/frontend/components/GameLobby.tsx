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
} from 'lucide-react';
import { GameEndpoint, PlayerStatsEndpoint } from 'Frontend/generated/endpoints';
import type LeaderboardEntryDto from 'Frontend/generated/com/lucadani/trapthemouse/dto/LeaderboardEntryDto';
import type DailyLeaderboardEntryDto from 'Frontend/generated/com/lucadani/trapthemouse/dto/DailyLeaderboardEntryDto';
import type DailyPuzzleStatusDto from 'Frontend/generated/com/lucadani/trapthemouse/dto/DailyPuzzleStatusDto';
import type UserStatsDto from 'Frontend/generated/com/lucadani/trapthemouse/dto/UserStatsDto';
import Difficulty from 'Frontend/generated/com/lucadani/trapthemouse/model/Difficulty';
import PlayerRole from 'Frontend/generated/com/lucadani/trapthemouse/domain/PlayerRole';
import { LobbyBackdrop3D } from './LobbyBackdrop3D';
import { AuthStatusPill } from './AuthStatusPill';
import { AccountAndLeaderboardPanel } from './AccountAndLeaderboardPanel';
import { LobbyRules } from './LobbyRules';
import { lobbyCard } from './lobbyStyles';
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
    tagline: 'Open board',
    icon: <Sparkles className="h-4 w-4" />,
  },
  {
    value: Difficulty.EASY,
    label: 'Easy',
    tagline: 'Extra walls',
    icon: <Zap className="h-4 w-4" />,
  },
  {
    value: Difficulty.MEDIUM,
    label: 'Medium',
    tagline: 'Balanced',
    icon: <Brain className="h-4 w-4" />,
  },
  {
    value: Difficulty.HARD,
    label: 'Hard',
    tagline: 'Few walls',
    icon: <Flame className="h-4 w-4" />,
  },
  {
    value: Difficulty.LEGENDARY,
    label: 'Legendary',
    tagline: 'Minimal cover',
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
  const [dailyUnavailable, setDailyUnavailable] = useState(false);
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

    setDailyUnavailable(false);
    GameEndpoint.getDailyPuzzleStatus(playerId)
      .then((st) => {
        if (active) {
          setDailyStatus(st);
          setDailySecondsLeft(Number(st.secondsUntilTransition ?? 0));
        }
      })
      .catch(() => {
        if (active) setDailyUnavailable(true);
      });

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
  const [page, setPage] = useState<'Home' | 'Rules'>('Home');
  const arena = DIFFICULTY_OPTIONS.find((option) => option.value === difficulty)?.label;

  return (
    <>
      <LobbyBackdrop3D />

      <div className="relative z-10 mx-auto w-full max-w-4xl space-y-6 py-6">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-bold text-white sm:text-4xl">Trap the Mouse</h1>
            {HAS_CLERK_KEY ? (
              <AuthStatusPill />
            ) : (
              <span
                role="status"
                title="VITE_CLERK_PUBLISHABLE_KEY is not set, so sign-in is disabled"
                className="rounded-full border border-slate-600 bg-slate-800/80 px-3 py-1 text-xs font-bold text-slate-300"
              >
                Guest only (sign-in not configured)
              </span>
            )}
          </div>
          <nav aria-label="Lobby" className="flex rounded-full border border-slate-700 bg-slate-900 p-1">
            {(['Home', 'Rules'] as const).map((name) => (
              <button
                key={name}
                type="button"
                aria-pressed={page === name}
                onClick={() => setPage(name)}
                className={`cursor-pointer rounded-full px-6 py-2 font-semibold transition ${page === name
                  ? 'bg-emerald-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'}`}
              >
                {name}
              </button>
            ))}
          </nav>
        </header>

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

        {page === 'Rules' && <LobbyRules status={dailyStatus} league={isSignedIn ? cloudStats?.league : undefined} />}
        <div hidden={page !== 'Home'} className="space-y-6">
          <section className={`${lobbyCard} border-indigo-400/50`}>
            <div className="space-y-1">
              <h2 className="flex items-center gap-3 text-2xl font-semibold text-white">
                <CalendarClock className="shrink-0 text-indigo-300" /> Global Daily Challenge
              </h2>
              <p className="text-sm text-slate-300">Daily timed waves • No tactics hints • 1 attempt/day</p>
            </div>
            {dailyStatus ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-3 text-sm font-bold">
                    <span className="rounded-full bg-indigo-500/25 px-3 py-1 text-indigo-100">
                      Today: {dailyStatus.isWeekendChallenge ? 'Hard' : 'Medium'}
                    </span>
                    <span className={dailyStatus.waveOpen ? 'text-emerald-300' : 'text-slate-200'} title={dailyStatus.activeOrNextWaveLabel}>
                      {dailyStatus.waveOpen ? 'Wave closes in' : 'Next wave in'}{' '}
                      <span className="tabular-nums">{formatCountdown(dailySecondsLeft)}</span>
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={loading || isSearchingMatch || !isSignedIn || !dailyStatus.waveOpen || dailyStatus.alreadyAttemptedToday}
                    onClick={onStartDailyPuzzle}
                    className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold transition ${
                      isSignedIn && dailyStatus.waveOpen && !dailyStatus.alreadyAttemptedToday
                        ? 'bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 text-slate-950 shadow-lg shadow-indigo-500/30 hover:brightness-110 cursor-pointer'
                        : 'border border-indigo-400/40 bg-indigo-950/90 text-indigo-100 cursor-not-allowed'
                    }`}
                  >
                    {!isSignedIn
                      ? 'Sign in to play'
                      : dailyStatus.solvedToday
                      ? 'Completed Today ✓'
                      : dailyStatus.alreadyAttemptedToday
                      ? 'Attempt Used Today'
                      : !dailyStatus.waveOpen
                      ? 'Wave Closed'
                      : 'Play Daily Challenge'}
                  </button>
                </div>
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
                {dailyLeaderboard.length > 0 && (
                  <div className="mt-2 border-t border-slate-700/80 pt-2">
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-wider text-indigo-200">
                      <span>Today&apos;s Top Solvers ({dailyStatus.utcDate} UTC)</span>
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
              </>
            ) : (
              <p className="text-sm text-slate-400">{dailyUnavailable ? 'Wave status unavailable.' : 'Waiting for wave status…'}</p>
            )}
          </section>

          <section className={`${lobbyCard} border-emerald-400/40`}>
            <div className="space-y-1">
              <h2 className="flex items-center gap-3 text-2xl font-semibold text-white">
                <Bot className="text-emerald-300" /> Player vs AI
              </h2>
              <p className="text-sm text-slate-300">Solo practice • Choose any difficulty • No rank penalty</p>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {DIFFICULTY_OPTIONS.map((item) => {
                const active = difficulty === item.value;
                const rec = effectiveByDiff[item.value];
                return (
                  <button
                    key={item.value}
                    aria-pressed={active}
                    type="button"
                    disabled={isSearchingMatch}
                    onClick={() => setDifficulty(item.value)}
                    className={`group relative flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition-all duration-200 cursor-pointer disabled:opacity-60 ${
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
                      {item.tagline}
                    </span>
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              disabled={loading || isSearchingMatch}
              onClick={() => onStartSinglePlayer(difficulty)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-300 px-4 py-2 text-sm font-black text-slate-950 shadow-lg shadow-emerald-500/25 transition-all hover:brightness-110 active:scale-[0.99] disabled:opacity-50 cursor-pointer"
            >
              {loading ? 'Generating 3D Arena...' : 'Start Player vs AI'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </section>

          <section className={`${lobbyCard} border-amber-400/40`}>
            <div className="space-y-1">
              <h2 className="flex items-center gap-3 text-2xl font-semibold text-white">
                <Users className="shrink-0 text-amber-300" /> Multiplayer Arena
              </h2>
              <p className="text-sm text-slate-300">Fast online duels or private rooms</p>
            </div>
            <div className="grid gap-6 md:grid-cols-2">
              <div className="space-y-3">
                <h3 className="text-lg text-white">Quick Match</h3>
                <span className="inline-block rounded-full bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-200">
                  Your league: {isSignedIn ? cloudStats?.league ?? 'Unavailable' : 'Unranked'} • Matched by difficulty only
                </span>
                <p className="text-sm text-slate-300">Arena difficulty: {arena}</p>
                {!isSearchingMatch ? (
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => onStartQuickMatch(difficulty)}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 via-orange-400 to-rose-400 px-4 py-2 text-sm font-black text-slate-950 shadow-lg shadow-amber-500/25 transition-all hover:brightness-110 active:scale-[0.99] disabled:opacity-50 cursor-pointer"
                  >
                    <Swords className="h-4 w-4" />
                    Find Opponent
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
              </div>
              <div className="space-y-3">
                <h3 className="text-lg text-white">Private Room</h3>
                <p className="text-sm text-slate-300">Choose your Round 1 role</p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={isSearchingMatch}
                    aria-pressed={selectedRole === PlayerRole.TRAPPER}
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
                    aria-pressed={selectedRole === PlayerRole.MOUSE}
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
                <form onSubmit={handleJoinSubmit} className="mt-2 border-t border-slate-700/80 pt-2">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      disabled={isSearchingMatch}
                      value={joinGameId}
                      onChange={(e) => setJoinGameId(e.target.value)}
                      aria-label="Room ID"
                      placeholder="Paste private Room ID..."
                      className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white placeholder-slate-400 focus:border-amber-400 focus:outline-none disabled:opacity-50"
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
          </section>

          <footer className="space-y-4 rounded-2xl bg-slate-900/90 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-emerald-400" />
                <span className="text-xs font-extrabold uppercase tracking-widest text-slate-100">
                  {isSignedIn ? 'Account Career Records' : 'Guest Local Records'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-200">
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
          </footer>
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
