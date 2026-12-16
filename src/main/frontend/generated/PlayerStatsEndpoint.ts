import { EndpointRequestInit as EndpointRequestInit_1 } from "@vaadin/hilla-frontend";
import type DailyLeaderboardEntryDto_1 from "./com/lucadani/trapthemouse/dto/DailyLeaderboardEntryDto.js";
import type LeaderboardEntryDto_1 from "./com/lucadani/trapthemouse/dto/LeaderboardEntryDto.js";
import type UserStatsDto_1 from "./com/lucadani/trapthemouse/dto/UserStatsDto.js";
import client_1 from "./connect-client.default.js";
async function getDailyPuzzleLeaderboard_1(init?: EndpointRequestInit_1): Promise<Array<DailyLeaderboardEntryDto_1>> { return client_1.call("PlayerStatsEndpoint", "getDailyPuzzleLeaderboard", {}, init); }
async function getGlobalLeaderboard_1(init?: EndpointRequestInit_1): Promise<Array<LeaderboardEntryDto_1>> { return client_1.call("PlayerStatsEndpoint", "getGlobalLeaderboard", {}, init); }
async function getMyAccountStats_1(displayName: string | undefined, avatarUrl: string | undefined, init?: EndpointRequestInit_1): Promise<UserStatsDto_1 | undefined> { return client_1.call("PlayerStatsEndpoint", "getMyAccountStats", { displayName, avatarUrl }, init); }
export { getDailyPuzzleLeaderboard_1 as getDailyPuzzleLeaderboard, getGlobalLeaderboard_1 as getGlobalLeaderboard, getMyAccountStats_1 as getMyAccountStats };
