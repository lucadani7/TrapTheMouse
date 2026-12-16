package com.lucadani.trapthemouse.service;

import com.lucadani.trapthemouse.domain.GameMode;
import com.lucadani.trapthemouse.domain.PlayerRole;
import com.lucadani.trapthemouse.dto.CellDto;
import com.lucadani.trapthemouse.dto.GameStateDto;
import com.lucadani.trapthemouse.model.CellState;
import com.lucadani.trapthemouse.model.Difficulty;
import com.lucadani.trapthemouse.model.GameStatus;
import com.lucadani.trapthemouse.model.HexCoord;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import reactor.core.Disposable;

import java.util.Arrays;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;

import static org.junit.jupiter.api.Assertions.*;

class GameServiceTest {

    private GameService gameService;

    @BeforeEach
    void setUp() {
        gameService = new GameService(new PlayerStatsService(null) {
            @Override
            public void recordTrainingMatch(String clerkUserId, String displayName, String avatarUrl, Difficulty difficulty, boolean won, int movesCount) {
                // No-op in unit tests
            }

            @Override
            public void recordMultiplayerMatch(
                com.lucadani.trapthemouse.security.AuthenticatedPlayerContext.ClerkUserInfo trapperAcc,
                com.lucadani.trapthemouse.security.AuthenticatedPlayerContext.ClerkUserInfo mouseAcc,
                Difficulty difficulty,
                boolean trapperWon,
                int movesCount,
                String forfeitedUserId
            ) {
                // No-op in unit tests
            }

            @Override
            public int getCurrentPvpRating(String clerkUserId) {
                return 0;
            }
        });
    }

    /**
     * Finds an empty cell not adjacent to the mouse (safe for placing a valid wall).
     */
    private HexCoord findSafeEmptyCell(GameStateDto state) {
        return state.cells().stream()
                .filter(c -> c.state() == CellState.EMPTY)
                .map(c -> new HexCoord(c.row(), c.col()))
                .filter(coord -> Math.abs(coord.row() - state.mousePos().row()) > 1
                        || Math.abs(coord.col() - state.mousePos().col()) > 1)
                .findFirst()
                .orElseThrow(() -> new IllegalStateException("No safe empty cell found on the board."));
    }

    /**
     * Finds an empty neighboring cell adjacent to the mouse using odd-r hexagonal coordinates.
     */
    private HexCoord findAdjacentEmptyCell(GameStateDto state) {
        HexCoord mouse = state.mousePos();
        int parity = mouse.row() & 1;
        int[][] oddRDirs = (parity == 0)
                ? new int[][]{{-1, -1}, {-1, 0}, {0, -1}, {0, 1}, {1, -1}, {1, 0}}
                : new int[][]{{-1, 0}, {-1, 1}, {0, -1}, {0, 1}, {1, 0}, {1, 1}};

        List<HexCoord> validNeighbors = Arrays.stream(oddRDirs).map(d -> new HexCoord(mouse.row() + d[0], mouse.col() + d[1])).toList();

        return state.cells().stream()
                .filter(c -> c.state() == CellState.EMPTY)
                .map(c -> new HexCoord(c.row(), c.col()))
                .filter(validNeighbors::contains)
                .findFirst()
                .orElseThrow(() -> new IllegalStateException("Mouse has no free adjacent cells."));
    }

    @Nested
    @DisplayName("PLAYER_VS_AI mode tests")
    class SinglePlayerTests {

        @Test
        @DisplayName("Starting a PLAYER_VS_AI game initializes the board and session state properly")
        void shouldStartSinglePlayerGameCorrectly() {
            GameStateDto state = gameService.startSinglePlayerGame(Difficulty.MEDIUM, "player-1");

            assertNotNull(state.gameId());
            assertEquals(GameMode.PLAYER_VS_AI, state.mode());
            assertEquals(Difficulty.MEDIUM, state.difficulty());
            assertEquals(PlayerRole.TRAPPER, state.currentTurn());
            assertTrue(state.readyToStart());
            assertEquals(GameStatus.IN_PROGRESS, state.status());
            assertEquals(0, state.movesCount());
            assertNull(state.lastMouseMove());
        }

