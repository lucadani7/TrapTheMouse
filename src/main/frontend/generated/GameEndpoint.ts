import { EndpointRequestInit as EndpointRequestInit_1, Subscription as Subscription_1 } from "@vaadin/hilla-frontend";
import type PlayerRole_1 from "./com/lucadani/trapthemouse/domain/PlayerRole.js";
import type DailyPuzzleStatusDto_1 from "./com/lucadani/trapthemouse/dto/DailyPuzzleStatusDto.js";
import type GameStateDto_1 from "./com/lucadani/trapthemouse/dto/GameStateDto.js";
import type MatchmakingStatusDto_1 from "./com/lucadani/trapthemouse/dto/MatchmakingStatusDto.js";
import type Difficulty_1 from "./com/lucadani/trapthemouse/model/Difficulty.js";
import client_1 from "./connect-client.default.js";
async function cancelQuickMatch_1(playerId: string, init?: EndpointRequestInit_1): Promise<void> { return client_1.call("GameEndpoint", "cancelQuickMatch", { playerId }, init); }
async function createMultiplayerGame_1(difficulty: Difficulty_1, creatorId: string, creatorRole: PlayerRole_1, init?: EndpointRequestInit_1): Promise<GameStateDto_1> { return client_1.call("GameEndpoint", "createMultiplayerGame", { difficulty, creatorId, creatorRole }, init); }
async function findOrPollQuickMatch_1(playerId: string, preferredDifficulty: Difficulty_1, init?: EndpointRequestInit_1): Promise<MatchmakingStatusDto_1> { return client_1.call("GameEndpoint", "findOrPollQuickMatch", { playerId, preferredDifficulty }, init); }
async function forfeitMultiplayerGame_1(gameId: string, playerId: string, init?: EndpointRequestInit_1): Promise<GameStateDto_1> { return client_1.call("GameEndpoint", "forfeitMultiplayerGame", { gameId, playerId }, init); }
async function getDailyPuzzleStatus_1(playerId: string, init?: EndpointRequestInit_1): Promise<DailyPuzzleStatusDto_1> { return client_1.call("GameEndpoint", "getDailyPuzzleStatus", { playerId }, init); }
async function getGameState_1(gameId: string, init?: EndpointRequestInit_1): Promise<GameStateDto_1> { return client_1.call("GameEndpoint", "getGameState", { gameId }, init); }
async function joinMultiplayerGame_1(gameId: string, playerId: string, init?: EndpointRequestInit_1): Promise<GameStateDto_1> { return client_1.call("GameEndpoint", "joinMultiplayerGame", { gameId, playerId }, init); }
async function makeMove_1(gameId: string, playerId: string, row: number, col: number, init?: EndpointRequestInit_1): Promise<GameStateDto_1> { return client_1.call("GameEndpoint", "makeMove", { gameId, playerId, row, col }, init); }
async function startDailyPuzzleGame_1(playerId: string, init?: EndpointRequestInit_1): Promise<GameStateDto_1> { return client_1.call("GameEndpoint", "startDailyPuzzleGame", { playerId }, init); }
async function startSinglePlayerGame_1(difficulty: Difficulty_1, playerId: string, init?: EndpointRequestInit_1): Promise<GameStateDto_1> { return client_1.call("GameEndpoint", "startSinglePlayerGame", { difficulty, playerId }, init); }
function subscribeToGame_1(gameId: string): Subscription_1<GameStateDto_1> { return client_1.subscribe("GameEndpoint", "subscribeToGame", { gameId }); }
export { cancelQuickMatch_1 as cancelQuickMatch, createMultiplayerGame_1 as createMultiplayerGame, findOrPollQuickMatch_1 as findOrPollQuickMatch, forfeitMultiplayerGame_1 as forfeitMultiplayerGame, getDailyPuzzleStatus_1 as getDailyPuzzleStatus, getGameState_1 as getGameState, joinMultiplayerGame_1 as joinMultiplayerGame, makeMove_1 as makeMove, startDailyPuzzleGame_1 as startDailyPuzzleGame, startSinglePlayerGame_1 as startSinglePlayerGame, subscribeToGame_1 as subscribeToGame };
