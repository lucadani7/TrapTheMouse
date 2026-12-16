package com.lucadani.trapthemouse.service;

import com.lucadani.trapthemouse.dto.DailyLeaderboardEntryDto;
import com.lucadani.trapthemouse.dto.DailyPuzzleStatusDto;
import com.lucadani.trapthemouse.dto.DifficultyStatDto;
import com.lucadani.trapthemouse.dto.LeaderboardEntryDto;
import com.lucadani.trapthemouse.dto.UserStatsDto;
import com.lucadani.trapthemouse.model.Difficulty;
import com.lucadani.trapthemouse.persistence.DifficultyStatEmbeddable;
import com.lucadani.trapthemouse.persistence.PlayerProfileEntity;
import com.lucadani.trapthemouse.persistence.PlayerProfileRepository;
import com.lucadani.trapthemouse.security.AuthenticatedPlayerContext;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.*;
import java.time.format.TextStyle;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;

@Service
public class PlayerStatsService {

    private final PlayerProfileRepository repository;

    public PlayerStatsService(PlayerProfileRepository repository) {
        this.repository = repository;
    }

    public static boolean isWeekendChallenge(LocalDate utcDate) {
        DayOfWeek dow = utcDate.getDayOfWeek();
        return dow == DayOfWeek.SATURDAY || dow == DayOfWeek.SUNDAY;
    }

    public static Difficulty dailyDifficultyForDate(LocalDate utcDate) {
        return isWeekendChallenge(utcDate) ? Difficulty.HARD : Difficulty.MEDIUM;
    }

    @Transactional(readOnly = true)
    public DailyPuzzleStatusDto getDailyPuzzleStatus(
        AuthenticatedPlayerContext.ClerkUserInfo user,
        boolean inMemoryAttemptedToday
    ) {
        ZonedDateTime nowUtc = ZonedDateTime.now(ZoneOffset.UTC);
        LocalDate today = nowUtc.toLocalDate();
        String todayStr = today.toString();
        boolean weekend = isWeekendChallenge(today);
        Difficulty diff = dailyDifficultyForDate(today);
        int baseReward = weekend ? 50 : 15;

        int hour = nowUtc.getHour();
        boolean waveOpen = (hour == 3 || hour == 12 || hour == 21);
        String waveLabel;
        ZonedDateTime nextTransition;

        if (waveOpen) {
            waveLabel = String.format("WAVE OPEN (%02d:00–%02d:00 UTC)", hour, (hour + 1) % 24);
            nextTransition = nowUtc.truncatedTo(ChronoUnit.HOURS).plusHours(1);
        } else if (hour < 3) {
            waveLabel = "Wave 1 at 03:00 UTC";
            nextTransition = today.atTime(3, 0).atZone(ZoneOffset.UTC);
        } else if (hour < 12) {
            waveLabel = "Wave 2 at 12:00 UTC";
            nextTransition = today.atTime(12, 0).atZone(ZoneOffset.UTC);
        } else if (hour < 21) {
            waveLabel = "Wave 3 at 21:00 UTC";
            nextTransition = today.atTime(21, 0).atZone(ZoneOffset.UTC);
        } else {
            waveLabel = "Next Wave 1 at 03:00 UTC";
            nextTransition = today.plusDays(1).atTime(3, 0).atZone(ZoneOffset.UTC);
        }

        long secondsUntil = Math.max(0L, Duration.between(nowUtc, nextTransition).getSeconds());

        PlayerProfileEntity entity = (user != null)
            ? repository.findById(user.userId()).orElse(null)
            : null;

        boolean attemptedToday = inMemoryAttemptedToday || (entity != null && todayStr.equals(entity.getLastDailyAttemptedDate()));
        boolean solvedToday = entity != null && todayStr.equals(entity.getLastDailySolvedDate());
        Integer todayMoves = solvedToday ? entity.getLastDailySolvedMoves() : null;
        int curStreak = entity != null ? entity.getDailyPuzzleStreak() : 0;
        int bestDaily = entity != null ? entity.getBestDailyPuzzleStreak() : 0;
        boolean dmzEligible = entity != null && entity.getPvpRating() < 0;
        String dayLabel = today.getDayOfWeek().getDisplayName(TextStyle.FULL, Locale.ENGLISH);

        return new DailyPuzzleStatusDto(
            todayStr,
            dayLabel,
            weekend,
            diff,
            baseReward,
            waveOpen,
            waveLabel,
            secondsUntil,
            attemptedToday,
            solvedToday,
            todayMoves,
            curStreak,
            bestDaily,
            dmzEligible
        );
    }