        @Test
        @DisplayName("Placing a valid wall in PLAYER_VS_AI increments move count and triggers AI response")
        void shouldPlaceWallAndTriggerAiMove() {
            GameStateDto initialState = gameService.startSinglePlayerGame(Difficulty.EASY, "player-1");
            HexCoord wallTarget = findSafeEmptyCell(initialState);

            GameStateDto updatedState = gameService.makeMove(
                    initialState.gameId(),
                    "player-1",
                    wallTarget.row(),
                    wallTarget.col()
            );

            assertEquals(1, updatedState.movesCount());
            CellDto placedCell = updatedState.cells().stream()
                    .filter(c -> c.row() == wallTarget.row() && c.col() == wallTarget.col())
                    .findFirst()
                    .orElseThrow();
            assertEquals(CellState.WALL, placedCell.state());

            if (updatedState.status() == GameStatus.IN_PROGRESS) {
                assertNotNull(updatedState.lastMouseMove());
                assertEquals(updatedState.mousePos(), updatedState.lastMouseMove());
                assertNotEquals(initialState.mousePos(), updatedState.mousePos());
                assertEquals(PlayerRole.TRAPPER, updatedState.currentTurn());
            }
        }

        @Test
        @DisplayName("Rejects move attempts from an unauthorized player ID")
        void shouldRejectMoveFromUnauthorizedPlayer() {
            GameStateDto state = gameService.startSinglePlayerGame(Difficulty.MEDIUM, "player-1");
            HexCoord wallTarget = findSafeEmptyCell(state);
            assertThrows(IllegalStateException.class, () ->
                    gameService.makeMove(state.gameId(), "intruder-99", wallTarget.row(), wallTarget.col())
            );
        }
    }

    @Nested
    @DisplayName("MULTIPLAYER mode tests")
    class MultiplayerTests {

        @Test
        @DisplayName("Creating a MULTIPLAYER game waits for the second player and blocks premature moves")
        void shouldWaitForSecondPlayerBeforeAllowingMoves() {
            GameStateDto created = gameService.createMultiplayerGame(Difficulty.HARD, "alice", PlayerRole.TRAPPER);

            assertEquals(GameMode.MULTIPLAYER, created.mode());
            assertFalse(created.readyToStart());
            assertEquals(PlayerRole.TRAPPER, created.currentTurn());

            HexCoord target = findSafeEmptyCell(created);
            assertThrows(IllegalStateException.class, () ->
                    gameService.makeMove(created.gameId(), "alice", target.row(), target.col())
            );
        }

        @Test
        @DisplayName("Allows second player to join and rejects duplicate or third players")
        void shouldAllowSecondPlayerToJoinAndRejectThird() {
            GameStateDto created = gameService.createMultiplayerGame(Difficulty.MEDIUM, "alice", PlayerRole.TRAPPER);

            assertThrows(IllegalStateException.class, () ->
                    gameService.joinMultiplayerGame(created.gameId(), "alice")
            );

            GameStateDto readyState = gameService.joinMultiplayerGame(created.gameId(), "bob");
            assertTrue(readyState.readyToStart());

            assertThrows(IllegalStateException.class, () ->
                    gameService.joinMultiplayerGame(created.gameId(), "charlie")
            );
        }

        @Test
        @DisplayName("Alternates turns and enforces turn order between TRAPPER and MOUSE")
        void shouldAlternateTurnsAndEnforceTurnOrderInMultiplayer() {
            GameStateDto created = gameService.createMultiplayerGame(Difficulty.MEDIUM, "alice", PlayerRole.TRAPPER);
            GameStateDto ready = gameService.joinMultiplayerGame(created.gameId(), "bob");

            // Alice's turn (TRAPPER); Bob (MOUSE) cannot move yet
            HexCoord mouseStep = findAdjacentEmptyCell(ready);
            assertThrows(IllegalStateException.class, () ->
                    gameService.makeMove(ready.gameId(), "bob", mouseStep.row(), mouseStep.col())
            );

            // Alice places a valid wall
            HexCoord wallTarget = findSafeEmptyCell(ready);
            GameStateDto afterTrapperMove = gameService.makeMove(
                    ready.gameId(), "alice", wallTarget.row(), wallTarget.col()
            );

            assertEquals(1, afterTrapperMove.movesCount());
            assertEquals(PlayerRole.MOUSE, afterTrapperMove.currentTurn());

            // Bob's turn (MOUSE); Alice cannot move out of turn
            HexCoord anotherWall = findSafeEmptyCell(afterTrapperMove);
            assertThrows(IllegalStateException.class, () ->
                    gameService.makeMove(ready.gameId(), "alice", anotherWall.row(), anotherWall.col())
            );

            // Bob moves the mouse to an adjacent empty cell
            HexCoord validMouseMove = findAdjacentEmptyCell(afterTrapperMove);
            GameStateDto afterMouseMove = gameService.makeMove(
                    ready.gameId(), "bob", validMouseMove.row(), validMouseMove.col()
            );

            assertEquals(validMouseMove, afterMouseMove.mousePos());
            assertEquals(validMouseMove, afterMouseMove.lastMouseMove());
            if (afterMouseMove.status() == GameStatus.IN_PROGRESS) {
                assertEquals(PlayerRole.TRAPPER, afterMouseMove.currentTurn());
            }
        }

