import { _getPropertyModel as _getPropertyModel_1, makeObjectEmptyValueCreator as makeObjectEmptyValueCreator_1, ObjectModel as ObjectModel_1, StringModel as StringModel_1 } from "@vaadin/hilla-lit-form";
import PlayerRoleModel_1 from "../domain/PlayerRoleModel.js";
import GameStateDtoModel_1 from "./GameStateDtoModel.js";
import type MatchmakingStatusDto_1 from "./MatchmakingStatusDto.js";
class MatchmakingStatusDtoModel<T extends MatchmakingStatusDto_1 = MatchmakingStatusDto_1> extends ObjectModel_1<T> {
    static override createEmptyValue = makeObjectEmptyValueCreator_1(MatchmakingStatusDtoModel);
    get status(): StringModel_1 {
        return this[_getPropertyModel_1]("status", (parent, key) => new StringModel_1(parent, key, false, { meta: { javaType: "java.lang.String" } }));
    }
    get gameState(): GameStateDtoModel_1 {
        return this[_getPropertyModel_1]("gameState", (parent, key) => new GameStateDtoModel_1(parent, key, true));
    }
    get assignedRole(): PlayerRoleModel_1 {
        return this[_getPropertyModel_1]("assignedRole", (parent, key) => new PlayerRoleModel_1(parent, key, true));
    }
}
export default MatchmakingStatusDtoModel;
