import { _getPropertyModel as _getPropertyModel_1, makeObjectEmptyValueCreator as makeObjectEmptyValueCreator_1, NumberModel as NumberModel_1, ObjectModel as ObjectModel_1, StringModel as StringModel_1 } from "@vaadin/hilla-lit-form";
import type DailyLeaderboardEntryDto_1 from "./DailyLeaderboardEntryDto.js";
class DailyLeaderboardEntryDtoModel<T extends DailyLeaderboardEntryDto_1 = DailyLeaderboardEntryDto_1> extends ObjectModel_1<T> {
    static override createEmptyValue = makeObjectEmptyValueCreator_1(DailyLeaderboardEntryDtoModel);
    get rank(): NumberModel_1 {
        return this[_getPropertyModel_1]("rank", (parent, key) => new NumberModel_1(parent, key, false, { meta: { javaType: "int" } }));
    }
    get userId(): StringModel_1 {
        return this[_getPropertyModel_1]("userId", (parent, key) => new StringModel_1(parent, key, false, { meta: { javaType: "java.lang.String" } }));
    }
    get displayName(): StringModel_1 {
        return this[_getPropertyModel_1]("displayName", (parent, key) => new StringModel_1(parent, key, false, { meta: { javaType: "java.lang.String" } }));
    }
    get avatarUrl(): StringModel_1 {
        return this[_getPropertyModel_1]("avatarUrl", (parent, key) => new StringModel_1(parent, key, true, { meta: { javaType: "java.lang.String" } }));
    }
    get movesCount(): NumberModel_1 {
        return this[_getPropertyModel_1]("movesCount", (parent, key) => new NumberModel_1(parent, key, false, { meta: { javaType: "int" } }));
    }
    get dailyStreak(): NumberModel_1 {
        return this[_getPropertyModel_1]("dailyStreak", (parent, key) => new NumberModel_1(parent, key, false, { meta: { javaType: "int" } }));
    }
    get league(): StringModel_1 {
        return this[_getPropertyModel_1]("league", (parent, key) => new StringModel_1(parent, key, false, { meta: { javaType: "java.lang.String" } }));
    }
}
export default DailyLeaderboardEntryDtoModel;
