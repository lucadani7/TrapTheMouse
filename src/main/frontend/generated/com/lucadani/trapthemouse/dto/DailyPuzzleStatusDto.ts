import type Difficulty_1 from "../model/Difficulty.js";
interface DailyPuzzleStatusDto {
    utcDate: string;
    dayLabel: string;
    isWeekendChallenge: boolean;
    difficulty: Difficulty_1;
    baseAiReward: number;
    waveOpen: boolean;
    activeOrNextWaveLabel: string;
    secondsUntilTransition: number;
    alreadyAttemptedToday: boolean;
    solvedToday: boolean;
    todayMoves?: number;
    currentDailyStreak: number;
    bestDailyStreak: number;
    eligibleForDmzPardon: boolean;
}
export default DailyPuzzleStatusDto;
