import { _getPropertyModel as _getPropertyModel_1, makeObjectEmptyValueCreator as makeObjectEmptyValueCreator_1, NumberModel as NumberModel_1, ObjectModel as ObjectModel_1 } from "@vaadin/hilla-lit-form";
import type HexCoord_1 from "./HexCoord.js";
class HexCoordModel<T extends HexCoord_1 = HexCoord_1> extends ObjectModel_1<T> {
    static override createEmptyValue = makeObjectEmptyValueCreator_1(HexCoordModel);
    get row(): NumberModel_1 {
        return this[_getPropertyModel_1]("row", (parent, key) => new NumberModel_1(parent, key, false, { meta: { javaType: "int" } }));
    }
    get col(): NumberModel_1 {
        return this[_getPropertyModel_1]("col", (parent, key) => new NumberModel_1(parent, key, false, { meta: { javaType: "int" } }));
    }
}
export default HexCoordModel;
