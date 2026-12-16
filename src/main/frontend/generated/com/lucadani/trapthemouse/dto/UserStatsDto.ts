import type DifficultyStatDto_1 from "./DifficultyStatDto.js";
interface UserStatsDto {
    userId?: string;
    displayName?: string;
    avatarUrl?: string;
    currentStreak: number;
    bestStreak: number;
    totalWins: number;
    totalPlayed: number;
    pvpRating: number;
    aiScore: number;
    pvpWins: number;
    pvpPlayed: number;
    league?: string;
    byDifficulty?: Array<DifficultyStatDto_1 | undefined>;
}
export default UserStatsDto;
