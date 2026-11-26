import assert from "node:assert/strict";
import { test } from "node:test";
import { classifyEvolution, EVOLUTION_METHOD_FILTERS, LEVEL_UP, TRADE, USE_ITEM } from "../app/util/evolutionRules.tsx";
import { anEvolution, readFixture } from "./helpers.mjs";

const SHED = 4;

const CASES = [
  ["Trade", { evolution_trigger_id: TRADE, held_item_id: 210 }, "trade"],
  ["UseItem", { evolution_trigger_id: USE_ITEM, evolution_item_id: 83 }, "item"],
  ["LevelUpWithHeldItem", { held_item_id: 303 }, "item"],
  ["LevelUpWithKnownMove", { known_move_id: 458 }, "move"],
  ["LevelUpWithKnownMoveTypeAndHappiness", { known_move_type_id: 18, min_happiness: 160 }, "move"],
  ["LevelUpWithHappiness", { min_happiness: 160 }, "happiness"],
  ["LevelUpWithAffection", { min_affection: 2 }, "happiness"],
  ["LevelUpAtLocation", { location_id: 10 }, "location"],
  ["LevelUpAtLevel", { min_level: 16 }, "level"],
  ["LevelUpAtLevelWithRelativeStats", { min_level: 20, relative_physical_stats: 1 }, "level"],
  ["LevelUpAtLevelUpsideDown", { min_level: 30, turn_upside_down: true }, "other"],
  ["LevelUpAtLevelInRain", { min_level: 50, needs_overworld_rain: true }, "other"],
  ["LevelUpAtLevelWithPartyType", { min_level: 32, party_type_id: 17 }, "other"],
  ["LevelUpWithPartySpecies", { party_species_id: 223 }, "other"],
  ["LevelUpWithBeauty", { min_beauty: 170 }, "other"],
  ["Shed", { evolution_trigger_id: SHED }, "other"],
];

for (const [name, fields, expected] of CASES) {
  test(`whenClassifyEvolution${name}_thenReturns${expected}`, () => {
    // Given
    const evolution = anEvolution({ evolution_trigger_id: LEVEL_UP, ...fields });

    // When
    const method = classifyEvolution(evolution);

    // Then
    assert.equal(method, expected);
  });
}

/** Applies a Hasura filter on one row, for the operators the method filters use. */
function matchesFilter(row, filter) {
  return Object.entries(filter).every(([key, condition]) => {
    if (key === "_or") {
      return condition.some(alternative => matchesFilter(row, alternative));
    }
    if ("_eq" in condition) {
      return row[key] === condition._eq;
    }
    return (row[key] === null) === condition._is_null;
  });
}

test("whenFilterRecordedEvolutions_thenKeepsEveryRowOfTheMethod", () => {
  // Given
  const rows = readFixture("evolutions").evolutions.flatMap(species => species.pokemonevolutions);

  // When
  const missed = rows.filter(row => {
    const filter = EVOLUTION_METHOD_FILTERS[classifyEvolution(row)];
    return filter && !matchesFilter(row, filter);
  });

  // Then
  assert.equal(rows.length, 145);
  assert.deepEqual(missed, []);
});

test("whenFilterRecordedEvolutions_thenLeavesOutSomeRowsOfOtherMethods", () => {
  // Given
  const rows = readFixture("evolutions").evolutions.flatMap(species => species.pokemonevolutions);

  // When
  const kept = Object.fromEntries(Object.entries(EVOLUTION_METHOD_FILTERS)
    .map(([method, filter]) => [method, rows.filter(row => matchesFilter(row, filter)).length]));

  // Then
  for (const [method, count] of Object.entries(kept)) {
    assert.ok(0 < count && count < rows.length, method);
  }
});

test("whenClassifyRecordedEvolutions_thenMatchesGameMethods", () => {
  // Given
  const species = readFixture("evolutions").evolutions;
  const findMethods = id => new Set(species.find(s => s.id === id).pokemonevolutions.map(classifyEvolution));

  // When
  const methods = Object.fromEntries([26, 65, 176, 350, 424, 462, 563, 700, 869, 979].map(id => [id, findMethods(id)]));

  // Then
  assert.deepEqual(methods, {
    26: new Set(["item"]), // Raichu
    65: new Set(["trade", "item"]), // Alakazam, also with the Linking Cord
    176: new Set(["happiness"]), // Togetic
    350: new Set(["other", "trade"]), // Milotic
    424: new Set(["move"]), // Ambipom
    462: new Set(["location", "item"]), // Magnezone
    563: new Set(["level"]), // Cofagrigus
    700: new Set(["move"]), // Sylveon
    869: new Set(["other"]), // Alcremie
    979: new Set(["other"]), // Annihilape
  });
});