        @Test
        @DisplayName("An invalid move in MULTIPLAYER does not switch the current player's turn")
        void shouldNotSwitchTurnOnInvalidMove() {
            GameStateDto created = gameService.createMultiplayerGame(Difficulty.EASY, "alice", PlayerRole.TRAPPER);
            GameStateDto ready = gameService.joinMultiplayerGame(created.gameId(), "bob");

            // Alice tries to place a wall directly on top of the mouse (invalid move)
            HexCoord mousePos = ready.mousePos();
            GameStateDto afterInvalidWall = gameService.makeMove(ready.gameId(), "alice", mousePos.row(), mousePos.col());

            assertEquals(0, afterInvalidWall.movesCount());
            assertEquals(PlayerRole.TRAPPER, afterInvalidWall.currentTurn());
        }
    }

    @Nested
    @DisplayName("Reactive stream tests without reactor-test")
    class ReactiveStreamTests {

        @Test
        @DisplayName("Reactive stream emits initial state (replay latest) and subsequent updates during MULTIPLAYER")
        void shouldEmitGameStatesReactivelyDuringMultiplayerSession() {
            GameStateDto created = gameService.createMultiplayerGame(Difficulty.MEDIUM, "alice", PlayerRole.TRAPPER);
            String gameId = created.gameId();

            List<GameStateDto> emittedStates = new CopyOnWriteArrayList<>();
            Disposable subscription = gameService.subscribeToGame(gameId).subscribe(emittedStates::add);

            try {
                // 1. Initial replayed state emitted on creation
                assertEquals(1, emittedStates.size());
                assertEquals(gameId, emittedStates.getFirst().gameId());
                assertFalse(emittedStates.getFirst().readyToStart());
                assertEquals(PlayerRole.TRAPPER, emittedStates.getFirst().currentTurn());

                // 2. Second player joins -> emits readyToStart = true
                gameService.joinMultiplayerGame(gameId, "bob");
                assertEquals(2, emittedStates.size());
                assertTrue(emittedStates.get(1).readyToStart());
                assertEquals(PlayerRole.TRAPPER, emittedStates.get(1).currentTurn());

                // 3. Alice places a wall -> emits movesCount = 1, turn switches to MOUSE
                HexCoord wall = findSafeEmptyCell(emittedStates.get(1));
                gameService.makeMove(gameId, "alice", wall.row(), wall.col());
                assertEquals(3, emittedStates.size());
                assertEquals(1, emittedStates.get(2).movesCount());
                assertEquals(PlayerRole.MOUSE, emittedStates.get(2).currentTurn());

                // 4. Bob moves the mouse -> emits updated lastMouseMove and switches turn back to TRAPPER
                HexCoord nextMouse = findAdjacentEmptyCell(emittedStates.get(2));
                gameService.makeMove(gameId, "bob", nextMouse.row(), nextMouse.col());
                assertEquals(4, emittedStates.size());
                assertNotNull(emittedStates.get(3).lastMouseMove());
                assertEquals(emittedStates.get(3).mousePos(), emittedStates.get(3).lastMouseMove());
                if (emittedStates.get(3).status() == GameStatus.IN_PROGRESS) {
                    assertEquals(PlayerRole.TRAPPER, emittedStates.get(3).currentTurn());
                }
            } finally {
                subscription.dispose();
            }
        }

        @Test
        @DisplayName("Subscribing to an unknown game ID throws IllegalArgumentException")
        void shouldThrowWhenSubscribingToUnknownGame() {
            assertThrows(IllegalArgumentException.class, () -> gameService.subscribeToGame("non-existent-id").subscribe());
        }
    }
}