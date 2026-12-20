import type DailyPuzzleStatusDto from 'Frontend/generated/com/lucadani/trapthemouse/dto/DailyPuzzleStatusDto';
import { getLeagueBadgeStyle, lobbyCard } from './lobbyStyles';

const forfeitPenalty = 1953;
const exampleRatings = [2000, forfeitPenalty, forfeitPenalty - 1];
const points = new Intl.NumberFormat('en-US');

// Keep these base awards in sync with PlayerProfileEntity.
const scores = {
  Amateur: { aiWin: 5, pvpWin: 10, pvpLoss: 5 },
  Easy: { aiWin: 10, pvpWin: 15, pvpLoss: 8 },
  Medium: { aiWin: 15, pvpWin: 25, pvpLoss: 12 },
  Hard: { aiWin: 25, pvpWin: 40, pvpLoss: 20 },
  Legendary: { aiWin: 35, pvpWin: 65, pvpLoss: 30 },
};
const scoreRows = Object.entries(scores).map(([difficulty, values]) => ({ difficulty, ...values }));

const gapExamples = [
  { gap: 60, difficulty: 'Medium' },
  { gap: 150, difficulty: 'Amateur' },
  { gap: 180, difficulty: 'Easy' },
  { gap: 220, difficulty: 'Hard' },
  { gap: 230, difficulty: 'Hard' },
  { gap: 240, difficulty: 'Hard' },
  { gap: 3000, difficulty: 'Legendary' },
] satisfies { gap: number; difficulty: keyof typeof scores }[];

function RatingGapExamples() {
  return (
    <section className={`${lobbyCard} border-amber-400/40`}>
      <h2 className="text-xl font-semibold text-amber-300">Rating Gap Bonus Examples Across Difficulties</h2>
      <p>
        When you beat a higher-rated opponent, subtract your starting rating from theirs.
        Divide the gap by 30, round to the nearest whole point and add up to 15 to the base win.
      </p>
      <table className="w-full table-fixed text-left text-xs tabular-nums sm:text-sm">
        <caption className="pb-3 text-left font-bold text-amber-200">
          Players without 1953 DMZ only. DMZ wins use the opponent multiplier instead.
        </caption>
        <thead className="text-slate-300">
          <tr>
            <th scope="col" className="pb-2">Difficulty</th>
            <th scope="col" className="w-2/5 pb-2">Gap ÷ 30</th>
            <th scope="col" className="pb-2 text-right">PvP earned</th>
          </tr>
        </thead>
        <tbody>
          {gapExamples.map(({ gap, difficulty }) => {
            const base = scores[difficulty].pvpWin;
            const quotient = gap / 30;
            const rounded = Math.round(quotient);
            const bonus = Math.min(15, rounded);
            return (
              <tr key={gap} className="border-t border-slate-700">
                <th scope="row" className="py-3">{difficulty}</th>
                <td className="py-3">
                  {points.format(gap)} ÷ 30 = {Number.isInteger(quotient) ? quotient : `${Math.trunc(quotient * 100) / 100}…`}
                  <span className="block text-amber-200">+{bonus} {rounded > bonus ? 'maximum' : 'bonus'}</span>
                </td>
                <td className="py-3 text-right">
                  {base} + {bonus} = <strong className="text-emerald-300">{base + bonus}</strong>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p>
        The +15 cap starts at a 435-point gap. It rewards an upset without letting one mismatch
        or a deliberately thrown game outweigh a series of wins.
      </p>
    </section>
  );
}

function LossRules() {
  return (
    <section className={`${lobbyCard} border-slate-700`}>
      <h2 id="loss-heading" className="text-xl font-semibold text-white">Losses Across Modes, Difficulties &amp; Forfeits</h2>
      <p>
        Losing to a stronger player is part of the game. Your opponent’s rating never increases
        the loss penalty. Ordinary PvP losses stop at zero and cost nothing in 1953 DMZ.
      </p>
      <table aria-labelledby="loss-heading" className="w-full table-fixed text-left text-xs sm:text-sm">
        <thead className="text-slate-300">
          <tr>
            <th scope="col" className="w-2/5 pb-2">Outcome</th>
            <th scope="col" className="pb-2">Score change</th>
          </tr>
        </thead>
        <tbody>
          <tr className="border-t border-slate-700">
            <th scope="row" className="py-3 pr-2">Global Daily Challenge</th>
            <td>Lose no points, earn no rewards and reset the daily streak to zero.</td>
          </tr>
          <tr className="border-t border-slate-700">
            <th scope="row" className="py-3 pr-2">1953 DMZ daily win</th>
            <td>
              Full AI points. With a negative rating, every third consecutive UTC daily win
              restores up to 100 PvP points, stopping at zero. Other wins give 0 PvP.
            </td>
          </tr>
          <tr className="border-t border-slate-700">
            <th scope="row" className="py-3 pr-2">Player vs AI</th>
            <td>0 points lost on every difficulty.</td>
          </tr>
          {scoreRows.map(({ difficulty, pvpLoss }) => (
            <tr key={difficulty} className="border-t border-slate-700">
              <th scope="row" className="py-2 pr-2">{difficulty} PvP</th>
              <td className="tabular-nums">
                −{pvpLoss} PvP points
                {difficulty === 'Legendary' && (
                  <span className="block text-emerald-200">Start at 0 and lose normally on Legendary? You stay at 0.</span>
                )}
              </td>
            </tr>
          ))}
          <tr className="border-t border-rose-400/40 text-rose-200">
            <th scope="row" className="py-3 pr-2">Active duel forfeit</th>
            <td>3–0 loss. Signed-in players lose {points.format(forfeitPenalty)} PvP points at any difficulty.</td>
          </tr>
          <tr className="border-t border-slate-700">
            <th scope="row" className="py-3 pr-2">Guest signs in</th>
            <td>Guest records are deleted. New accounts start at 0. Existing ratings stay unchanged.</td>
          </tr>
        </tbody>
      </table>
    </section>
  );
}

const leagues = [
  { name: 'Bronze', range: '0–99', multiplier: 1 },
  { name: 'Silver', range: '100–299', multiplier: 1.25 },
  { name: 'Gold', range: '300–599', multiplier: 1.5 },
  { name: 'Master Trapper', range: '600+', multiplier: 3 },
];

const badgeRows = [
  {
    name: '1953 DMZ',
    description: 'A 3–0 forfeit triggers this badge if the 1,953-point deduction leaves you below zero. All modes stay open. Every third consecutive daily win restores up to 100 PvP points toward zero. Multiplayer wins use the rounded multiplier reward instead of the rating-gap bonus.',
  },
  ...leagues.map(({ name, range }) => ({ name, description: `${range} PvP points` })),
];

const dailyWaveHoursUtc = [3, 12, 21];

/** Formats a daily wave start (UTC hour) in the visitor's own time zone (24-hour, DST-aware). */
function localWaveTime(utcHour: number): string {
  const now = new Date();
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), utcHour));
  return start.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });
}

