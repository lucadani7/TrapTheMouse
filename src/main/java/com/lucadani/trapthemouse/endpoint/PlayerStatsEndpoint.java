package com.lucadani.trapthemouse.endpoint;

import com.lucadani.trapthemouse.dto.DailyLeaderboardEntryDto;
import com.lucadani.trapthemouse.dto.LeaderboardEntryDto;
import com.lucadani.trapthemouse.dto.UserStatsDto;
import com.lucadani.trapthemouse.security.AuthenticatedPlayerContext;
import com.lucadani.trapthemouse.service.PlayerStatsService;
import com.vaadin.flow.server.auth.AnonymousAllowed;
import com.vaadin.hilla.BrowserCallable;
import org.jspecify.annotations.NonNull;
import org.jspecify.annotations.Nullable;

import java.util.List;
import java.util.Optional;

@BrowserCallable
@AnonymousAllowed
public class PlayerStatsEndpoint {

    private final PlayerStatsService statsService;

    public PlayerStatsEndpoint(PlayerStatsService statsService) {
        this.statsService = statsService;
    }

    @Nullable
    public UserStatsDto getMyAccountStats(@Nullable String displayName, @Nullable String avatarUrl) {
        Optional<AuthenticatedPlayerContext.ClerkUserInfo> current = AuthenticatedPlayerContext.currentUser();
        return current.map(user -> statsService.getOrCreateProfile(user, displayName, avatarUrl)).orElse(null);
    }

    @NonNull
    public List<@NonNull LeaderboardEntryDto> getGlobalLeaderboard() {
        return statsService.getTopLeaderboard(10);
    }

    @NonNull
    public List<@NonNull DailyLeaderboardEntryDto> getDailyPuzzleLeaderboard() {
        return statsService.getTodayDailyLeaderboard(10);
    }
}
