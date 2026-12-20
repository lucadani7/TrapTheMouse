import React, { useEffect, useState } from 'react';
import type GameStateDto from 'Frontend/generated/com/lucadani/trapthemouse/dto/GameStateDto';
import PlayerRole from 'Frontend/generated/com/lucadani/trapthemouse/domain/PlayerRole';
import { RoundIntroOverlay } from '../components/RoundIntroOverlay';

/**
 * Development-only page (/dev-dice-preview) to look at the round intro overlay without having to
 * play a whole multiplayer series. It is hidden in production builds.
 */
type Scenario = 'round2' | 'dice-win' | 'dice-lose' | 'dice-reroll';

const INTRO_MS = 7000; // the real pause before a Dice Duel round

function buildState(scenario: Scenario, introEnd: number): GameStateDto {
  const dice =
    scenario === 'dice-win'
      ? { player1Die1: 6, player1Die2: 5, player2Die1: 2, player2Die2: 3, rerolls: 0 }
      : scenario === 'dice-lose'
      ? { player1Die1: 1, player1Die2: 2, player2Die1: 4, player2Die2: 6, rerolls: 0 }
      : scenario === 'dice-reroll'
      ? { player1Die1: 3, player1Die2: 5, player2Die1: 6, player2Die2: 4, rerolls: 2 }
      : undefined;
  return {
    roundNumber: scenario === 'round2' ? 2 : 3,
    player1Id: 'me',
    player2Id: 'opponent',
    player1SeriesWins: 1,
    player2SeriesWins: scenario === 'round2' ? 0 : 1,
    roundIntroEndsAtEpochMs: introEnd,
    roundIntroSeconds: INTRO_MS / 1000,
    diceDuel: dice,
  } as unknown as GameStateDto;
}

export default function DevDicePreviewView() {
  const [scenario, setScenario] = useState<Scenario>('dice-win');
  const [role, setRole] = useState<PlayerRole>(PlayerRole.TRAPPER);
  const [run, setRun] = useState(0);
  const [introEnd, setIntroEnd] = useState(() => Date.now() + INTRO_MS);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 250);
    return () => window.clearInterval(id);
  }, []);

  const restart = (next?: Scenario) => {
    if (next) setScenario(next);
    setIntroEnd(Date.now() + INTRO_MS);
    setRun((r) => r + 1);
  };

  if (!import.meta.env.DEV) {
    return <main className="p-8 text-slate-300">Not available.</main>;
  }

  const btn = (label: string, active: boolean, onClick: () => void) => (
    <button
      key={label}
      onClick={onClick}
      className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
        active ? 'bg-emerald-400 text-slate-950' : 'bg-slate-800 text-slate-200'
      }`}
    >
      {label}
    </button>
  );

  return (
    <main className="min-h-screen bg-slate-950 p-4 text-slate-100">
      <h1 className="mb-3 text-lg font-black">Round intro preview (dev only)</h1>
      <div className="mb-2 flex flex-wrap gap-2">
        {btn('Round 2 (roles swapped)', scenario === 'round2', () => restart('round2'))}
        {btn('Dice: I win', scenario === 'dice-win', () => restart('dice-win'))}
        {btn('Dice: I lose', scenario === 'dice-lose', () => restart('dice-lose'))}
        {btn('Dice: after 2 ties', scenario === 'dice-reroll', () => restart('dice-reroll'))}
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        {btn('I am Trapper', role === PlayerRole.TRAPPER, () => setRole(PlayerRole.TRAPPER))}
        {btn('I am Mouse', role === PlayerRole.MOUSE, () => setRole(PlayerRole.MOUSE))}
        {btn('Replay', false, () => restart())}
      </div>
      <p className="text-xs text-slate-400">
        The overlay lasts {INTRO_MS / 1000} s here (as in a real Dice Duel round; 4 s for a plain role swap) and then disappears; press
        Replay to see it again.
      </p>
      <RoundIntroOverlay
        key={`${scenario}-${run}`}
        state={buildState(scenario, introEnd)}
        playerId="me"
        myRole={role}
        nowMs={nowMs}
      />
    </main>
  );
}
