import { _getPropertyModel as _getPropertyModel_1, ArrayModel as ArrayModel_1, BooleanModel as BooleanModel_1, makeObjectEmptyValueCreator as makeObjectEmptyValueCreator_1, NumberModel as NumberModel_1, ObjectModel as ObjectModel_1, StringModel as StringModel_1 } from "@vaadin/hilla-lit-form";
import GameModeModel_1 from "../domain/GameModeModel.js";
import PlayerRoleModel_1 from "../domain/PlayerRoleModel.js";
import DifficultyModel_1 from "../model/DifficultyModel.js";
import GameStatusModel_1 from "../model/GameStatusModel.js";
import HexCoordModel_1 from "../model/HexCoordModel.js";
import CellDtoModel_1 from "./CellDtoModel.js";
import type GameStateDto_1 from "./GameStateDto.js";
class GameStateDtoModel<T extends GameStateDto_1 = GameStateDto_1> extends ObjectModel_1<T> {
    static override createEmptyValue = makeObjectEmptyValueCreator_1(GameStateDtoModel);
    get gameId(): StringModel_1 {
        return this[_getPropertyModel_1]("gameId", (parent, key) => new StringModel_1(parent, key, true, { meta: { javaType: "java.lang.String" } }));
    }
    get mode(): GameModeModel_1 {
        return this[_getPropertyModel_1]("mode", (parent, key) => new GameModeModel_1(parent, key, true));
    }
    get currentTurn(): PlayerRoleModel_1 {
        return this[_getPropertyModel_1]("currentTurn", (parent, key) => new PlayerRoleModel_1(parent, key, true));
    }
    get readyToStart(): BooleanModel_1 {
        return this[_getPropertyModel_1]("readyToStart", (parent, key) => new BooleanModel_1(parent, key, false, { meta: { javaType: "boolean" } }));
    }
    get boardSize(): NumberModel_1 {
        return this[_getPropertyModel_1]("boardSize", (parent, key) => new NumberModel_1(parent, key, false, { meta: { javaType: "int" } }));
    }
    get difficulty(): DifficultyModel_1 {
        return this[_getPropertyModel_1]("difficulty", (parent, key) => new DifficultyModel_1(parent, key, true));
    }
    get status(): GameStatusModel_1 {
        return this[_getPropertyModel_1]("status", (parent, key) => new GameStatusModel_1(parent, key, true));
    }
    get mousePos(): HexCoordModel_1 {
        return this[_getPropertyModel_1]("mousePos", (parent, key) => new HexCoordModel_1(parent, key, true));
    }
    get lastMouseMove(): HexCoordModel_1 {
        return this[_getPropertyModel_1]("lastMouseMove", (parent, key) => new HexCoordModel_1(parent, key, true));
    }
    get movesCount(): NumberModel_1 {
        return this[_getPropertyModel_1]("movesCount", (parent, key) => new NumberModel_1(parent, key, false, { meta: { javaType: "int" } }));
    }
    get cells(): ArrayModel_1<CellDtoModel_1> {
        return this[_getPropertyModel_1]("cells", (parent, key) => new ArrayModel_1(parent, key, true, (parent, key) => new CellDtoModel_1(parent, key, true), { meta: { javaType: "java.util.List" } }));
    }
    get turnDeadlineEpochMs(): NumberModel_1 {
        return this[_getPropertyModel_1]("turnDeadlineEpochMs", (parent, key) => new NumberModel_1(parent, key, true, { meta: { javaType: "java.lang.Long" } }));
    }
    get turnDurationSeconds(): NumberModel_1 {
        return this[_getPropertyModel_1]("turnDurationSeconds", (parent, key) => new NumberModel_1(parent, key, false, { meta: { javaType: "int" } }));
    }
    get matchDeadlineEpochMs(): NumberModel_1 {
        return this[_getPropertyModel_1]("matchDeadlineEpochMs", (parent, key) => new NumberModel_1(parent, key, true, { meta: { javaType: "java.lang.Long" } }));
    }
    get matchDurationSeconds(): NumberModel_1 {
        return this[_getPropertyModel_1]("matchDurationSeconds", (parent, key) => new NumberModel_1(parent, key, false, { meta: { javaType: "int" } }));
    }
    get endReason(): StringModel_1 {
        return this[_getPropertyModel_1]("endReason", (parent, key) => new StringModel_1(parent, key, true, { meta: { javaType: "java.lang.String" } }));
    }
    get roundNumber(): NumberModel_1 {
        return this[_getPropertyModel_1]("roundNumber", (parent, key) => new NumberModel_1(parent, key, false, { meta: { javaType: "int" } }));
    }
    get player1SeriesWins(): NumberModel_1 {
        return this[_getPropertyModel_1]("player1SeriesWins", (parent, key) => new NumberModel_1(parent, key, false, { meta: { javaType: "int" } }));
    }
    get player2SeriesWins(): NumberModel_1 {
        return this[_getPropertyModel_1]("player2SeriesWins", (parent, key) => new NumberModel_1(parent, key, false, { meta: { javaType: "int" } }));
    }
    get player1Id(): StringModel_1 {
        return this[_getPropertyModel_1]("player1Id", (parent, key) => new StringModel_1(parent, key, true, { meta: { javaType: "java.lang.String" } }));
    }
    get player2Id(): StringModel_1 {
        return this[_getPropertyModel_1]("player2Id", (parent, key) => new StringModel_1(parent, key, true, { meta: { javaType: "java.lang.String" } }));
    }
    get trapperPlayerId(): StringModel_1 {
        return this[_getPropertyModel_1]("trapperPlayerId", (parent, key) => new StringModel_1(parent, key, true, { meta: { javaType: "java.lang.String" } }));
    }
    get mousePlayerId(): StringModel_1 {
        return this[_getPropertyModel_1]("mousePlayerId", (parent, key) => new StringModel_1(parent, key, true, { meta: { javaType: "java.lang.String" } }));
    }
    get forfeitedByPlayerId(): StringModel_1 {
        return this[_getPropertyModel_1]("forfeitedByPlayerId", (parent, key) => new StringModel_1(parent, key, true, { meta: { javaType: "java.lang.String" } }));
    }
    get player1PvpDelta(): NumberModel_1 {
        return this[_getPropertyModel_1]("player1PvpDelta", (parent, key) => new NumberModel_1(parent, key, false, { meta: { javaType: "int" } }));
    }
    get player2PvpDelta(): NumberModel_1 {
        return this[_getPropertyModel_1]("player2PvpDelta", (parent, key) => new NumberModel_1(parent, key, false, { meta: { javaType: "int" } }));
    }
    get specialOutcomeTag(): StringModel_1 {
        return this[_getPropertyModel_1]("specialOutcomeTag", (parent, key) => new StringModel_1(parent, key, true, { meta: { javaType: "java.lang.String" } }));
    }
    get round3DiceSummary(): StringModel_1 {
        return this[_getPropertyModel_1]("round3DiceSummary", (parent, key) => new StringModel_1(parent, key, true, { meta: { javaType: "java.lang.String" } }));
    }
    get dailyAiReward(): NumberModel_1 {
        return this[_getPropertyModel_1]("dailyAiReward", (parent, key) => new NumberModel_1(parent, key, false, { meta: { javaType: "int" } }));
    }
    get dailyDmzPardonDelta(): NumberModel_1 {
        return this[_getPropertyModel_1]("dailyDmzPardonDelta", (parent, key) => new NumberModel_1(parent, key, false, { meta: { javaType: "int" } }));
    }
    get dailyStreakCount(): NumberModel_1 {
        return this[_getPropertyModel_1]("dailyStreakCount", (parent, key) => new NumberModel_1(parent, key, false, { meta: { javaType: "int" } }));
    }
}
export default GameStateDtoModel;