    @Transactional
    public void markDailyPuzzleAttempted(AuthenticatedPlayerContext.ClerkUserInfo user, String utcDateStr) {
        if (user == null) return;
        PlayerProfileEntity entity = loadOrCreate(user);
        if (entity != null) {
            entity.markDailyPuzzleStarted(utcDateStr);
            repository.save(entity);
        }
    }

    @Transactional
    public PlayerProfileEntity.DailyRewardOutcome recordDailyPuzzleResult(
        AuthenticatedPlayerContext.ClerkUserInfo user,
        String utcDateStr,
        String yesterdayUtcStr,
        Difficulty difficulty,
        boolean won,
        int movesCount
    ) {
        if (user == null) {
            return new PlayerProfileEntity.DailyRewardOutcome(0, 0, 0);
        }
        PlayerProfileEntity entity = loadOrCreate(user);
        if (entity == null) {
            return new PlayerProfileEntity.DailyRewardOutcome(0, 0, 0);
        }
        var outcome = entity.recordDailyPuzzleOutcome(utcDateStr, yesterdayUtcStr, difficulty, won, movesCount);
        repository.save(entity);
        return outcome;
    }

    @Transactional(readOnly = true)
    public List<DailyLeaderboardEntryDto> getTodayDailyLeaderboard(int limit) {
        String todayStr = LocalDate.now(ZoneOffset.UTC).toString();
        List<PlayerProfileEntity> solvedToday = repository.findAll().stream()
            .filter(p -> todayStr.equals(p.getLastDailySolvedDate()) && p.getLastDailySolvedMoves() != null)
            .sorted(
                Comparator.comparingInt((PlayerProfileEntity p) -> p.getLastDailySolvedMoves())
                    .thenComparing(p -> p.getLastDailySolvedAt() != null ? p.getLastDailySolvedAt() : Instant.MAX)
            )
            .limit(limit)
            .toList();

        List<DailyLeaderboardEntryDto> result = new ArrayList<>();
        int rank = 1;
        for (PlayerProfileEntity p : solvedToday) {
            result.add(new DailyLeaderboardEntryDto(
                rank++,
                p.getClerkUserId(),
                p.getDisplayName(),
                p.getAvatarUrl(),
                p.getLastDailySolvedMoves(),
                p.getDailyPuzzleStreak(),
                p.getLeague()
            ));
        }
        return result;
    }

    @Transactional(readOnly = true)
    public int getCurrentPvpRating(String clerkUserId) {
        if (clerkUserId == null || clerkUserId.isBlank()) {
            return 0;
        }
        return repository.findById(clerkUserId)
            .map(PlayerProfileEntity::getPvpRating)
            .orElse(0);
    }

    @Transactional
    public UserStatsDto getOrCreateProfile(AuthenticatedPlayerContext.ClerkUserInfo user, String fallbackName, String fallbackAvatar) {
        String effectiveName = (fallbackName != null && !fallbackName.isBlank()) ? fallbackName : user.displayName();
        String effectiveAvatar = (fallbackAvatar != null && !fallbackAvatar.isBlank()) ? fallbackAvatar : user.avatarUrl();

        PlayerProfileEntity entity = repository.findById(user.userId())
            .orElseGet(() -> new PlayerProfileEntity(user.userId(), effectiveName, effectiveAvatar));

        entity.setDisplayName(effectiveName);
        entity.setAvatarUrl(effectiveAvatar);
        PlayerProfileEntity saved = repository.save(entity);
        return toDto(saved);
    }

    @Transactional
    public void recordTrainingMatch(String clerkUserId, String displayName, String avatarUrl, Difficulty difficulty, boolean won, int movesCount) {
        if (clerkUserId == null || clerkUserId.isBlank()) {
            return;
        }
        PlayerProfileEntity entity = repository.findById(clerkUserId)
            .orElseGet(() -> new PlayerProfileEntity(clerkUserId, displayName, avatarUrl));
        entity.setDisplayName(displayName);
        entity.setAvatarUrl(avatarUrl);
        entity.recordTrainingMatch(difficulty, won, movesCount);
        repository.save(entity);
    }

