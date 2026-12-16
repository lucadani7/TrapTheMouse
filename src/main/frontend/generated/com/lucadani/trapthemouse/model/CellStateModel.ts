import { _enum as _enum_1, EnumModel as EnumModel_1, makeEnumEmptyValueCreator as makeEnumEmptyValueCreator_1 } from "@vaadin/hilla-lit-form";
import CellState_1 from "./CellState.js";
class CellStateModel extends EnumModel_1<typeof CellState_1> {
    static override createEmptyValue = makeEnumEmptyValueCreator_1(CellStateModel);
    readonly [_enum_1] = CellState_1;
}
export default CellStateModel;
