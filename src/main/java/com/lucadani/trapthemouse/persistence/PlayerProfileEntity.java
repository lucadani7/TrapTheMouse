package com.lucadani.trapthemouse.persistence;

import com.lucadani.trapthemouse.model.Difficulty;
import jakarta.persistence.*;

import java.time.Instant;
import java.util.EnumMap;
import java.util.Map;

@Entity
@Table(name = "player_profiles")
public class PlayerProfileEntity {

    public static final int FORFEIT_1953_PENALTY = 1953;

    public record DailyRewardOutcome(int aiBonusEarned, int dmzPardonPvpDelta, int newDailyStreak) {}

    @Id
    @Column(name = "clerk_user_id", nullable = false, length = 128)
    private String clerkUserId;

    @Column(name = "display_name", nullable = false, length = 100)
    private String displayName;

    @Column(name = "avatar_url", length = 512)
    private String avatarUrl;

    @Column(name = "current_streak", nullable = false)
    private int currentStreak;

    @Column(name = "best_streak", nullable = false)
    private int bestStreak;

    @Column(name = "pvp_rating", nullable = false)
    private int pvpRating = 0;

    @Column(name = "ai_score", nullable = false)
    private int aiScore = 0;

    @Column(name = "pvp_wins", nullable = false)
    private int pvpWins = 0;

    @Column(name = "pvp_played", nullable = false)
    private int pvpPlayed = 0;

    @Column(name = "dmz_forfeit_count", nullable = false)
    private int dmzForfeitCount = 0;

    @Column(name = "daily_puzzle_streak", nullable = false)
    private int dailyPuzzleStreak = 0;

    @Column(name = "best_daily_puzzle_streak", nullable = false)
    private int bestDailyPuzzleStreak = 0;

    @Column(name = "last_daily_attempted_date", length = 16)
    private String lastDailyAttemptedDate;

    @Column(name = "last_daily_solved_date", length = 16)
    private String lastDailySolvedDate;

    @Column(name = "last_daily_solved_moves")
    private Integer lastDailySolvedMoves;