    @Transactional
    public void recordMultiplayerMatch(
        AuthenticatedPlayerContext.ClerkUserInfo trapperAcc,
        AuthenticatedPlayerContext.ClerkUserInfo mouseAcc,
        Difficulty difficulty,
        boolean trapperWon,
        int movesCount,
        String forfeitedUserId
    ) {
        PlayerProfileEntity trapperEntity = loadOrCreate(trapperAcc);
        PlayerProfileEntity mouseEntity = loadOrCreate(mouseAcc);

        int trapperPrevRating = trapperEntity != null ? trapperEntity.getPvpRating() : 0;
        int mousePrevRating = mouseEntity != null ? mouseEntity.getPvpRating() : 0;

        if (trapperEntity != null) {
            if (forfeitedUserId != null && forfeitedUserId.equals(trapperEntity.getClerkUserId())) {
                trapperEntity.recordMultiplayerForfeit(difficulty, movesCount);
            } else {
                trapperEntity.recordMultiplayerMatch(difficulty, trapperWon, movesCount, mousePrevRating);
            }
            repository.save(trapperEntity);
        }

        if (mouseEntity != null) {
            if (forfeitedUserId != null && forfeitedUserId.equals(mouseEntity.getClerkUserId())) {
                mouseEntity.recordMultiplayerForfeit(difficulty, movesCount);
            } else {
                mouseEntity.recordMultiplayerMatch(difficulty, !trapperWon, movesCount, trapperPrevRating);
            }
            repository.save(mouseEntity);
        }
    }

    private PlayerProfileEntity loadOrCreate(AuthenticatedPlayerContext.ClerkUserInfo acc) {
        if (acc == null || acc.userId() == null || acc.userId().isBlank()) {
            return null;
        }
        PlayerProfileEntity entity = repository.findById(acc.userId())
            .orElseGet(() -> new PlayerProfileEntity(acc.userId(), acc.displayName(), acc.avatarUrl()));
        entity.setDisplayName(acc.displayName());
        entity.setAvatarUrl(acc.avatarUrl());
        return entity;
    }

    @Transactional(readOnly = true)
    public List<LeaderboardEntryDto> getTopLeaderboard(int limit) {
        List<PlayerProfileEntity> all = repository.findAll();
        all.sort(
            Comparator.comparingInt(PlayerProfileEntity::getPvpRating).reversed()
                .thenComparing(Comparator.comparingInt(PlayerProfileEntity::getPvpWins).reversed())
        );

        List<LeaderboardEntryDto> result = new ArrayList<>();
        int rank = 1;
        for (PlayerProfileEntity p : all) {
            if (p.getPvpPlayed() == 0) continue;
            result.add(new LeaderboardEntryDto(
                rank++,
                p.getClerkUserId(),
                p.getDisplayName(),
                p.getAvatarUrl(),
                p.getPvpWins(),
                p.getPvpPlayed(),
                p.getBestStreak(),
                p.getPvpRating(),
                p.getLeague()
            ));
            if (result.size() >= limit) break;
        }
        return result;
    }

    private UserStatsDto toDto(PlayerProfileEntity entity) {
        List<DifficultyStatDto> list = new ArrayList<>();
        for (Difficulty d : Difficulty.values()) {
            DifficultyStatEmbeddable stat = entity.getStats().getOrDefault(d, new DifficultyStatEmbeddable());
            list.add(new DifficultyStatDto(d, stat.getPlayed(), stat.getWon(), stat.getBestMoves()));
        }
        return new UserStatsDto(
            entity.getClerkUserId(),
            entity.getDisplayName(),
            entity.getAvatarUrl(),
            entity.getCurrentStreak(),
            entity.getBestStreak(),
            entity.getTotalWins(),
            entity.getTotalPlayed(),
            entity.getPvpRating(),
            entity.getAiScore(),
            entity.getPvpWins(),
            entity.getPvpPlayed(),
            entity.getLeague(),
            list
        );
    }
}
