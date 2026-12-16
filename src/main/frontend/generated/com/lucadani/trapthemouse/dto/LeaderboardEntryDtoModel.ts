import { _getPropertyModel as _getPropertyModel_1, makeObjectEmptyValueCreator as makeObjectEmptyValueCreator_1, NumberModel as NumberModel_1, ObjectModel as ObjectModel_1, StringModel as StringModel_1 } from "@vaadin/hilla-lit-form";
import type LeaderboardEntryDto_1 from "./LeaderboardEntryDto.js";
class LeaderboardEntryDtoModel<T extends LeaderboardEntryDto_1 = LeaderboardEntryDto_1> extends ObjectModel_1<T> {
    static override createEmptyValue = makeObjectEmptyValueCreator_1(LeaderboardEntryDtoModel);
    get rank(): NumberModel_1 {
        return this[_getPropertyModel_1]("rank", (parent, key) => new NumberModel_1(parent, key, false, { meta: { javaType: "int" } }));
    }
    get userId(): StringModel_1 {
        return this[_getPropertyModel_1]("userId", (parent, key) => new StringModel_1(parent, key, true, { meta: { javaType: "java.lang.String" } }));
    }
    get displayName(): StringModel_1 {
        return this[_getPropertyModel_1]("displayName", (parent, key) => new StringModel_1(parent, key, true, { meta: { javaType: "java.lang.String" } }));
    }
    get avatarUrl(): StringModel_1 {
        return this[_getPropertyModel_1]("avatarUrl", (parent, key) => new StringModel_1(parent, key, true, { meta: { javaType: "java.lang.String" } }));
    }
    get pvpWins(): NumberModel_1 {
        return this[_getPropertyModel_1]("pvpWins", (parent, key) => new NumberModel_1(parent, key, false, { meta: { javaType: "int" } }));
    }
    get pvpPlayed(): NumberModel_1 {
        return this[_getPropertyModel_1]("pvpPlayed", (parent, key) => new NumberModel_1(parent, key, false, { meta: { javaType: "int" } }));
    }
    get bestStreak(): NumberModel_1 {
        return this[_getPropertyModel_1]("bestStreak", (parent, key) => new NumberModel_1(parent, key, false, { meta: { javaType: "int" } }));
    }
    get pvpRating(): NumberModel_1 {
        return this[_getPropertyModel_1]("pvpRating", (parent, key) => new NumberModel_1(parent, key, false, { meta: { javaType: "int" } }));
    }
    get league(): StringModel_1 {
        return this[_getPropertyModel_1]("league", (parent, key) => new StringModel_1(parent, key, true, { meta: { javaType: "java.lang.String" } }));
    }
}
export default LeaderboardEntryDtoModel;
