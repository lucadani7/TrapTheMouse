import forfeit1953Img from '../assets/forfeit-1953.png';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Copy,
  Check,
  ArrowLeft,
  RotateCcw,
  Trophy,
  Skull,
  Hourglass,
  Volume2,
  VolumeX,
  Film,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Sparkles,
  Lightbulb,
  Timer,
  Flag,
  AlertTriangle,
  ShieldAlert,
  Swords,
  Dices,
  CalendarClock,
} from 'lucide-react';
import { GameEndpoint } from 'Frontend/generated/endpoints';
import { ActionOnLostSubscription } from '@vaadin/hilla-frontend';
import type GameStateDto from 'Frontend/generated/com/lucadani/trapthemouse/dto/GameStateDto';
import type CellDto from 'Frontend/generated/com/lucadani/trapthemouse/dto/CellDto';
import Difficulty from 'Frontend/generated/com/lucadani/trapthemouse/model/Difficulty';
import GameMode from 'Frontend/generated/com/lucadani/trapthemouse/domain/GameMode';
import PlayerRole from 'Frontend/generated/com/lucadani/trapthemouse/domain/PlayerRole';
import GameStatus from 'Frontend/generated/com/lucadani/trapthemouse/model/GameStatus';
import { GameLobby } from '../components/GameLobby';
import { HexBoard3D } from '../components/HexBoard3D';
import { RoundIntroOverlay } from '../components/RoundIntroOverlay';
import { SafeErrorBoundary } from '../components/SafeErrorBoundary';
import { getOrCreatePlayerId } from '../utils/playerIdentity';
import { soundEngine } from '../utils/soundEffects';
import { recordMatchOutcome } from '../utils/matchStats';
import { computeTacticalHint, type HintSuggestion } from '../utils/tacticalHint';
import { toFriendlyErrorMessage } from '../utils/friendlyErrors';

const HINT_DIFFICULTIES = new Set<Difficulty>([
  Difficulty.MEDIUM,
  Difficulty.HARD,
  Difficulty.LEGENDARY,
]);

interface ActiveMatchSessionProps {
  initialState: GameStateDto;
  playerId: string;
  initialRole: PlayerRole;
  muted: boolean;
  loading: boolean;
  onToggleMute: () => void;
  onRestartSolo: (difficulty: Difficulty) => void;
  onExitToLobby: () => void;
}

