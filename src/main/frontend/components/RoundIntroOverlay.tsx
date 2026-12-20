import React, { useEffect, useState } from 'react';
import { Dices, Swords } from 'lucide-react';
import type GameStateDto from 'Frontend/generated/com/lucadani/trapthemouse/dto/GameStateDto';
import { soundEngine } from '../utils/soundEffects';
import PlayerRole from 'Frontend/generated/com/lucadani/trapthemouse/domain/PlayerRole';

/** How long the dice tumble before the result is revealed. */
const ROLL_MS = 2500;

const PIPS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

const Die: React.FC<{ value: number; rolling: boolean; won?: boolean }> = ({
  value,
  rolling,
  won,
}) => (
  <div
    aria-label={rolling ? 'rolling' : `die showing ${value}`}
    className={`grid h-11 w-11 grid-cols-3 grid-rows-3 gap-0.5 rounded-lg border-2 bg-slate-50 p-1.5 shadow-lg sm:h-14 sm:w-14 sm:gap-1 sm:rounded-xl sm:p-2 transition-colors ${
      rolling ? 'animate-bounce border-slate-300' : won ? 'border-amber-400' : 'border-slate-400'
    }`}
  >
    {Array.from({ length: 9 }, (_, i) => (
      <span
        key={i}
        className={`m-auto h-2 w-2 rounded-full sm:h-2.5 sm:w-2.5 ${
          PIPS[value]?.includes(i) ? 'bg-slate-900' : 'bg-transparent'
        }`}
      />
    ))}
  </div>
);

interface Props {
  state: GameStateDto;
  playerId: string;
  myRole: PlayerRole;
  nowMs: number;
}

/**
 * Shown for a few seconds before rounds 2 and 3. The server keeps both clocks stopped and rejects
 * moves until the pause is over, so nobody loses time reading this.
 */
export const RoundIntroOverlay: React.FC<Props> = ({ state, playerId, myRole, nowMs }) => {
  const introEnd = state.roundIntroEndsAtEpochMs;
  const duel = state.diceDuel;
  const [rollTick, setRollTick] = useState(0);
  const [startedAt] = useState(() => Date.now());

  const rolling = Boolean(duel) && nowMs - startedAt < ROLL_MS;

  useEffect(() => {
    if (duel) soundEngine.playDiceRoll();
    else soundEngine.playRoundStart();
    // Once per overlay: the parent remounts it for every round.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (duel && !rolling) soundEngine.playRoundStart();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rolling]);

  useEffect(() => {
    if (!rolling) return;
    const id = window.setInterval(() => setRollTick((t) => t + 1), 90);
    return () => window.clearInterval(id);
  }, [rolling]);

  if (!introEnd || nowMs >= introEnd) return null;

  const secondsLeft = Math.max(1, Math.ceil((introEnd - nowMs) / 1000));
  const iAmPlayer1 = state.player1Id === playerId;
  const mine = duel
    ? iAmPlayer1
      ? [duel.player1Die1, duel.player1Die2]
      : [duel.player2Die1, duel.player2Die2]
    : [1, 1];
  const theirs = duel
    ? iAmPlayer1
      ? [duel.player2Die1, duel.player2Die2]
      : [duel.player1Die1, duel.player1Die2]
    : [1, 1];
  const myTotal = mine[0] + mine[1];
  const theirTotal = theirs[0] + theirs[1];
  const iWonDice = myTotal > theirTotal;
  const fake = (seed: number) => ((rollTick * 7 + seed * 3) % 6) + 1;

  const roleText = myRole === PlayerRole.TRAPPER ? 'Trapper' : 'Mouse';
  const roleHint =
    myRole === PlayerRole.TRAPPER
      ? 'You move first: place walls and trap the mouse.'
      : 'The Trapper moves first. Reach the border to escape!';

  return (
    <div
      role="dialog"
      aria-live="polite"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-md space-y-5 rounded-3xl border border-amber-400/40 bg-slate-900 p-6 text-center shadow-2xl">
        <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
          Round {state.roundNumber} of 3 • Series {state.player1Id === playerId ? state.player1SeriesWins : state.player2SeriesWins}
          –{state.player1Id === playerId ? state.player2SeriesWins : state.player1SeriesWins}
        </p>

        {duel ? (
          <>
            <div className="flex items-center justify-center gap-2 text-amber-300">
              <Dices className="h-5 w-5" />
              <h2 className="text-lg font-black">It's 1–1: Dice Duel!</h2>
            </div>
            <p className="text-xs text-slate-400">Highest roll plays Trapper in the deciding round.</p>
            <div className="grid grid-cols-2 gap-4">
              {[
                { label: 'You', dice: mine, total: myTotal, won: iWonDice },
                { label: 'Opponent', dice: theirs, total: theirTotal, won: !iWonDice },
              ].map((side, idx) => (
                <div
                  key={side.label}
                  className={`space-y-2 rounded-2xl border p-2 sm:p-3 ${
                    !rolling && side.won
                      ? 'border-amber-400 bg-amber-950/40'
                      : 'border-slate-700 bg-slate-800/60'
                  }`}
                >
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    {side.label}
                  </div>
                  <div className="flex justify-center gap-1.5 pt-2 sm:gap-2">
                    {side.dice.map((d, i) => (
                      <Die
                        key={i}
                        value={rolling ? fake(idx * 2 + i) : d}
                        rolling={rolling}
                        won={side.won}
                      />
                    ))}
                  </div>
                  <div className="h-6 text-lg font-black text-white">
                    {rolling ? '…' : side.total}
                  </div>
                </div>
              ))}
            </div>
            {!rolling && duel.rerolls > 0 && (
              <p className="text-xs text-slate-400">
                Tie → re-rolled {duel.rerolls} time{duel.rerolls > 1 ? 's' : ''}.
              </p>
            )}
          </>
        ) : (
          <div className="flex items-center justify-center gap-2 text-emerald-300">
            <Swords className="h-5 w-5" />
            <h2 className="text-lg font-black">Roles swapped!</h2>
          </div>
        )}

        {!rolling && (
          <div className="space-y-1">
            <p className="text-2xl font-black text-white">
              You are the <span className="text-amber-300">{roleText}</span>
            </p>
            <p className="text-xs text-slate-400">{roleHint}</p>
          </div>
        )}

        <p className="text-sm font-bold text-slate-300">
          Starting in {secondsLeft}… <span className="font-normal text-slate-500">(clocks are stopped)</span>
        </p>
      </div>
    </div>
  );
};
