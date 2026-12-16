import { _getPropertyModel as _getPropertyModel_1, ArrayModel as ArrayModel_1, makeObjectEmptyValueCreator as makeObjectEmptyValueCreator_1, NumberModel as NumberModel_1, ObjectModel as ObjectModel_1, StringModel as StringModel_1 } from "@vaadin/hilla-lit-form";
import DifficultyStatDtoModel_1 from "./DifficultyStatDtoModel.js";
import type UserStatsDto_1 from "./UserStatsDto.js";
class UserStatsDtoModel<T extends UserStatsDto_1 = UserStatsDto_1> extends ObjectModel_1<T> {
    static override createEmptyValue = makeObjectEmptyValueCreator_1(UserStatsDtoModel);
    get userId(): StringModel_1 {
        return this[_getPropertyModel_1]("userId", (parent, key) => new StringModel_1(parent, key, true, { meta: { javaType: "java.lang.String" } }));
    }
    get displayName(): StringModel_1 {
        return this[_getPropertyModel_1]("displayName", (parent, key) => new StringModel_1(parent, key, true, { meta: { javaType: "java.lang.String" } }));
    }
    get avatarUrl(): StringModel_1 {
        return this[_getPropertyModel_1]("avatarUrl", (parent, key) => new StringModel_1(parent, key, true, { meta: { javaType: "java.lang.String" } }));
    }
    get currentStreak(): NumberModel_1 {
        return this[_getPropertyModel_1]("currentStreak", (parent, key) => new NumberModel_1(parent, key, false, { meta: { javaType: "int" } }));
    }
    get bestStreak(): NumberModel_1 {
        return this[_getPropertyModel_1]("bestStreak", (parent, key) => new NumberModel_1(parent, key, false, { meta: { javaType: "int" } }));
    }
    get totalWins(): NumberModel_1 {
        return this[_getPropertyModel_1]("totalWins", (parent, key) => new NumberModel_1(parent, key, false, { meta: { javaType: "int" } }));
    }
    get totalPlayed(): NumberModel_1 {
        return this[_getPropertyModel_1]("totalPlayed", (parent, key) => new NumberModel_1(parent, key, false, { meta: { javaType: "int" } }));
    }
    get pvpRating(): NumberModel_1 {
        return this[_getPropertyModel_1]("pvpRating", (parent, key) => new NumberModel_1(parent, key, false, { meta: { javaType: "int" } }));
    }
    get aiScore(): NumberModel_1 {
        return this[_getPropertyModel_1]("aiScore", (parent, key) => new NumberModel_1(parent, key, false, { meta: { javaType: "int" } }));
    }
    get pvpWins(): NumberModel_1 {
        return this[_getPropertyModel_1]("pvpWins", (parent, key) => new NumberModel_1(parent, key, false, { meta: { javaType: "int" } }));
    }
    get pvpPlayed(): NumberModel_1 {
        return this[_getPropertyModel_1]("pvpPlayed", (parent, key) => new NumberModel_1(parent, key, false, { meta: { javaType: "int" } }));
    }
    get league(): StringModel_1 {
        return this[_getPropertyModel_1]("league", (parent, key) => new StringModel_1(parent, key, true, { meta: { javaType: "java.lang.String" } }));
    }
    get byDifficulty(): ArrayModel_1<DifficultyStatDtoModel_1> {
        return this[_getPropertyModel_1]("byDifficulty", (parent, key) => new ArrayModel_1(parent, key, true, (parent, key) => new DifficultyStatDtoModel_1(parent, key, true), { meta: { javaType: "java.util.List" } }));
    }
}
export default UserStatsDtoModel;