const ActiveMatchSession: React.FC<ActiveMatchSessionProps> = ({
  initialState,
  playerId,
  initialRole,
  muted,
  loading,
  onToggleMute,
  onRestartSolo,
  onExitToLobby,
}) => {
  const [gameState, setGameState] = useState<GameStateDto>(initialState);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [isNewBestRecord, setIsNewBestRecord] = useState(false);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [showForfeitConfirm, setShowForfeitConfirm] = useState(false);
  const [forfeiting, setForfeiting] = useState(false);
  const [connectionLost, setConnectionLost] = useState(false);

  const [activeHint, setActiveHint] = useState<HintSuggestion | null>(null);
  const [hintsUsedCount, setHintsUsedCount] = useState(0);

  const [history, setHistory] = useState<GameStateDto[]>([initialState]);
  const [replayIndex, setReplayIndex] = useState<number | null>(null);
  const [isPlayingReplay, setIsPlayingReplay] = useState(false);

  const prevStatusRef = useRef<GameStatus | undefined>(initialState.status);
  const prevRoundRef = useRef<number>(initialState.roundNumber || 1);
  const prevMousePosRef = useRef<string | null>(
    initialState.mousePos ? `${initialState.mousePos.row},${initialState.mousePos.col}` : null
  );
  const recordedRef = useRef(false);

  const effectivePlayerRole: PlayerRole = useMemo(() => {
    if (gameState.mode === GameMode.MULTIPLAYER) {
      if (gameState.trapperPlayerId === playerId) return PlayerRole.TRAPPER;
      if (gameState.mousePlayerId === playerId) return PlayerRole.MOUSE;
    }
    return initialRole;
  }, [gameState.mode, gameState.trapperPlayerId, gameState.mousePlayerId, playerId, initialRole]);

  useEffect(() => {
    if (
      gameState.mode !== GameMode.MULTIPLAYER ||
      !gameState.readyToStart ||
      gameState.status !== GameStatus.IN_PROGRESS ||
      !gameState.turnDeadlineEpochMs
    ) {
      return;
    }
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 250);
    return () => window.clearInterval(interval);
  }, [gameState.mode, gameState.readyToStart, gameState.status, gameState.turnDeadlineEpochMs]);

  useEffect(() => {
    const gameId = initialState.gameId;
    if (!gameId) return;

    let cancelled = false;
    const sub = GameEndpoint.subscribeToGame(gameId).onNext((updatedState) => {
      if (cancelled) return;
      setConnectionLost(false);
      setGameState(updatedState);
      setNowMs(Date.now());
      setHistory((prev) => {
        const last = prev[prev.length - 1];
        if (
          last &&
          last.roundNumber === updatedState.roundNumber &&
          last.movesCount === updatedState.movesCount &&
          last.currentTurn === updatedState.currentTurn &&
          last.status === updatedState.status
        ) {
          return prev;
        }
        return [...prev, updatedState];
      });
    });

    // If the connection drops, show a banner and let Hilla re-establish the subscription; the
    // server replays the latest state, so the board catches up as soon as we are back.
    sub.onSubscriptionLost(() => {
      if (!cancelled) setConnectionLost(true);
      return ActionOnLostSubscription.RESUBSCRIBE;
    });

    // Also re-sync when the browser comes back online or the tab becomes visible again.
    const resync = () => {
      if (cancelled || document.visibilityState === 'hidden') return;
      GameEndpoint.getGameState(gameId)
        .then((fresh) => {
          if (!cancelled && fresh) {
            setConnectionLost(false);
            setGameState(fresh);
            setNowMs(Date.now());
          }
        })
        .catch(() => {
          if (!cancelled) setConnectionLost(true);
        });
    };
    window.addEventListener('online', resync);
    document.addEventListener('visibilitychange', resync);

    return () => {
      cancelled = true;
      window.removeEventListener('online', resync);
      document.removeEventListener('visibilitychange', resync);
      try {
        const anySub = sub as unknown as { cancel?: () => void; unsubscribe?: () => void };
        if (typeof anySub?.cancel === 'function') {
          anySub.cancel();
        } else if (typeof anySub?.unsubscribe === 'function') {
          anySub.unsubscribe();
        }
      } catch {
        // Safe cleanup
      }
    };
  }, [initialState.gameId]);

  useEffect(() => {
    if (!isPlayingReplay || replayIndex === null) return;
    if (replayIndex >= history.length - 1) {
      setIsPlayingReplay(false);
      return;
    }

    const timer = window.setTimeout(() => {
      setReplayIndex((idx) => (idx !== null && idx < history.length - 1 ? idx + 1 : idx));
    }, 650);

    return () => window.clearTimeout(timer);
  }, [isPlayingReplay, replayIndex, history.length]);

  useEffect(() => {
    if ((gameState.roundNumber || 1) !== prevRoundRef.current) {
      prevRoundRef.current = gameState.roundNumber || 1;
      setHistory([gameState]);
      setReplayIndex(null);
      setIsPlayingReplay(false);
      setActiveHint(null);
    }

    const posKey = gameState.mousePos ? `${gameState.mousePos.row},${gameState.mousePos.col}` : null;
    if (prevMousePosRef.current !== null && posKey !== null && prevMousePosRef.current !== posKey) {
      soundEngine.playMouseSqueak();
    }
    prevMousePosRef.current = posKey;

    if (
      prevStatusRef.current === GameStatus.IN_PROGRESS &&
      gameState.status !== GameStatus.IN_PROGRESS &&
      !recordedRef.current
    ) {
      recordedRef.current = true;
      setShowForfeitConfirm(false);

      const iAmDeserter =
        Boolean(gameState.forfeitedByPlayerId) && gameState.forfeitedByPlayerId === playerId;
      const won =
        !iAmDeserter &&
        ((gameState.status === GameStatus.PLAYER_WON && effectivePlayerRole === PlayerRole.TRAPPER) ||
          (gameState.status === GameStatus.MOUSE_WON && effectivePlayerRole === PlayerRole.MOUSE));

      if (iAmDeserter) {
        soundEngine.playForfeit1953Tribunal();
      } else if (won) {
        soundEngine.playVictory();
      } else {
        soundEngine.playDefeat();
      }

      if (gameState.mode === GameMode.PLAYER_VS_AI && gameState.difficulty) {
        const { isNewBest } = recordMatchOutcome(gameState.difficulty, won, gameState.movesCount);
        setIsNewBestRecord(isNewBest);
      }
    }
    prevStatusRef.current = gameState.status;
  }, [gameState, effectivePlayerRole, playerId]);

  const handleCellClick = async (row: number, col: number) => {
    if (!gameState.gameId || replayIndex !== null) return;
    setError(null);
    setActiveHint(null);
    if (effectivePlayerRole === PlayerRole.TRAPPER) {
      soundEngine.playWallPlace();
    }
    try {
      const updated = await GameEndpoint.makeMove(gameState.gameId, playerId, row, col);
      setGameState(updated);
      setNowMs(Date.now());
      setHistory((prev) => [...prev, updated]);
    } catch (err) {
      setError(toFriendlyErrorMessage(err, 'You cannot move to that hexagon.'));
    }
  };

  const handleConfirmForfeit = async () => {
    if (!gameState.gameId) return;
    setForfeiting(true);
    setError(null);
    try {
      const updated = await GameEndpoint.forfeitMultiplayerGame(gameState.gameId, playerId);
      setShowForfeitConfirm(false);
      setGameState(updated);
    } catch (err) {
      setShowForfeitConfirm(false);
      setError(toFriendlyErrorMessage(err, 'Could not process forfeit.'));
    } finally {
      setForfeiting(false);
    }
  };

  const handleRequestTacticalHint = () => {
    if (!gameState.mousePos) return;
    if (activeHint) {
      setActiveHint(null);
      return;
    }
    const cells = (gameState.cells ?? []).filter((c): c is CellDto => c !== undefined);
    const suggestion = computeTacticalHint(gameState.boardSize, cells, gameState.mousePos);
    if (suggestion) {
      setActiveHint(suggestion);
      setHintsUsedCount((c) => c + 1);
      soundEngine.playHover();
    }
  };

  const handleCopyRoomId = async () => {
    if (!gameState.gameId) return;
    await navigator.clipboard.writeText(gameState.gameId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const startReplay = () => {
    if (history.length === 0) return;
    setActiveHint(null);
    setReplayIndex(0);
    setIsPlayingReplay(true);
  };

  const exitReplay = () => {
    setReplayIndex(null);
    setIsPlayingReplay(false);
  };

  const displayedState =
    replayIndex !== null && history[replayIndex] ? history[replayIndex] : gameState;

  const isMyTurn =
    replayIndex === null &&
    Boolean(displayedState.readyToStart) &&
    displayedState.status === GameStatus.IN_PROGRESS &&
    displayedState.currentTurn === effectivePlayerRole;

  const isHintAvailable =
    isMyTurn &&
    displayedState.mode === GameMode.PLAYER_VS_AI &&
    displayedState.difficulty != null &&
    HINT_DIFFICULTIES.has(displayedState.difficulty);

  const isLiveMultiplayerMatch =
    gameState.mode === GameMode.MULTIPLAYER &&
    Boolean(gameState.readyToStart) &&
    gameState.status === GameStatus.IN_PROGRESS;

  const totalMatchSec = gameState.matchDurationSeconds || 30;
  const matchRemainingMs =
    isLiveMultiplayerMatch && gameState.matchDeadlineEpochMs
      ? Math.min(totalMatchSec * 1000, Math.max(0, gameState.matchDeadlineEpochMs - nowMs))
      : null;
  const matchSecondsLeft = matchRemainingMs !== null ? Math.ceil(matchRemainingMs / 1000) : null;
  const matchTimerPercent =
    matchRemainingMs !== null
      ? Math.min(100, Math.max(0, (matchRemainingMs / (totalMatchSec * 1000)) * 100))
      : 0;

  const turnSecondsLeft =
    isLiveMultiplayerMatch && !gameState.roundIntroEndsAtEpochMs
      ? gameState.turnDeadlineEpochMs
        ? Math.max(0, Math.ceil((gameState.turnDeadlineEpochMs - nowMs) / 1000))
        : null
      : isLiveMultiplayerMatch &&
        gameState.roundIntroEndsAtEpochMs &&
        nowMs >= gameState.roundIntroEndsAtEpochMs &&
        gameState.turnDeadlineEpochMs
      ? Math.max(0, Math.ceil((gameState.turnDeadlineEpochMs - nowMs) / 1000))
      : null;

  const mySeriesWins =
    gameState.player1Id === playerId ? gameState.player1SeriesWins : gameState.player2SeriesWins;
  const oppSeriesWins =
    gameState.player1Id === playerId ? gameState.player2SeriesWins : gameState.player1SeriesWins;
  // Only signed-in players have a profile, so only they can win or lose PvP points.
  const myAccountRanked =
    gameState.player1Id === playerId ? gameState.player1Ranked : gameState.player2Ranked;
  const myPvpDelta =
    gameState.player1Id === playerId ? gameState.player1PvpDelta : gameState.player2PvpDelta;

  useEffect(() => {
    if (turnSecondsLeft !== null && turnSecondsLeft > 0 && turnSecondsLeft <= 2 && isMyTurn) {
      soundEngine.playTick();
    }
  }, [turnSecondsLeft, isMyTurn]);

  const iAmDeserter =
    Boolean(gameState.forfeitedByPlayerId) && gameState.forfeitedByPlayerId === playerId;
  const opponentDeserted =
    Boolean(gameState.forfeitedByPlayerId) && gameState.forfeitedByPlayerId !== playerId;

  const iWonMatch =
    !iAmDeserter &&
    ((gameState.status === GameStatus.PLAYER_WON && effectivePlayerRole === PlayerRole.TRAPPER) ||
      (gameState.status === GameStatus.MOUSE_WON && effectivePlayerRole === PlayerRole.MOUSE));

  const validCells = (displayedState.cells ?? []).filter((c): c is CellDto => c !== undefined);

  return (
    <div className="w-full max-w-4xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/80 px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <span
            className={`rounded-lg bg-slate-800 px-3 py-1 text-xs font-bold uppercase tracking-wider ${
              displayedState.mode === GameMode.DAILY_PUZZLE ? 'text-indigo-300' : 'text-emerald-400'
            }`}
          >
            {displayedState.mode === GameMode.DAILY_PUZZLE
              ? `Daily Puzzle • ${displayedState.difficulty} (No Hints)`
              : displayedState.mode === GameMode.PLAYER_VS_AI
              ? `Player vs AI • ${displayedState.difficulty}`
              : `Multiplayer • ${displayedState.difficulty}`}
          </span>

          {displayedState.mode === GameMode.MULTIPLAYER && (
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/30 bg-amber-500/15 px-3 py-1 text-xs font-extrabold text-amber-200">
              <Swords className="h-3.5 w-3.5 text-amber-400" />
              Round {displayedState.roundNumber || 1}/3 (First to 2) • Score {mySeriesWins}–{oppSeriesWins}
            </span>
          )}

          <span className="rounded-lg bg-slate-800 px-3 py-1 text-xs font-semibold text-slate-300">
            Role: <strong className="text-white">{effectivePlayerRole}</strong>
          </span>
          <span className="rounded-lg bg-slate-800 px-3 py-1 text-xs font-semibold text-slate-300">
            Moves: <strong className="text-white">{displayedState.movesCount}</strong>
          </span>
        </div>

        <div className="flex items-center gap-2">
          {isHintAvailable && (
            <button
              type="button"
              onClick={handleRequestTacticalHint}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                activeHint
                  ? 'border-sky-400 bg-sky-500/25 text-sky-200 shadow-lg shadow-sky-500/20'
                  : 'border-sky-500/40 bg-sky-500/15 text-sky-300 hover:bg-sky-500/25'
              }`}
            >
              <Lightbulb className="h-3.5 w-3.5" />
              {activeHint ? 'Hide Hint' : 'Tactical Hint'}
            </button>
          )}

          <button
            type="button"
            onClick={onToggleMute}
            title={muted ? 'Unmute Sound' : 'Mute Sound'}
            className="inline-flex items-center justify-center rounded-xl border border-slate-700 bg-slate-800 p-2 text-slate-200 hover:bg-slate-700 cursor-pointer"
          >
            {muted ? <VolumeX className="h-4 w-4 text-rose-400" /> : <Volume2 className="h-4 w-4 text-emerald-400" />}
          </button>

          {gameState.mode === GameMode.MULTIPLAYER && gameState.status === GameStatus.IN_PROGRESS && (
            <button
              type="button"
              onClick={handleCopyRoomId}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700 cursor-pointer"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied ID' : 'Copy Room ID'}
            </button>
          )}

          {gameState.mode === GameMode.PLAYER_VS_AI && gameState.difficulty && (
            <button
              type="button"
              disabled={loading}
              onClick={() => onRestartSolo(gameState.difficulty!)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25 disabled:opacity-50 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Play Again
            </button>
          )}

          {isLiveMultiplayerMatch ? (
            <button
              type="button"
              onClick={() => setShowForfeitConfirm(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/60 bg-rose-600/25 px-3 py-1.5 text-xs font-extrabold text-rose-200 hover:bg-rose-600/40 cursor-pointer"
            >
              <Flag className="h-3.5 w-3.5" />
              Forfeit (-1953 pts)
            </button>
          ) : (
            <button
              type="button"
              onClick={onExitToLobby}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-200 hover:bg-rose-500/25 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Exit to Lobby
            </button>
          )}
        </div>
      </div>

      {isLiveMultiplayerMatch && replayIndex === null && gameState.roundIntroEndsAtEpochMs && (
        <RoundIntroOverlay
          // Remount for each round so the dice animation restarts.
          key={gameState.roundNumber}
          state={gameState}
          playerId={playerId}
          myRole={effectivePlayerRole}
          nowMs={nowMs}
        />
      )}

      {gameState.mode === GameMode.MULTIPLAYER &&
        gameState.status === GameStatus.IN_PROGRESS &&
        gameState.diceDuel && (
          <div className="flex items-center gap-2.5 rounded-2xl border border-amber-400/50 bg-amber-950/55 px-4 py-2.5 text-xs font-bold text-amber-200">
            <Dices className="h-4 w-4 shrink-0 text-amber-400" />
            <span>
              Dice Duel: you rolled{' '}
              {gameState.player1Id === playerId
                ? gameState.diceDuel.player1Die1 + gameState.diceDuel.player1Die2
                : gameState.diceDuel.player2Die1 + gameState.diceDuel.player2Die2}
              , opponent{' '}
              {gameState.player1Id === playerId
                ? gameState.diceDuel.player2Die1 + gameState.diceDuel.player2Die2
                : gameState.diceDuel.player1Die1 + gameState.diceDuel.player1Die2}{' '}
              → you play {effectivePlayerRole === PlayerRole.TRAPPER ? 'Trapper' : 'Mouse'}.
            </span>
          </div>
        )}

      {showForfeitConfirm && isLiveMultiplayerMatch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md space-y-4 rounded-3xl border border-rose-500/50 bg-slate-900 p-6 shadow-2xl">
            <div className="flex items-center gap-3 text-rose-400">
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-rose-500/40 bg-rose-500/15">
                <ShieldAlert className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-lg font-black text-white">Abandon Multiplayer Front Line?</h3>
                <p className="text-xs font-semibold text-rose-300">
                  1953 Panmunjom Armistice Protocol (Multiplayer Only)
                </p>
              </div>
            </div>

            <div className="space-y-2 rounded-2xl border border-rose-500/30 bg-rose-950/35 p-3.5 text-xs leading-relaxed text-slate-200">
              <p>
                If you finish this series honorably and lose, your PvP rating is protected by the{' '}
                <strong className="text-emerald-300">Zero-Floor Rule (0 pts minimum)</strong>.
              </p>
              <p className="font-semibold text-rose-200">
                If you forfeit now: your opponent is awarded a <strong className="text-white">3–0 Sweep (3:0 몰수패)</strong>, your zero-floor protection is revoked, and <strong className="text-rose-400">-1953 PvP pts</strong> will be deducted immediately!
              </p>
            </div>

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={forfeiting}
                onClick={() => setShowForfeitConfirm(false)}
                className="rounded-xl border border-emerald-400/40 bg-emerald-500/20 px-4 py-2 text-xs font-extrabold text-emerald-200 hover:bg-emerald-500/30 cursor-pointer"
              >
                Keep Fighting (Honorable)
              </button>
              <button
                type="button"
                disabled={forfeiting}
                onClick={handleConfirmForfeit}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-rose-500 disabled:opacity-50 cursor-pointer"
              >
                <Flag className="h-3.5 w-3.5" />
                {forfeiting ? 'Executing Sentence...' : 'Confirm Forfeit (-1953 pts)'}
              </button>
            </div>
          </div>
        </div>
      )}

      {activeHint && isHintAvailable && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-sky-400/50 bg-sky-950/50 px-4 py-2.5 text-xs text-sky-200">
          <div className="flex items-center gap-2">
            <Lightbulb className="h-4 w-4 text-sky-400 shrink-0" />
            <span>
              <strong className="text-white">Best Move ({activeHint.primary.row}, {activeHint.primary.col}):</strong>{' '}
              {activeHint.reason}
            </span>
          </div>
          <span className="text-[11px] text-sky-300/80">
            Blue beacon = #1 move • Teal beacon = #2 alternative
          </span>
        </div>
      )}

      {replayIndex !== null ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/40 bg-amber-950/40 px-4 py-2.5 text-xs text-amber-200">
          <div className="flex items-center gap-2 font-bold">
            <Film className="h-4 w-4 text-amber-400" />
            <span>
              Replay Turn {replayIndex + 1} / {history.length}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={replayIndex <= 0}
              onClick={() => {
                setIsPlayingReplay(false);
                setReplayIndex((i) => Math.max(0, (i ?? 0) - 1));
              }}
              className="rounded-lg bg-slate-900 p-1.5 text-slate-200 hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
            >
              <SkipBack className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                if (replayIndex >= history.length - 1) {
                  setReplayIndex(0);
                  setIsPlayingReplay(true);
                } else {
                  setIsPlayingReplay((p) => !p);
                }
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-3 py-1 font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
            >
              {isPlayingReplay ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {isPlayingReplay ? 'Pause' : 'Play'}
            </button>
            <button
              type="button"
              disabled={replayIndex >= history.length - 1}
              onClick={() => {
                setIsPlayingReplay(false);
                setReplayIndex((i) => Math.min(history.length - 1, (i ?? 0) + 1));
              }}
              className="rounded-lg bg-slate-900 p-1.5 text-slate-200 hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
            >
              <SkipForward className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={exitReplay}
              className="ml-2 rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 font-semibold text-white hover:bg-white/20 cursor-pointer"
            >
              Exit Replay
            </button>
          </div>
        </div>
      ) : !gameState.readyToStart ? (
        <div className="flex items-center justify-center gap-3 rounded-2xl border border-amber-500/40 bg-amber-950/40 px-4 py-3 text-sm text-amber-200">
          <Hourglass className="h-4 w-4 animate-spin" />
          <span>
            Waiting for opponent to join... Share Room ID:{' '}
            <code className="rounded bg-slate-900 px-2 py-0.5 font-mono text-xs text-white">
              {gameState.gameId}
            </code>
          </span>
        </div>
      ) : gameState.status !== GameStatus.IN_PROGRESS ? (
        iAmDeserter ? (
          <div className="grid gap-4 rounded-2xl border-2 border-rose-500 bg-rose-950/85 p-5 shadow-2xl shadow-rose-950/80 sm:grid-cols-[175px_1fr] items-center">
            <div className="overflow-hidden rounded-xl border border-rose-400/60 shadow-xl">
              <img
                src={forfeit1953Img}
                alt="1953 DMZ Tribunal Sentence"
                className="max-h-48 w-full object-contain bg-slate-950"
              />
            </div>

            <div className="space-y-2.5">
              <div className="inline-flex items-center gap-1.5 rounded-md bg-rose-600 px-2.5 py-1 text-xs font-black uppercase tracking-wider text-white">
                <AlertTriangle className="h-4 w-4" />
                동무! 전선 이탈은 추호도 용서치 않는다!
              </div>

              <h3 className="text-lg font-black text-white">
                COMRADE, YOU HAVE ABANDONED YOUR POST! (3:0 몰수패)
              </h3>

              <p className="text-xs leading-relaxed text-rose-100/95">
                While your opponent stood their ground with honor, you chose cowardice and fled the hexagonal front. A true strategist fights until the last tile is blocked — desertion is a stain that neither excuses nor rage can wash away.
              </p>

              <p className="text-xs leading-relaxed text-amber-200 font-semibold">
                By order of the 1953 Panmunjom Armistice Tribunal, this match is confiscated as a{' '}
                <strong className="text-white">3–0 Forfeit Sweep</strong>, your zero-floor protection is revoked, and{' '}
                <strong className="text-rose-300">-1953 PvP pts</strong> have been deducted. You are banished to the{' '}
                <strong className="text-white">1953 DMZ</strong> until you earn your way back to 0 pts!
              </p>

              <div className="pt-1">
                <button
                  type="button"
                  onClick={onExitToLobby}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-slate-200 cursor-pointer"
                >
                  Accept Sentence &amp; Return to Lobby
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div
            className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-5 py-3.5 text-sm font-bold ${
              iWonMatch
                ? 'border-emerald-500/50 bg-emerald-950/60 text-emerald-300'
                : 'border-rose-500/50 bg-rose-950/60 text-rose-300'
            }`}
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                {iWonMatch ? (
                  <>
                    <Trophy className="h-5 w-5" />
                    <span>
                      {opponentDeserted
                        ? '3–0 FORFEIT VICTORY (3:0 몰수승)! Your opponent fled in cowardice and received -1953 pts!'
                        : gameState.endReason
                        ? `Victory! ${gameState.endReason}`
                        : `Victory! ${effectivePlayerRole === PlayerRole.MOUSE ? 'You escaped to the border' : 'You trapped the mouse'} in ${gameState.movesCount} moves${
                            hintsUsedCount > 0 ? ` (${hintsUsedCount} hint${hintsUsedCount > 1 ? 's' : ''})` : ''
                          }.`}
                    </span>
                    {isNewBestRecord && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-0.5 text-[11px] font-extrabold text-slate-950">
                        <Sparkles className="h-3 w-3" />
                        New Best Record!
                      </span>
                    )}
                  </>
                ) : (
                  <>
                    <Skull className="h-5 w-5" />
                    <span>
                      {gameState.endReason
                        ? `Defeat! ${gameState.endReason}`
                        : effectivePlayerRole === PlayerRole.MOUSE
                        ? 'Defeat! The Trapper sealed every exit.'
                        : 'Defeat! The mouse escaped to the border.'}
                    </span>
                  </>
                )}

                {gameState.mode === GameMode.MULTIPLAYER && (
                  <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-extrabold text-white">
                    {!myAccountRanked
                      ? 'Guest — no PvP points'
                      : myPvpDelta > 0
                      ? `+${myPvpDelta} PvP pts`
                      : myPvpDelta === 0
                      ? iWonMatch
                        ? '0 PvP pts'
                        : '0 pts (Protected Floor)'
                      : `${myPvpDelta} PvP pts`}
                  </span>
                )}

                {gameState.mode === GameMode.DAILY_PUZZLE && iWonMatch && gameState.dailyAiReward > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/30 px-2.5 py-0.5 text-xs font-extrabold text-indigo-200">
                    <CalendarClock className="h-3.5 w-3.5" />
                    +{gameState.dailyAiReward} AI Score ({gameState.dailyStreakCount}d Streak)
                  </span>
                )}
              </div>

              {gameState.mode === GameMode.DAILY_PUZZLE && gameState.dailyDmzPardonDelta > 0 && (
                <p className="text-xs font-extrabold text-amber-300">
                  DMZ GOOD-BEHAVIOR PARDON! 3-day Daily Puzzle streak earned +{gameState.dailyDmzPardonDelta} PvP pts toward 0 pts!
                </p>
              )}

              {gameState.specialOutcomeTag === 'HEROIC_UPSET_MASTER' && iWonMatch && (
                <p className="text-xs font-extrabold text-amber-300">
                  특사 SPECIAL PARDON! You defeated a Master Trapper while exiled in the 1953 DMZ — 3× Redemption Bonus awarded!
                </p>
              )}
              {gameState.specialOutcomeTag === 'HEROIC_UPSET_MASTER' && !iWonMatch && (
                <p className="text-xs font-extrabold text-rose-200">
                  CRITICAL EMOTIONAL DAMAGE! Outsmarted by an exiled 1953 DMZ prisoner. Your pride took all the damage.
                </p>
              )}
              {gameState.specialOutcomeTag === 'HEROIC_UPSET_TIER' && iWonMatch && (
                <p className="text-xs font-extrabold text-amber-300">
                  BORDER BREAKTHROUGH! Redemption Upset Bonus applied toward clearing your 1953 DMZ record!
                </p>
              )}
            </div>

            {history.length > 1 && (
              <button
                type="button"
                onClick={startReplay}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-white/25 cursor-pointer"
              >
                <Film className="h-3.5 w-3.5" />
                Watch Replay ({history.length} frames)
              </button>
            )}
          </div>
        )
      ) : (
        <div
          className={`overflow-hidden rounded-2xl border transition-colors ${
            isMyTurn
              ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-300'
              : 'border-slate-800 bg-slate-900/60 text-slate-400'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm font-semibold">
            <span>
              {isMyTurn
                ? `Your turn (${effectivePlayerRole}) — Click an empty hexagon!`
                : `Opponent's turn (${gameState.currentTurn})...`}
            </span>

            {matchSecondsLeft !== null && (
              <div className="flex items-center gap-2">
                {turnSecondsLeft !== null && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-0.5 text-xs font-extrabold ${
                      turnSecondsLeft <= 2
                        ? 'animate-pulse bg-rose-500/25 text-rose-300'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                    title="Time left for this turn"
                  >
                    Turn {turnSecondsLeft}s
                  </span>
                )}
                <span
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-0.5 text-xs font-extrabold ${
                    matchSecondsLeft <= 5
                      ? 'animate-pulse bg-rose-500/25 text-rose-300'
                      : matchSecondsLeft <= 12
                      ? 'bg-amber-500/25 text-amber-300'
                      : 'bg-emerald-500/20 text-emerald-200'
                  }`}
                >
                  <Timer className="h-3.5 w-3.5" />
                  {matchSecondsLeft}s
                </span>
              </div>
            )}
          </div>

          {matchSecondsLeft !== null && (
            <div className="h-1.5 w-full bg-slate-950/80">
              <div
                className={`h-full transition-all duration-200 ${
                  matchSecondsLeft <= 5
                    ? 'bg-rose-500'
                    : matchSecondsLeft <= 12
                    ? 'bg-amber-400'
                    : 'bg-emerald-400'
                }`}
                style={{ width: `${matchTimerPercent}%` }}
              />
            </div>
          )}
        </div>
      )}

      {connectionLost && (
        <div
          role="status"
          className="rounded-xl border border-amber-500/40 bg-amber-950/50 px-4 py-2 text-center text-xs font-semibold text-amber-200"
        >
          Connection lost — reconnecting… The game keeps running on the server.
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-950/50 px-4 py-2 text-center text-xs text-rose-200">
          {error}
        </div>
      )}

      {displayedState.mousePos && (
        <HexBoard3D
          boardSize={displayedState.boardSize}
          cells={validCells}
          mousePos={displayedState.mousePos}
          lastMouseMove={displayedState.lastMouseMove}
          hint={replayIndex === null ? activeHint : null}
          status={displayedState.status ?? GameStatus.IN_PROGRESS}
          canInteract={isMyTurn}
          playerRole={effectivePlayerRole}
          onCellClick={handleCellClick}
        />
      )}
    </div>
  );
};

export default function TrapTheMouseView() {
  const playerId = useMemo(() => getOrCreatePlayerId(), []);
  const [activeSession, setActiveSession] = useState<{
    state: GameStateDto;
    role: PlayerRole;
    sessionKey: number;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [searchingDifficulty, setSearchingDifficulty] = useState<Difficulty | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  };

  const openSession = (state: GameStateDto, role: PlayerRole) => {
    document.body.style.cursor = 'auto';
    setSearchingDifficulty(null);
    setActiveSession((prev) => ({
      state,
      role,
      sessionKey: (prev?.sessionKey ?? 0) + 1,
    }));
  };

  useEffect(() => {
    if (!searchingDifficulty) return;
    let cancelled = false;

    const pollMatchmaking = async () => {
      try {
        const res = await GameEndpoint.findOrPollQuickMatch(playerId, searchingDifficulty);
        if (cancelled) return;
        if (res.status === 'MATCHED' && res.gameState && res.assignedRole) {
          openSession(res.gameState, res.assignedRole);
        }
      } catch (err) {
        if (!cancelled) {
          setSearchingDifficulty(null);
          setError(toFriendlyErrorMessage(err, 'Matchmaking connection interrupted.'));
        }
      }
    };

    pollMatchmaking();
    const interval = window.setInterval(pollMatchmaking, 1200);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [searchingDifficulty, playerId]);

  const handleStartQuickMatch = (difficulty: Difficulty) => {
    setError(null);
    setSearchingDifficulty(difficulty);
  };

  const handleCancelQuickMatch = async () => {
    setSearchingDifficulty(null);
    try {
      await GameEndpoint.cancelQuickMatch(playerId);
    } catch {
      // Safe cleanup
    }
  };

  const handleStartDailyPuzzle = async () => {
    setLoading(true);
    setError(null);
    try {
      const state = await GameEndpoint.startDailyPuzzleGame(playerId);
      openSession(state, PlayerRole.TRAPPER);
    } catch (err) {
      setError(toFriendlyErrorMessage(err, 'Daily Puzzle wave is currently closed or already played today.'));
    } finally {
      setLoading(false);
    }
  };

  const handleStartSinglePlayer = async (difficulty: Difficulty) => {
    setLoading(true);
    setError(null);
    try {
      const state = await GameEndpoint.startSinglePlayerGame(difficulty, playerId);
      openSession(state, PlayerRole.TRAPPER);
    } catch (err) {
      setError(toFriendlyErrorMessage(err, 'Could not start the match. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  const handleCreateMultiplayer = async (difficulty: Difficulty, role: PlayerRole) => {
    setLoading(true);
    setError(null);
    try {
      const state = await GameEndpoint.createMultiplayerGame(difficulty, playerId, role);
      openSession(state, role);
    } catch (err) {
      setError(toFriendlyErrorMessage(err, 'Could not create the multiplayer room. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  const handleJoinMultiplayer = async (gameId: string) => {
    setLoading(true);
    setError(null);
    try {
      const existing = await GameEndpoint.getGameState(gameId);
      const joined = await GameEndpoint.joinMultiplayerGame(gameId, playerId);
      const role =
        existing.currentTurn === PlayerRole.TRAPPER && !existing.readyToStart
          ? PlayerRole.MOUSE
          : PlayerRole.TRAPPER;
      openSession(joined, role);
    } catch (err) {
      setError(toFriendlyErrorMessage(err, 'Could not join the room. Please check the Room ID.'));
    } finally {
      setLoading(false);
    }
  };

  const handleExitToLobby = () => {
    document.body.style.cursor = 'auto';
    setError(null);
    setActiveSession(null);
  };

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center px-4 py-3">
      <SafeErrorBoundary onReset={handleExitToLobby}>
        {!activeSession ? (
          <GameLobby
            loading={loading}
            isSearchingMatch={searchingDifficulty !== null}
            error={error}
            onStartDailyPuzzle={handleStartDailyPuzzle}
            onStartSinglePlayer={handleStartSinglePlayer}
            onStartQuickMatch={handleStartQuickMatch}
            onCancelQuickMatch={handleCancelQuickMatch}
            onCreateMultiplayer={handleCreateMultiplayer}
            onJoinMultiplayer={handleJoinMultiplayer}
          />
        ) : (
          <ActiveMatchSession
            key={activeSession.sessionKey}
            initialState={activeSession.state}
            playerId={playerId}
            initialRole={activeSession.role}
            muted={muted}
            loading={loading}
            onToggleMute={toggleMute}
            onRestartSolo={handleStartSinglePlayer}
            onExitToLobby={handleExitToLobby}
          />
        )}
      </SafeErrorBoundary>
    </main>
  );
}
