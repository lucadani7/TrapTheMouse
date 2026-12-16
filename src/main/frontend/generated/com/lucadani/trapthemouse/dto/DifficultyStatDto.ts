import type Difficulty_1 from "../model/Difficulty.js";
interface DifficultyStatDto {
    difficulty?: Difficulty_1;
    played: number;
    won: number;
    bestMoves?: number;
}
export default DifficultyStatDto;
