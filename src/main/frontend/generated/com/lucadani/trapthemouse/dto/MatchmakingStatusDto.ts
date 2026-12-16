import type PlayerRole_1 from "../domain/PlayerRole.js";
import type GameStateDto_1 from "./GameStateDto.js";
interface MatchmakingStatusDto {
    status: string;
    gameState?: GameStateDto_1;
    assignedRole?: PlayerRole_1;
}
export default MatchmakingStatusDto;
