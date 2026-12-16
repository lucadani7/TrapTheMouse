import { _enum as _enum_1, EnumModel as EnumModel_1, makeEnumEmptyValueCreator as makeEnumEmptyValueCreator_1 } from "@vaadin/hilla-lit-form";
import Difficulty_1 from "./Difficulty.js";
class DifficultyModel extends EnumModel_1<typeof Difficulty_1> {
    static override createEmptyValue = makeEnumEmptyValueCreator_1(DifficultyModel);
    readonly [_enum_1] = Difficulty_1;
}
export default DifficultyModel;
