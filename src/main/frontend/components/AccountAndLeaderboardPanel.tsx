import forfeit1953Img from '../assets/forfeit-1953.png';
import React, { useState } from 'react';
import { SignInButton, UserButton, useUser } from '@clerk/react';
import {
  LogIn,
  ShieldAlert,
  Trophy,
  Swords,
  Crown,
  Sparkles,
  X,
  Award,
  Bot,
  HelpCircle,
  AlertTriangle,
} from 'lucide-react';
import type LeaderboardEntryDto from 'Frontend/generated/com/lucadani/trapthemouse/dto/LeaderboardEntryDto';
import type UserStatsDto from 'Frontend/generated/com/lucadani/trapthemouse/dto/UserStatsDto';

interface AccountAndLeaderboardPanelProps {
  guestTotalPlayed: number;
  guestTotalWon: number;
  cloudStats: UserStatsDto | null;
  leaderboard: LeaderboardEntryDto[];
  onConfirmDiscardGuest: () => void;
}

function getLeagueBadgeStyle(league?: string): string {
  if (league && league.startsWith('1953 DMZ')) {
    return 'border-rose-500/80 bg-rose-600/30 text-rose-200 shadow-md shadow-rose-600/20 animate-pulse';
  }
  switch (league) {
    case 'Master Trapper':
      return 'border-rose-400/50 bg-rose-500/20 text-rose-200';
    case 'Gold':
      return 'border-amber-400/50 bg-amber-500/20 text-amber-200';
    case 'Silver':
      return 'border-slate-300/40 bg-slate-400/15 text-slate-200';
    default:
      return 'border-orange-500/35 bg-orange-500/15 text-orange-200';
  }
}

