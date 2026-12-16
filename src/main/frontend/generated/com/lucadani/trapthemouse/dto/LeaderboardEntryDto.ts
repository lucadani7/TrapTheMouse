interface LeaderboardEntryDto {
    rank: number;
    userId?: string;
    displayName?: string;
    avatarUrl?: string;
    pvpWins: number;
    pvpPlayed: number;
    bestStreak: number;
    pvpRating: number;
    league?: string;
}
export default LeaderboardEntryDto;
