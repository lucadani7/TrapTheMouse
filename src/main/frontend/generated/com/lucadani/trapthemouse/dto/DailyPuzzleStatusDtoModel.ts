import { _getPropertyModel as _getPropertyModel_1, BooleanModel as BooleanModel_1, makeObjectEmptyValueCreator as makeObjectEmptyValueCreator_1, NumberModel as NumberModel_1, ObjectModel as ObjectModel_1, StringModel as StringModel_1 } from "@vaadin/hilla-lit-form";
import DifficultyModel_1 from "../model/DifficultyModel.js";
import type DailyPuzzleStatusDto_1 from "./DailyPuzzleStatusDto.js";
class DailyPuzzleStatusDtoModel<T extends DailyPuzzleStatusDto_1 = DailyPuzzleStatusDto_1> extends ObjectModel_1<T> {
    static override createEmptyValue = makeObjectEmptyValueCreator_1(DailyPuzzleStatusDtoModel);
    get utcDate(): StringModel_1 {
        return this[_getPropertyModel_1]("utcDate", (parent, key) => new StringModel_1(parent, key, false, { meta: { javaType: "java.lang.String" } }));
    }
    get dayLabel(): StringModel_1 {
        return this[_getPropertyModel_1]("dayLabel", (parent, key) => new StringModel_1(parent, key, false, { meta: { javaType: "java.lang.String" } }));
    }
    get isWeekendChallenge(): BooleanModel_1 {
        return this[_getPropertyModel_1]("isWeekendChallenge", (parent, key) => new BooleanModel_1(parent, key, false, { meta: { javaType: "boolean" } }));
    }
    get difficulty(): DifficultyModel_1 {
        return this[_getPropertyModel_1]("difficulty", (parent, key) => new DifficultyModel_1(parent, key, false));
    }
    get baseAiReward(): NumberModel_1 {
        return this[_getPropertyModel_1]("baseAiReward", (parent, key) => new NumberModel_1(parent, key, false, { meta: { javaType: "int" } }));
    }
    get waveOpen(): BooleanModel_1 {
        return this[_getPropertyModel_1]("waveOpen", (parent, key) => new BooleanModel_1(parent, key, false, { meta: { javaType: "boolean" } }));
    }
    get activeOrNextWaveLabel(): StringModel_1 {
        return this[_getPropertyModel_1]("activeOrNextWaveLabel", (parent, key) => new StringModel_1(parent, key, false, { meta: { javaType: "java.lang.String" } }));
    }
    get secondsUntilTransition(): NumberModel_1 {
        return this[_getPropertyModel_1]("secondsUntilTransition", (parent, key) => new NumberModel_1(parent, key, false, { meta: { javaType: "long" } }));
    }
    get alreadyAttemptedToday(): BooleanModel_1 {
        return this[_getPropertyModel_1]("alreadyAttemptedToday", (parent, key) => new BooleanModel_1(parent, key, false, { meta: { javaType: "boolean" } }));
    }
    get solvedToday(): BooleanModel_1 {
        return this[_getPropertyModel_1]("solvedToday", (parent, key) => new BooleanModel_1(parent, key, false, { meta: { javaType: "boolean" } }));
    }
    get todayMoves(): NumberModel_1 {
        return this[_getPropertyModel_1]("todayMoves", (parent, key) => new NumberModel_1(parent, key, true, { meta: { javaType: "java.lang.Integer" } }));
    }
    get currentDailyStreak(): NumberModel_1 {
        return this[_getPropertyModel_1]("currentDailyStreak", (parent, key) => new NumberModel_1(parent, key, false, { meta: { javaType: "int" } }));
    }
    get bestDailyStreak(): NumberModel_1 {
        return this[_getPropertyModel_1]("bestDailyStreak", (parent, key) => new NumberModel_1(parent, key, false, { meta: { javaType: "int" } }));
    }
    get eligibleForDmzPardon(): BooleanModel_1 {
        return this[_getPropertyModel_1]("eligibleForDmzPardon", (parent, key) => new BooleanModel_1(parent, key, false, { meta: { javaType: "boolean" } }));
    }
}
export default DailyPuzzleStatusDtoModel;
