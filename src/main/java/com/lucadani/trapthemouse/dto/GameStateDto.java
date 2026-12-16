package com.lucadani.trapthemouse.dto;

import com.lucadani.trapthemouse.domain.GameMode;
import com.lucadani.trapthemouse.domain.PlayerRole;
import com.lucadani.trapthemouse.model.Difficulty;
import com.lucadani.trapthemouse.model.GameStatus;
import com.lucadani.trapthemouse.model.HexBoard;
import com.lucadani.trapthemouse.model.HexCoord;
import org.jspecify.annotations.Nullable;

import java.util.List;

public record GameStateDto(
    String gameId,
    GameMode mode,
    PlayerRole currentTurn,
    boolean readyToStart,
    int boardSize,
    Difficulty difficulty,
    GameStatus status,
    HexCoord mousePos,
    HexCoord lastMouseMove,
    int movesCount,
    List<CellDto> cells,
    @Nullable Long turnDeadlineEpochMs,
    int turnDurationSeconds,
    @Nullable Long matchDeadlineEpochMs,
    int matchDurationSeconds,
    @Nullable String endReason,
    int roundNumber,
    int player1SeriesWins,
    int player2SeriesWins,
    @Nullable String player1Id,
    @Nullable String player2Id,
    @Nullable String trapperPlayerId,
    @Nullable String mousePlayerId,
    @Nullable String forfeitedByPlayerId,
    int player1PvpDelta,
    int player2PvpDelta,
    @Nullable String specialOutcomeTag,
    @Nullable String round3DiceSummary,
    int dailyAiReward,
    int dailyDmzPardonDelta,
    int dailyStreakCount
) {
    public static GameStateDto from(
        String gameId,
        GameMode mode,
        PlayerRole currentTurn,
        boolean readyToStart,
        HexBoard board,
        Difficulty difficulty,
        GameStatus status,
        HexCoord lastMouseMove,
        int movesCount,
        @Nullable Long turnDeadlineEpochMs,
        int turnDurationSeconds,
        @Nullable Long matchDeadlineEpochMs,
        int matchDurationSeconds,
        @Nullable String endReason,
        int roundNumber,
        int player1SeriesWins,
        int player2SeriesWins,
        @Nullable String player1Id,
        @Nullable String player2Id,
        @Nullable String trapperPlayerId,
        @Nullable String mousePlayerId,
        @Nullable String forfeitedByPlayerId,
        int player1PvpDelta,
        int player2PvpDelta,
        @Nullable String specialOutcomeTag,
        @Nullable String round3DiceSummary,
        int dailyAiReward,
        int dailyDmzPardonDelta,
        int dailyStreakCount
    ) {
        List<CellDto> cellDtos = board.getGrid().stream()
            .map(c -> new CellDto(c.coord().row(), c.coord().col(), c.value()))
            .toList();
        return new GameStateDto(
            gameId,
            mode,
            currentTurn,
            readyToStart,
            board.getSize(),
            difficulty,
            status,
            board.getMousePos(),
            lastMouseMove,
            movesCount,
            cellDtos,
            turnDeadlineEpochMs,
            turnDurationSeconds,
            matchDeadlineEpochMs,
            matchDurationSeconds,
            endReason,
            roundNumber,
            player1SeriesWins,
            player2SeriesWins,
            player1Id,
            player2Id,
            trapperPlayerId,
            mousePlayerId,
            forfeitedByPlayerId,
            player1PvpDelta,
            player2PvpDelta,
            specialOutcomeTag,
            round3DiceSummary,
            dailyAiReward,
            dailyDmzPardonDelta,
            dailyStreakCount
        );
    }
}
