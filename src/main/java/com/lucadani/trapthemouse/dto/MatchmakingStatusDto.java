package com.lucadani.trapthemouse.dto;

import com.lucadani.trapthemouse.domain.PlayerRole;
import org.jspecify.annotations.NonNull;
import org.jspecify.annotations.Nullable;

public record MatchmakingStatusDto(
    @NonNull String status,
    @Nullable GameStateDto gameState,
    @Nullable PlayerRole assignedRole
) {
    public static MatchmakingStatusDto searching() {
        return new MatchmakingStatusDto("SEARCHING", null, null);
    }

    public static MatchmakingStatusDto matched(GameStateDto gameState, PlayerRole assignedRole) {
        return new MatchmakingStatusDto("MATCHED", gameState, assignedRole);
    }
}
