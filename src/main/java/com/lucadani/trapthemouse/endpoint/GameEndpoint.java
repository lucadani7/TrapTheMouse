package com.lucadani.trapthemouse.endpoint;

import com.lucadani.trapthemouse.domain.PlayerRole;
import com.lucadani.trapthemouse.dto.GameStateDto;
import com.lucadani.trapthemouse.model.Difficulty;
import com.lucadani.trapthemouse.service.GameService;
import com.vaadin.flow.server.auth.AnonymousAllowed;
import com.vaadin.hilla.BrowserCallable;
import org.jspecify.annotations.NonNull;
import reactor.core.publisher.Flux;

@BrowserCallable
@AnonymousAllowed
public class GameEndpoint {

    private final GameService gameService;

    public GameEndpoint(GameService gameService) {
        this.gameService = gameService;
    }

    @NonNull
    public GameStateDto startSinglePlayerGame(@NonNull Difficulty difficulty, @NonNull String playerId) {
        return gameService.startSinglePlayerGame(difficulty, playerId);
    }

    @NonNull
    public GameStateDto createMultiplayerGame(@NonNull Difficulty difficulty, @NonNull String creatorId, @NonNull PlayerRole creatorRole) {
        return gameService.createMultiplayerGame(difficulty, creatorId, creatorRole);
    }

    @NonNull
    public GameStateDto joinMultiplayerGame(@NonNull String gameId, @NonNull String playerId) {
        return gameService.joinMultiplayerGame(gameId, playerId);
    }

    @NonNull
    public GameStateDto getGameState(@NonNull String gameId) {
        return gameService.getGameState(gameId);
    }

    @NonNull
    public GameStateDto makeMove(@NonNull String gameId, @NonNull String playerId, int row, int col) {
        return gameService.makeMove(gameId, playerId, row, col);
    }

    public Flux<@NonNull GameStateDto> subscribeToGame(@NonNull String gameId) {
        return gameService.subscribeToGame(gameId);
    }
}