export const AccountAndLeaderboardPanel: React.FC<AccountAndLeaderboardPanelProps> = ({
  guestTotalPlayed,
  guestTotalWon,
  cloudStats,
  leaderboard,
  onConfirmDiscardGuest,
}) => {
  const { isSignedIn, user } = useUser();
  const [showGuestWarningModal, setShowGuestWarningModal] = useState(false);
  const [showDeclassified1953, setShowDeclassified1953] = useState(false);

  const pvpRating = cloudStats?.pvpRating ?? 0;
  const isExiledInDmz = Boolean(isSignedIn && cloudStats && pvpRating < 0);
  const debtRemaining = Math.abs(Math.min(0, pvpRating));
  const sentenceTotal = Math.max(1953, Math.ceil(debtRemaining / 1953) * 1953);
  const redemptionPercent = Math.min(
    100,
    Math.max(0, Math.round(((sentenceTotal - debtRemaining) / sentenceTotal) * 100))
  );

  return (
    <div className="space-y-3">
      <div
        className={`rounded-2xl border px-4 py-3 shadow-xl backdrop-blur-xl ${
          isExiledInDmz
            ? 'border-rose-500/50 bg-rose-950/35'
            : 'border-white/10 bg-slate-900/65'
        }`}
      >
        {!isSignedIn ? (
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="rounded-full border border-amber-400/30 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                  Guest Mode
                </span>
                <span className="text-sm font-bold text-white">
                  Sign in to save progress & join the Global Leaderboard
                </span>
              </div>
              <p className="flex items-center gap-1.5 text-xs text-slate-400">
                <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                <span>
                  Guest progress is stored locally in this browser only and will <strong className="text-slate-200">not</strong> carry over when you create or sign into an account.
                </span>
              </p>
            </div>

            <div className="shrink-0">
              {guestTotalPlayed > 0 ? (
                <button
                  type="button"
                  onClick={() => setShowGuestWarningModal(true)}
                  className="inline-flex items-center gap-2 rounded-2xl bg-white px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg transition hover:bg-slate-200 cursor-pointer"
                >
                  <LogIn className="h-4 w-4" />
                  Continue with Google / Facebook / Discord
                </button>
              ) : (
                <SignInButton mode="modal">
                  <button
                    type="button"
                    className="inline-flex items-center gap-2 rounded-2xl bg-white px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg transition hover:bg-slate-200 cursor-pointer"
                  >
                    <LogIn className="h-4 w-4" />
                    Continue with Google / Facebook / Discord
                  </button>
                </SignInButton>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <UserButton />
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-extrabold text-white">
                      {user?.fullName ||
                        user?.username ||
                        user?.primaryEmailAddress?.emailAddress ||
                        'Authenticated Trapper'}
                    </span>
                    {user?.primaryEmailAddress?.emailAddress && (
                      <span className="rounded-md border border-slate-700 bg-slate-950/90 px-2 py-0.5 font-mono text-[11px] text-slate-300">
                        {user.primaryEmailAddress.emailAddress}
                      </span>
                    )}
                    {user?.externalAccounts?.[0]?.provider && (
                      <span className="rounded-full border border-sky-400/40 bg-sky-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-sky-200">
                        {user.externalAccounts[0].provider}
                      </span>
                    )}
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${getLeagueBadgeStyle(
                        cloudStats?.league
                      )}`}
                    >
                      <Award className="h-2.5 w-2.5" />
                      {cloudStats?.league ?? 'Bronze'}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                      <Sparkles className="h-2.5 w-2.5" />
                      Cloud Synced
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <Swords className="h-3.5 w-3.5 text-amber-400" />
                      PvP Rating:{' '}
                      <strong className={isExiledInDmz ? 'text-rose-400' : 'text-amber-300'}>
                        {pvpRating} pts
                      </strong>
                      <span className="text-[11px] text-slate-500">
                        ({cloudStats?.pvpWins ?? 0}W / {cloudStats?.pvpPlayed ?? 0} PvP)
                      </span>
                    </span>
                    <span className="text-slate-600">•</span>
                    <span className="inline-flex items-center gap-1">
                      <Bot className="h-3.5 w-3.5 text-emerald-400" />
                      AI Training: <strong className="text-emerald-300">{cloudStats?.aiScore ?? 0} pts</strong>
                    </span>
                  </div>
                </div>
              </div>

              {isExiledInDmz && (
                <button
                  type="button"
                  onClick={() => setShowDeclassified1953((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/40 bg-rose-500/20 px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wider text-rose-200 hover:bg-rose-500/30 cursor-pointer"
                >
                  <HelpCircle className="h-3.5 w-3.5" />
                  {showDeclassified1953 ? 'Hide Case File' : 'Why -1953 pts?'}
                </button>
              )}
            </div>

            {isExiledInDmz && (
              <div className="grid gap-3 rounded-2xl border border-rose-500/50 bg-slate-950/85 p-3.5 sm:grid-cols-[150px_1fr] items-center">
                <div className="overflow-hidden rounded-xl border border-rose-500/50 shadow-lg shadow-rose-950/60">
                  <img
                    src={forfeit1953Img}
                    alt="1953 DMZ Tribunal Forfeit Warning"
                    className="max-h-48 w-full object-contain bg-slate-950"
                  />
                </div>

                <div className="space-y-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-md bg-rose-600 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-white">
                      <AlertTriangle className="h-3 w-3" />
                      1953 DMZ Exile Active
                    </span>
                    <span
                      title="Comrade! Desertion from the front line will not be tolerated in the slightest!"
                      className="font-bold text-rose-300"
                    >
                      동무! 전선 이탈은 추호도 용서치 않는다! (3:0 몰수패)
                    </span>
                  </div>

                  <p className="leading-relaxed text-slate-300">
                    You deserted an active Multiplayer Best-of-3 match and were banished to the{' '}
                    <strong className="text-rose-300">1953 DMZ</strong>. Honorable defeats in the DMZ will{' '}
                    <strong className="text-white">never</strong> drop you further below your current sentence. Practice in{' '}
                    <strong className="text-emerald-300">Player vs AI</strong>, then win Multiplayer matches to climb back to{' '}
                    <strong className="text-amber-300">0 pts</strong> and clear this poster!
                  </p>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-semibold">
                      <span className="text-rose-300">Sentence Remaining: {debtRemaining} pts</span>
                      <span className="text-slate-400">{redemptionPercent}% Redeemed toward 0 pts</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-900 border border-rose-500/30">
                      <div
                        className="h-full bg-gradient-to-r from-rose-600 via-amber-500 to-emerald-400 transition-all duration-300"
                        style={{ width: `${redemptionPercent}%` }}
                      />
                    </div>
                  </div>

                  {showDeclassified1953 && (
                    <div className="rounded-xl border border-amber-400/30 bg-amber-950/35 p-2.5 text-[11px] leading-relaxed text-amber-100/90 space-y-1">
                      <div className="font-extrabold uppercase tracking-wider text-amber-300">
                        Case File #1953-07-27 — The Panmunjom Armistice Protocol
                      </div>
                      <p>
                        <strong>Why -1953?</strong> On July 27, 1953, the Korean Armistice Agreement established the{' '}
                        <strong>Korean Demilitarized Zone (DMZ)</strong>. In <em>Trap the Mouse</em> Multiplayer, normal defeats stop at{' '}
                        <strong>0 pts</strong>, while deserting a live match revokes zero-floor protection and deducts{' '}
                        <strong>-1953 pts</strong>. Defeating higher-ranked players while exiled grants{' '}
                        <strong>1.25× to 3.0× Redemption Bonus points</strong>!
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {showGuestWarningModal && !isSignedIn && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-md space-y-3 rounded-3xl border border-amber-500/30 bg-slate-900 p-7 shadow-2xl">
            <button
              type="button"
              onClick={() => setShowGuestWarningModal(false)}
              className="absolute right-4 top-4 rounded-xl p-1.5 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-400/30 bg-amber-500/15 text-amber-300">
              <ShieldAlert className="h-6 w-6" />
            </div>

            <div className="space-y-2">
              <h3 className="text-xl font-extrabold text-white">Guest Progress Will Be Discarded</h3>
              <p className="text-sm leading-relaxed text-slate-300">
                You currently have{' '}
                <strong className="text-white">
                  {guestTotalWon} win{guestTotalWon === 1 ? '' : 's'}
                </strong>{' '}
                across{' '}
                <strong className="text-white">
                  {guestTotalPlayed} match{guestTotalPlayed === 1 ? '' : 'es'}
                </strong>{' '}
                played as a Guest.
              </p>
              <p className="text-xs leading-relaxed text-slate-400">
                To keep the Global Leaderboard fair, local Guest progress is wiped when you sign in and will not transfer to your new account.
              </p>
            </div>

            <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setShowGuestWarningModal(false)}
                className="rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-bold text-slate-200 hover:bg-white/10 cursor-pointer"
              >
                Stay as Guest
              </button>
              <SignInButton mode="modal">
                <button
                  type="button"
                  onClick={() => {
                    onConfirmDiscardGuest();
                    setShowGuestWarningModal(false);
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 px-4 py-2.5 text-xs font-extrabold text-slate-950 hover:brightness-110 cursor-pointer"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  Discard Guest & Sign In
                </button>
              </SignInButton>
            </div>
          </div>
        </div>
      )}

      {leaderboard.length > 0 && (
        <div className="rounded-2xl border border-white/10 bg-slate-900/55 px-4 py-3 shadow-xl backdrop-blur-xl space-y-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Crown className="h-4 w-4 text-amber-400" />
              <span className="text-xs font-bold uppercase tracking-widest text-slate-300">
                Global PvP Leaderboard
              </span>
            </div>
            <span className="text-[11px] text-slate-400">Multiplayer Ranked Only</span>
          </div>

          <div className="divide-y divide-white/5 overflow-hidden rounded-2xl border border-white/5 bg-slate-950/60">
            {leaderboard.map((entry) => (
              <div
                key={entry.userId}
                className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs"
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`inline-flex h-6 w-6 items-center justify-center rounded-lg font-extrabold ${
                      entry.rank === 1
                        ? 'bg-amber-400 text-slate-950'
                        : entry.rank === 2
                        ? 'bg-slate-300 text-slate-950'
                        : entry.rank === 3
                        ? 'bg-amber-700 text-white'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {entry.rank}
                  </span>
                  {entry.avatarUrl ? (
                    <img
                      src={entry.avatarUrl}
                      alt={entry.displayName}
                      className="h-6 w-6 rounded-full object-cover"
                    />
                  ) : (
                    <div className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500/20 text-[11px] font-bold text-emerald-300">
                      {(entry.displayName ?? 'P').charAt(0).toUpperCase()}
                    </div>
                  )}
                  <span className="font-bold text-white">{entry.displayName}</span>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${getLeagueBadgeStyle(
                      entry.league
                    )}`}
                  >
                    {entry.league}
                  </span>
                </div>

                <div className="flex items-center gap-4 text-[11px] text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <Trophy className="h-3 w-3 text-emerald-400" />
                    <strong className="text-white">{entry.pvpWins}</strong> / {entry.pvpPlayed} PvP
                  </span>
                  <span
                    className={`font-extrabold ${
                      (entry.pvpRating ?? 0) < 0 ? 'text-rose-400' : 'text-amber-300'
                    }`}
                  >
                    {entry.pvpRating} pts
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