export function LobbyRules({ status, league }: { status: DailyPuzzleStatusDto | null; league?: string }) {
  const activeBadge = league?.startsWith('1953 DMZ') ? '1953 DMZ' : league;
  return (
    <div className="space-y-6 text-sm leading-relaxed text-slate-200">
      <section className={`${lobbyCard} border-emerald-400/40`}>
        <h2 className="text-xl font-semibold text-emerald-300">Objective</h2>
        <p>Place amber pillars on the 3D hexagonal arena. Trap the Mouse by blocking every escape path before it reaches the outer border.</p>
      </section>
      <section className={`${lobbyCard} border-slate-700`}>
        <h2 className="text-xl font-semibold text-white">Game Modes</h2>
        <div className="space-y-2">
          <h3 className="text-lg text-indigo-300">Global Daily Challenge</h3>
          <p>
            You can start the challenge only during one of three one-hour waves each day.
            You need to be <strong>signed in</strong>: the attempt is tied to your account, so
            guests cannot play it. Each player gets <strong>one attempt per UTC day</strong>, not
            one per wave, on the same board and without tactics hints.
          </p>
          <table className="w-full max-w-md text-left text-sm">
            <thead>
              <tr className="text-slate-400">
                <th scope="col" className="py-1 pr-4 font-semibold">Wave starts (UTC+0)</th>
                <th scope="col" className="py-1 font-semibold">
                  Your local time ({Intl.DateTimeFormat().resolvedOptions().timeZone})
                </th>
              </tr>
            </thead>
            <tbody>
              {dailyWaveHoursUtc.map((hour) => (
                <tr key={hour} className="border-t border-slate-700">
                  <td className="py-1.5 pr-4 tabular-nums">
                    <strong>{String(hour).padStart(2, '0')}:00</strong>
                  </td>
                  <td className="py-1.5 tabular-nums">
                    <strong>{localWaveTime(hour)}</strong>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-xs text-slate-400">
            The game uses UTC+0 (UTC+00:00) to decide whether a wave is open. Local times are
            converted from your device&apos;s time zone.
          </p>
          <dl className="grid gap-3 sm:grid-cols-2">
            {[
              { days: 'Weekdays', difficulty: 'Medium', base: 15, weekend: false },
              { days: 'Weekends', difficulty: 'Hard', base: 50, weekend: true },
            ].map(({ days, difficulty, base, weekend }) => {
              const today = status?.isWeekendChallenge === weekend;
              return (
                <div key={days} className={`rounded-xl border p-3 ${today
                  ? 'border-indigo-400/60 bg-indigo-500/15'
                  : 'border-slate-700 bg-slate-950/60'}`}>
                  <dt className="flex items-center justify-between gap-2 font-bold text-white">
                    {days}
                    {today && <span className="text-xs text-indigo-200">Today</span>}
                  </dt>
                  <dd>{difficulty} • {today ? status.baseAiReward : base} base AI points</dd>
                </div>
              );
            })}
          </dl>
          <p>1953 DMZ players earn full AI rewards. While below zero, win on three consecutive UTC days to recover up to 100 PvP points. This repeats every third win in the streak.</p>
        </div>
        <div className="space-y-2">
          <h3 className="text-lg text-emerald-300">Player vs AI</h3>
          <p>Choose any difficulty from Amateur to Legendary. Practice earns separate AI points with no rank penalty.</p>
        </div>
        <div className="space-y-2">
          <h3 className="text-lg text-amber-300">Multiplayer Arena</h3>
          <p>First to two wins in up to three rounds.</p>
          <ul className="list-disc space-y-1 pl-5">
            <li><strong>Rounds 1 and 2</strong> — Players swap Trapper and Mouse roles after the first round.</li>
            <li><strong>Round 3 at 1–1</strong> — The higher 2d6 Dice Duel roll gets Trapper. Ties reroll automatically.</li>
          </ul>
          <h4 className="pt-1 font-bold text-white">Timers</h4>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              <strong>5 seconds per turn.</strong> If you don’t move in time, the game plays a random
              legal move for you.
            </li>
            <li>
              <strong>Two missed turns in a row lose the round.</strong> Moving yourself resets the
              count; moves the game makes for you do not. The count starts again each round.
            </li>
            <li>
              <strong>30 seconds per round.</strong> If the Mouse hasn’t been trapped when time runs
              out, the Mouse wins the round. The clock restarts at the start of every round.
            </li>
            <li>
              <strong>A short pause before rounds 2 and 3.</strong> You get about 4 seconds to see
              your new role, and 7 seconds before the Dice Duel round so you can follow the roll. Both clocks are stopped and moves are
              blocked during the pause, so you never lose time reading it.
            </li>
          </ul>
        </div>
      </section>
      <section className={`${lobbyCard} border-amber-400/40`}>
        <h2 className="text-xl font-semibold text-amber-300">Matchmaking</h2>
        <div className="grid gap-5 md:grid-cols-2">
          <div className="space-y-2">
            <h3 className="text-lg text-white">Quick Match</h3>
            <p>
              Quick Match pairs you with another player who chose the same arena difficulty under
              Player vs AI. Players are never matched across difficulties, and your league doesn’t
              affect the search.
            </p>
            <p className="text-slate-300">
              Trapper and Mouse are assigned at random for the first round, then swap.
            </p>
          </div>
          <div className="space-y-2">
            <h3 className="text-lg text-white">Private Rooms</h3>
            <p>Choose your first-round role and share the Room ID. Players from any tier can join.</p>
          </div>
        </div>
      </section>
      <aside aria-labelledby="account-notice" className={`${lobbyCard} border-amber-400/50`}>
        <h2 id="account-notice" className="text-xl font-semibold text-amber-200">
          Separate accounts can’t combine rewards
        </h2>
        <div className="grid gap-5 md:grid-cols-2">
          <div className="space-y-2">
            <h3 className="text-lg text-white">Google, Facebook, Discord and Email</h3>
            <p>
              Use the same account each time you play. If Google opens a different account from
              Facebook, Discord or Email, your progress, points, streaks, match history and badges
              (including 1953 DMZ) stay separate.
            </p>
            <p>
              Signing in to multiple accounts at once won’t merge, stack or transfer rewards.
              Sign-in methods linked to the same account share one profile.
            </p>
          </div>
          <div className="space-y-2">
            <h3 className="text-lg text-white">Guest progress and sign-in</h3>
            <p>
              Signing in permanently deletes guest progress in this browser. Nothing transfers.
              Choosing <strong>Discard Guest &amp; Sign In</strong> clears your records immediately,
              even if you cancel sign-in afterward.
            </p>
            <p>
              If you forfeit as a guest and then sign in with Google, the −{points.format(forfeitPenalty)} penalty
              doesn’t carry over. A new account starts at <strong className="text-emerald-300">0 PvP points</strong>.
              An existing account keeps its rating and badges.
            </p>
          </div>
        </div>
      </aside>
      <section className={`${lobbyCard} border-emerald-400/40`}>
        <h2 className="text-xl font-semibold text-emerald-300">How Points Are Earned &amp; Lost</h2>
        <p>AI points and PvP ratings are separate. Multiplayer scores the whole duel once.</p>
        <table className="w-full table-fixed text-right text-xs tabular-nums sm:text-sm">
          <caption className="pb-2 text-left font-bold text-white">Player vs AI and Multiplayer Arena</caption>
          <thead className="text-slate-300">
            <tr>
              <th scope="col" className="w-1/3 py-2 text-left">Difficulty</th>
              <th scope="col">AI win</th>
              <th scope="col">PvP base win</th>
            </tr>
          </thead>
          <tbody>
            {scoreRows.map(({ difficulty, aiWin, pvpWin }) => (
              <tr key={difficulty} className="border-t border-slate-700">
                <th scope="row" className="py-2 text-left">{difficulty}</th>
                <td className="text-emerald-300">+{aiWin}</td>
                <td className="text-amber-300">+{pvpWin}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="grid gap-5 md:grid-cols-2">
          <div className="space-y-2">
            <h3 className="text-lg text-indigo-300">Daily and solo points</h3>
            <p>Daily wins start at 15 AI points on weekdays and 50 on weekends.</p>
            <p>Each extra consecutive daily win adds 10% of that day’s base. The total reaches its cap of double the base on day 11.</p>
            <p>Daily and solo losses cost no points. Missing or losing a daily challenge breaks the daily streak.</p>
          </div>
          <div className="space-y-2">
            <h3 className="text-lg text-amber-300">Multiplayer points</h3>
            <p>At zero or above, subtract your starting rating from your opponent’s. Divide by 30 and round to the nearest integer. Add this signed adjustment to the base win.</p>
            <p>The adjustment ranges from −5 to +15. Wins earn at least 5 points. Guests count as zero-rated opponents.</p>
            <p>Only 1953 DMZ players use multipliers. Everyone else uses the rating gap.</p>
          </div>
        </div>
        <aside className="space-y-3 rounded-xl border border-indigo-400/30 bg-indigo-950/40 p-4">
          <h3 className="flex flex-wrap items-center gap-2 text-lg text-indigo-200">
            1953 DMZ recovery
            {status?.eligibleForDmzPardon && (
              <span className="rounded-full bg-emerald-400/15 px-2 py-1 text-xs text-emerald-200">
                Your rating is below zero
              </span>
            )}
          </h3>
          <h4 className="font-semibold text-white">When does a daily win restore PvP points?</h4>
          <p>
            Win while signed in. Your PvP rating must be below zero when the result is recorded,
            and that win must bring your daily streak to <strong>3, 6, 9 or another multiple of 3</strong>.
            The game counts consecutive UTC dates, including wins before the forfeit.
          </p>
          <dl className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg bg-slate-950/60 p-3">
              <dt className="font-bold text-emerald-300">Full recovery award</dt>
              <dd>At −100 or lower, gain 100 PvP points. For example, −150 becomes −50.</dd>
            </div>
            <div className="rounded-lg bg-slate-950/60 p-3">
              <dt className="font-bold text-amber-200">Partial recovery</dt>
              <dd>From −99 to −1, gain only enough to reach zero. At −40 you gain 40.</dd>
            </div>
            <div className="rounded-lg bg-slate-950/60 p-3">
              <dt className="font-bold text-slate-200">No PvP award</dt>
              <dd>Gain 0 PvP on other streak days or if your rating is already zero or higher.</dd>
            </div>
          </dl>
          <p>
            Every signed-in win earns the full AI reward, including the streak bonus.
            A loss resets the streak. Skip a UTC day and your next win starts a new streak at 1.
          </p>
          <p>
            <strong>Multiplayer wins</strong> use these multipliers only when you start below zero.
            The opponent’s pre-match rating sets the multiplier. It replaces the usual rating adjustment.
          </p>
          <dl aria-label="DMZ win multipliers by opponent league" className="grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
            {leagues.map(({ name, range, multiplier }) => (
              <div key={name} className="rounded-lg bg-slate-950/60 p-2">
                <dt className="font-bold text-white">
                  {name}
                  <span className="block text-xs font-normal text-slate-300">{range} PvP</span>
                </dt>
                <dd className="text-lg font-bold text-emerald-300">{multiplier}×</dd>
              </div>
            ))}
          </dl>
          <p className="text-xs text-slate-300">Against another 1953 DMZ player or a guest, the multiplier is 1×.</p>
        </aside>
        <aside className="space-y-2 rounded-xl border border-emerald-400/30 bg-emerald-950/30 p-4">
          <h3 className="text-lg text-emerald-300">How rounding works</h3>
          <p>
            Daily rewards, DMZ wins and rating adjustments round to the nearest whole point. Half points round up. For example, 37.25 rounds to 37 and a 230-point gap gives 230 ÷ 30 = 7.66… → +8.
          </p>
          <dl className="grid gap-4 tabular-nums sm:grid-cols-2">
            <div>
              <dt className="font-bold">Day 2 of a streak, on a weekday</dt>
              <dd className="font-bold text-emerald-200">15 × 1.1 = 16.5 → 17 AI points</dd>
            </div>
            <div>
              <dt className="font-bold">Medium win against Gold while in DMZ</dt>
              <dd className="font-bold text-emerald-200">25 × 1.5 = 37.5 → 38 PvP points</dd>
            </div>
          </dl>
        </aside>
      </section>
      <RatingGapExamples />
      <LossRules />
      <section className={`${lobbyCard} border-rose-400/40`}>
        <h2 className="text-xl font-semibold text-rose-300">Forfeit Penalty &amp; 0-Point Floor</h2>
        <p>
          Quit or forfeit an active duel and your opponent wins <strong>3–0</strong>.
          If you’re signed in, you lose <strong>{points.format(forfeitPenalty)} PvP points</strong> instead of the usual loss penalty. The winner earns the normal win reward.
          You get the 1953 DMZ badge only if your new rating is below zero.
        </p>
        <ul aria-label="Forfeit examples in PvP points" className="grid gap-3 md:grid-cols-3">
          {exampleRatings.map((before) => {
            const after = before - forfeitPenalty;
            return (
              <li key={before} className="space-y-1 rounded-xl border border-slate-700 bg-slate-950/70 p-4">
                <p className="font-bold tabular-nums text-white">
                  {points.format(before)} − {points.format(forfeitPenalty)} = {points.format(after)}
                </p>
                <p className={after < 0 ? 'text-rose-300' : 'text-emerald-300'}>
                  {after < 0 ? '1953 DMZ badge' : 'No DMZ badge'}
                </p>
              </li>
            );
          })}
        </ul>
        <div className="grid gap-5 md:grid-cols-2">
          <div className="space-y-2">
            <h3 className="text-lg text-white">Why 1,953?</h3>
            <p>
              On Legendary, losing to a lower-rated opponent costs at most 30 points. Quitting costs 1,953.
              The steep penalty discourages mid-match quits and refers to
              July 27, 1953, when the Korean Armistice was signed to halt hostilities.
            </p>
          </div>
          <div className="space-y-2">
            <h3 className="text-lg text-white">When does the floor apply?</h3>
            <p>
              Ordinary losses stop at zero, so a losing streak won’t put you in debt.
              Forfeits can leave a negative balance. Ordinary losses won’t deepen it,
              and the badge clears when you recover to zero or above.
            </p>
          </div>
        </div>
      </section>
      <section className={`${lobbyCard} border-indigo-400/40`}>
        <h2 id="badge-heading" className="text-xl font-semibold text-indigo-300">Badges</h2>
        <p>
          The 1953 DMZ badge replaces your league badge until you reach zero.
          Badges never affect difficulty or matchmaking.
        </p>
        <table aria-labelledby="badge-heading" className="w-full table-fixed border-collapse text-left">
          <thead className="text-xs uppercase tracking-wide text-slate-400">
            <tr>
              <th scope="col" className="w-1/3 pb-3 pr-3">Badge</th>
              <th scope="col" className="pb-3">What it means</th>
            </tr>
          </thead>
          <tbody>
            {badgeRows.map(({ name, description }) => {
              const current = name === activeBadge;
              return (
                <tr
                  key={name}
                  className={`border-t border-slate-700/80 ${current ? 'bg-emerald-400/10' : ''}`}
                >
                  <th scope="row" className="py-3 pr-3">
                    <span className={`inline-block max-w-full break-words rounded-xl border px-2 py-1 text-xs ${getLeagueBadgeStyle(name)}`}>
                      {current ? league : name}
                    </span>
                    {current && <span className="mt-1 block text-xs text-emerald-300">Your badge</span>}
                  </th>
                  <td className="py-3">{description}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </div>
  );
}
