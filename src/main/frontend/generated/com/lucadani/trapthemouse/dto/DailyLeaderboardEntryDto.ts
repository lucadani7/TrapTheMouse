interface DailyLeaderboardEntryDto {
    rank: number;
    userId: string;
    displayName: string;
    avatarUrl?: string;
    movesCount: number;
    dailyStreak: number;
    league: string;
}
export default DailyLeaderboardEntryDto;
