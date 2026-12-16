import { _getPropertyModel as _getPropertyModel_1, makeObjectEmptyValueCreator as makeObjectEmptyValueCreator_1, NumberModel as NumberModel_1, ObjectModel as ObjectModel_1 } from "@vaadin/hilla-lit-form";
import CellStateModel_1 from "../model/CellStateModel.js";
import type CellDto_1 from "./CellDto.js";
class CellDtoModel<T extends CellDto_1 = CellDto_1> extends ObjectModel_1<T> {
    static override createEmptyValue = makeObjectEmptyValueCreator_1(CellDtoModel);
    get row(): NumberModel_1 {
        return this[_getPropertyModel_1]("row", (parent, key) => new NumberModel_1(parent, key, false, { meta: { javaType: "int" } }));
    }
    get col(): NumberModel_1 {
        return this[_getPropertyModel_1]("col", (parent, key) => new NumberModel_1(parent, key, false, { meta: { javaType: "int" } }));
    }
    get state(): CellStateModel_1 {
        return this[_getPropertyModel_1]("state", (parent, key) => new CellStateModel_1(parent, key, true));
    }
}
export default CellDtoModel;
