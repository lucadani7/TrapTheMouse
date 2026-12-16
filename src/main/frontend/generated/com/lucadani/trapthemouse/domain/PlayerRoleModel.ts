import { _enum as _enum_1, EnumModel as EnumModel_1, makeEnumEmptyValueCreator as makeEnumEmptyValueCreator_1 } from "@vaadin/hilla-lit-form";
import PlayerRole_1 from "./PlayerRole.js";
class PlayerRoleModel extends EnumModel_1<typeof PlayerRole_1> {
    static override createEmptyValue = makeEnumEmptyValueCreator_1(PlayerRoleModel);
    readonly [_enum_1] = PlayerRole_1;
}
export default PlayerRoleModel;
