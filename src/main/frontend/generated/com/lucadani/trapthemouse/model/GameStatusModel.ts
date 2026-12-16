import { _enum as _enum_1, EnumModel as EnumModel_1, makeEnumEmptyValueCreator as makeEnumEmptyValueCreator_1 } from "@vaadin/hilla-lit-form";
import GameStatus_1 from "./GameStatus.js";
class GameStatusModel extends EnumModel_1<typeof GameStatus_1> {
    static override createEmptyValue = makeEnumEmptyValueCreator_1(GameStatusModel);
    readonly [_enum_1] = GameStatus_1;
}
export default GameStatusModel;
