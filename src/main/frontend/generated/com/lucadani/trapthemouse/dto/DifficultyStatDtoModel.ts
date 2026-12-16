import { _getPropertyModel as _getPropertyModel_1, makeObjectEmptyValueCreator as makeObjectEmptyValueCreator_1, NumberModel as NumberModel_1, ObjectModel as ObjectModel_1 } from "@vaadin/hilla-lit-form";
import DifficultyModel_1 from "../model/DifficultyModel.js";
import type DifficultyStatDto_1 from "./DifficultyStatDto.js";
class DifficultyStatDtoModel<T extends DifficultyStatDto_1 = DifficultyStatDto_1> extends ObjectModel_1<T> {
    static override createEmptyValue = makeObjectEmptyValueCreator_1(DifficultyStatDtoModel);
    get difficulty(): DifficultyModel_1 {
        return this[_getPropertyModel_1]("difficulty", (parent, key) => new DifficultyModel_1(parent, key, true));
    }
    get played(): NumberModel_1 {
        return this[_getPropertyModel_1]("played", (parent, key) => new NumberModel_1(parent, key, false, { meta: { javaType: "int" } }));
    }
    get won(): NumberModel_1 {
        return this[_getPropertyModel_1]("won", (parent, key) => new NumberModel_1(parent, key, false, { meta: { javaType: "int" } }));
    }
    get bestMoves(): NumberModel_1 {
        return this[_getPropertyModel_1]("bestMoves", (parent, key) => new NumberModel_1(parent, key, true, { meta: { javaType: "java.lang.Integer" } }));
    }
}
export default DifficultyStatDtoModel;
