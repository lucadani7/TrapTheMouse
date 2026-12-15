package com.lucadani.trapthemouse.service;

import com.lucadani.trapthemouse.domain.GameMode;
import com.lucadani.trapthemouse.domain.PlayerRole;
import com.lucadani.trapthemouse.dto.GameStateDto;
import com.lucadani.trapthemouse.model.Difficulty;
import com.lucadani.trapthemouse.model.GameStatus;
import com.lucadani.trapthemouse.model.HexBoard;
import com.lucadani.trapthemouse.model.HexCoord;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Sinks;

import java.time.Instant;
import java.util.UUID;

public class GameSession {
    private final String gameId;
    private final GameMode mode;
    private final Difficulty difficulty;
    private final HexBoard board;
    private final Sinks.Many<GameStateDto> stateSink;
    private volatile Instant lastActivity = Instant.now();

    private PlayerRole currentTurn;
    private GameStatus status;
    private HexCoord lastMouseMove;
    private int movesCount;
    private String trapperPlayerId;
    private String mousePlayerId;

    public GameSession(GameMode mode, Difficulty difficulty, HexBoard board, String creatorId, PlayerRole creatorRole) {
        this.gameId = UUID.randomUUID().toString();
        this.mode = mode;
        this.difficulty = difficulty;
        this.board = board;
        this.status = GameStatus.IN_PROGRESS;
        this.currentTurn = PlayerRole.TRAPPER;
        this.stateSink = Sinks.many().replay().latest();
        if (creatorRole == PlayerRole.TRAPPER) {
            this.trapperPlayerId = creatorId;
            if (mode == GameMode.PLAYER_VS_AI) {
                this.mousePlayerId = "AI_BOT";
            }
        } else {
            this.mousePlayerId = creatorId;
            if (mode == GameMode.PLAYER_VS_AI) {
                this.trapperPlayerId = "AI_BOT";
            }
        }
    }

    public boolean isReadyToStart() {
        return trapperPlayerId != null && mousePlayerId != null;
    }

    public boolean joinSecondPlayer(String playerId) {
        if (mode != GameMode.MULTIPLAYER || isReadyToStart() || playerId == null) {
            return false;
        }
        if (playerId.equals(trapperPlayerId) || playerId.equals(mousePlayerId)) {
            return false;
        }
        if (trapperPlayerId == null) {
            trapperPlayerId = playerId;
        } else {
            mousePlayerId = playerId;
        }
        return true;
    }

    public void switchTurn() {
        this.currentTurn = (this.currentTurn == PlayerRole.TRAPPER) ? PlayerRole.MOUSE : PlayerRole.TRAPPER;
    }

    public void incrementMoves() {
        this.movesCount++;
    }

    public GameStateDto toDto() {
        return GameStateDto.from(gameId, mode, currentTurn, isReadyToStart(), board, difficulty, status, lastMouseMove, movesCount);
    }

    public void emitCurrentState() {
        stateSink.tryEmitNext(toDto());
    }

    public Flux<GameStateDto> stateStream() {
        return stateSink.asFlux();
    }

    public String getGameId() {
        return gameId;
    }

    public GameMode getMode() {
        return mode;
    }

    public Difficulty getDifficulty() {
        return difficulty;
    }

    public HexBoard getBoard() {
        return board;
    }

    public PlayerRole getCurrentTurn() {
        return currentTurn;

    }
    public GameStatus getStatus() {
        return status;
    }

    public void setStatus(GameStatus status) {
        this.status = status;
    }

    public HexCoord getLastMouseMove() {
        return lastMouseMove;
    }

    public void setLastMouseMove(HexCoord lastMouseMove) {
        this.lastMouseMove = lastMouseMove;
    }

    public int getMovesCount() {
        return movesCount;
    }

    public String getTrapperPlayerId() {
        return trapperPlayerId;
    }

    public String getMousePlayerId() {
        return mousePlayerId;
    }

    public void touch() {
        this.lastActivity = Instant.now();
    }

    public Instant getLastActivity() {
        return lastActivity;
    }
}