    @Column(name = "last_daily_solved_at")
    private Instant lastDailySolvedAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "player_difficulty_stats", joinColumns = @JoinColumn(name = "clerk_user_id"))
    @MapKeyEnumerated(EnumType.STRING)
    @MapKeyColumn(name = "difficulty")
    private Map<Difficulty, DifficultyStatEmbeddable> stats = new EnumMap<>(Difficulty.class);

    protected PlayerProfileEntity() {
    }

    public PlayerProfileEntity(String clerkUserId, String displayName, String avatarUrl) {
        this.clerkUserId = clerkUserId;
        this.displayName = (displayName != null && !displayName.isBlank()) ? displayName : "Player";
        this.avatarUrl = avatarUrl;
        this.pvpRating = 0;
        this.aiScore = 0;
        this.dmzForfeitCount = 0;
        this.updatedAt = Instant.now();
    }

    public String getClerkUserId() { return clerkUserId; }
    public String getDisplayName() { return displayName; }

    public void setDisplayName(String displayName) {
        if (displayName != null && !displayName.isBlank()) {
            this.displayName = displayName;
        }
    }

    public String getAvatarUrl() { return avatarUrl; }

    public void setAvatarUrl(String avatarUrl) {
        if (avatarUrl != null && !avatarUrl.isBlank()) {
            this.avatarUrl = avatarUrl;
        }
    }

    public int getCurrentStreak() { return currentStreak; }
    public int getBestStreak() { return bestStreak; }
    public int getPvpRating() { return pvpRating; }
    public int getAiScore() { return Math.max(0, aiScore); }
    public int getPvpWins() { return pvpWins; }
    public int getPvpPlayed() { return pvpPlayed; }
    public int getDmzForfeitCount() { return dmzForfeitCount; }
    public int getDailyPuzzleStreak() { return dailyPuzzleStreak; }
    public int getBestDailyPuzzleStreak() { return bestDailyPuzzleStreak; }
    public String getLastDailyAttemptedDate() { return lastDailyAttemptedDate; }
    public String getLastDailySolvedDate() { return lastDailySolvedDate; }
    public Integer getLastDailySolvedMoves() { return lastDailySolvedMoves; }
    public Instant getLastDailySolvedAt() { return lastDailySolvedAt; }

    public String getLeague() {
        return leagueForRating(this.pvpRating, this.dmzForfeitCount);
    }

    public static String leagueForRating(int rating, int forfeitCount) {
        if (rating < 0) {
            return forfeitCount > 1 ? "1953 DMZ (×" + forfeitCount + ")" : "1953 DMZ";
        }
        if (rating >= 600) return "Master Trapper";
        if (rating >= 300) return "Gold";
        if (rating >= 100) return "Silver";
        return "Bronze";
    }

    public Map<Difficulty, DifficultyStatEmbeddable> getStats() {
        return stats;
    }

    public void markDailyPuzzleStarted(String utcDateStr) {
        this.lastDailyAttemptedDate = utcDateStr;
        this.updatedAt = Instant.now();
    }

    public DailyRewardOutcome recordDailyPuzzleOutcome(
        String utcDateStr,
        String yesterdayUtcStr,
        Difficulty difficulty,
        boolean won,
        int movesCount
    ) {
        this.lastDailyAttemptedDate = utcDateStr;
        if (!won) {
            this.dailyPuzzleStreak = 0;
            this.updatedAt = Instant.now();
            return new DailyRewardOutcome(0, 0, 0);
        }

        if (yesterdayUtcStr.equals(this.lastDailySolvedDate)) {
            this.dailyPuzzleStreak += 1;
        } else if (!utcDateStr.equals(this.lastDailySolvedDate)) {
            this.dailyPuzzleStreak = 1;
        }

        this.bestDailyPuzzleStreak = Math.max(this.bestDailyPuzzleStreak, this.dailyPuzzleStreak);
        this.lastDailySolvedDate = utcDateStr;
        this.lastDailySolvedMoves = movesCount;
        this.lastDailySolvedAt = Instant.now();

        int baseBonus = (difficulty == Difficulty.HARD) ? 50 : 15;
        double streakMult = Math.min(2.0, 1.0 + (Math.max(0, this.dailyPuzzleStreak - 1) * 0.1));
        int aiBonus = (int) Math.round(baseBonus * streakMult);
        this.aiScore = Math.max(0, this.aiScore + aiBonus);

        int dmzPardonDelta = 0;
        if (this.pvpRating < 0 && this.dailyPuzzleStreak > 0 && this.dailyPuzzleStreak % 3 == 0) {
            int prevRating = this.pvpRating;
            this.pvpRating = Math.min(0, prevRating + 100);
            dmzPardonDelta = this.pvpRating - prevRating;
        }

        this.updatedAt = Instant.now();
        return new DailyRewardOutcome(aiBonus, dmzPardonDelta, this.dailyPuzzleStreak);
    }

    public void recordTrainingMatch(Difficulty difficulty, boolean won, int movesCount) {
        updateDifficultyStats(difficulty, won, movesCount);
        if (won) {
            int bonus = switch (difficulty) {
                case AMATEUR -> 5;
                case EASY -> 10;
                case MEDIUM -> 15;
                case HARD -> 25;
                case LEGENDARY -> 35;
            };
            this.aiScore = Math.max(0, this.aiScore + bonus);
        }
        this.updatedAt = Instant.now();
    }

    public static int baseWinPointsForDifficulty(Difficulty difficulty) {
        if (difficulty == null) return 25;
        return switch (difficulty) {
            case AMATEUR -> 10;
            case EASY -> 15;
            case MEDIUM -> 25;
            case HARD -> 40;
            case LEGENDARY -> 65;
        };
    }

    public static int baseLossPointsForDifficulty(Difficulty difficulty) {
        if (difficulty == null) return 12;
        return switch (difficulty) {
            case AMATEUR -> 5;
            case EASY -> 8;
            case MEDIUM -> 12;
            case HARD -> 20;
            case LEGENDARY -> 30;
        };
    }

    public static double dmzRedemptionMultiplier(int opponentPvpRating) {
        if (opponentPvpRating >= 600) return 3.0;
        if (opponentPvpRating >= 300) return 1.5;
        if (opponentPvpRating >= 100) return 1.25;
        return 1.0;
    }

    public int recordMultiplayerMatch(Difficulty difficulty, boolean won, int movesCount, int opponentPvpRating) {
        updateDifficultyStats(difficulty, won, movesCount);
        this.pvpPlayed += 1;
        int prevRating = this.pvpRating;

        if (won) {
            this.pvpWins += 1;
            int baseWin = baseWinPointsForDifficulty(difficulty);
            if (prevRating < 0) {
                double mult = dmzRedemptionMultiplier(opponentPvpRating);
                int earned = (int) Math.round(baseWin * mult);
                this.pvpRating = prevRating + earned;
            } else {
                int ratingDiffBonus = Math.max(-5, Math.min(15, (opponentPvpRating - prevRating) / 30));
                this.pvpRating = prevRating + Math.max(5, baseWin + ratingDiffBonus);
            }
        } else {
            if (prevRating < 0) {
                this.pvpRating = prevRating;
            } else {
                int lossPenalty = baseLossPointsForDifficulty(difficulty);
                this.pvpRating = Math.max(0, prevRating - lossPenalty);
            }
        }
        this.updatedAt = Instant.now();
        return this.pvpRating - prevRating;
    }

    public int recordMultiplayerForfeit(Difficulty difficulty, int movesCount) {
        updateDifficultyStats(difficulty, false, movesCount);
        this.pvpPlayed += 1;
        this.dmzForfeitCount += 1;
        int prevRating = this.pvpRating;
        this.pvpRating = prevRating - FORFEIT_1953_PENALTY;
        this.updatedAt = Instant.now();
        return this.pvpRating - prevRating;
    }

    private void updateDifficultyStats(Difficulty difficulty, boolean won, int movesCount) {
        DifficultyStatEmbeddable entry = stats.computeIfAbsent(difficulty, d -> new DifficultyStatEmbeddable());
        entry.setPlayed(entry.getPlayed() + 1);
        if (won) {
            entry.setWon(entry.getWon() + 1);
            this.currentStreak += 1;
            this.bestStreak = Math.max(this.bestStreak, this.currentStreak);
            if (entry.getBestMoves() == null || movesCount < entry.getBestMoves()) {
                entry.setBestMoves(movesCount);
            }
        } else {
            this.currentStreak = 0;
        }
    }

    public int getTotalWins() {
        return stats.values().stream().mapToInt(DifficultyStatEmbeddable::getWon).sum();
    }

    public int getTotalPlayed() {
        return stats.values().stream().mapToInt(DifficultyStatEmbeddable::getPlayed).sum();
    }
}
