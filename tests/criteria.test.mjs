import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
import {
  drawClues, drawCriteria, isLearnable, MAX_VALUES, NO_CRITERIA, RANGE_CRITERIA, RANGE_LIMITS, revealClues, STAT_IDS,
  summarizeCriteria, toRange,
} from "../app/util/criteria.tsx";
import { getMoves } from "../lib/PokemonDataList.tsx";
import { ENGLISH, FRENCH } from "./helpers.mjs";

const VALUES = Object.fromEntries(Object.keys(NO_CRITERIA).map(criterion => [criterion, ["1", "2", "3", "4"]]));

// Returns the given numbers in turn, as Math.random would.
function aRandom(...numbers) {
  let next = 0;
  return () => numbers[next++ % numbers.length];
}

// Makes the draw pick the given criterion.
function pickCriterion(criterion) {
  return (Object.keys(NO_CRITERIA).indexOf(criterion) + 0.5) / Object.keys(NO_CRITERIA).length;
}

const count = criteria => Object.values(criteria).flat().length;

// Number of draws: a range counts once, whatever its bounds.
const countDraws = criteria => Object.entries(criteria)
  .reduce((total, [criterion, values]) => total + (RANGE_CRITERIA.includes(criterion) ? Math.min(values.length, 1) : values.length), 0);

test("whenDrawCriteria_thenDrawsRequestedNumber", () => {
  // Given
  const requested = [1, 2, 5, 13, 22];

  // When
  const counts = requested.map(number => countDraws(drawCriteria(number, VALUES)));

  // Then
  assert.deepEqual(counts, requested);
});

test("whenDrawCriteria_thenCanDrawTwoDifferentValuesOfSameCriterion", () => {
  // Given
  const random = aRandom(pickCriterion("type"), 0, pickCriterion("type"), 0);

  // When
  const criteria = drawCriteria(2, VALUES, random);

  // Then
  assert.deepEqual(criteria, { ...NO_CRITERIA, type: ["1", "2"] });
});

test("whenDrawCriteria_thenCanDrawDifferentCriteria", () => {
  // Given
  const random = aRandom(pickCriterion("move"), 0, pickCriterion("type"), 0.99);

  // When
  const criteria = drawCriteria(2, VALUES, random);

  // Then
  assert.deepEqual(criteria, { ...NO_CRITERIA, move: ["1"], type: ["4"] });
});

test("whenDrawCriteriaManyTimes_thenNeverExceedsMaximumOrRepeatsValue", () => {
  // Given
  const draws = Array.from({ length: 300 }, () => drawCriteria(13, VALUES));

  for (const criteria of draws) {
    for (const [criterion, values] of Object.entries(criteria)) {
      // When
      const unique = new Set(values);

      // Then
      assert.equal(unique.size, values.length);
      assert.ok(values.length <= MAX_VALUES[criterion], criterion);
    }
  }
});

test("whenDrawCriteriaWithTooFewValues_thenDrawsAllOfThem", () => {
  // Given
  const values = { ...NO_CRITERIA, color: ["1", "2"], type: ["1"] };

  // When
  const criteria = drawCriteria(30, values);

  // Then
  assert.deepEqual([criteria.color.length, criteria.type], [1, ["1"]]);
  for (const criterion of RANGE_CRITERIA) {
    assert.equal(criteria[criterion].length, 2, criterion);
  }
});

test("whenDrawCriteria_thenNeverDrawsFinalStageWithEvolutionMethod", () => {
  // Given
  const values = {
    ...NO_CRITERIA,
    evolve: ["1"],
    evolutionMethod: ["level"],
  };

  // When
  const draws = Array.from({ length: 50 }, () => drawCriteria(30, values));

  // Then
  assert.deepEqual(draws.filter(criteria => criteria.evolve.length > 0 && criteria.evolutionMethod.length > 0), []);
});

// "1" is Oui for evolve, which means final; stage 3 is final too.
for (const [first, value, second] of [
  ["evolve", "1", "evolutionLevel"],
  ["evolutionStage", "3", "evolutionMethod"],
  ["evolutionStage", "3", "evolutionLevel"],
]) {
  test(`whenDrawCriteria_thenNeverDraws${first}${value}With${second}`, () => {
    // Given
    const values = { ...NO_CRITERIA, [first]: [value], [second]: ["1"] };

    // When
    const draws = Array.from({ length: 50 }, () => drawCriteria(30, values));

    // Then
    assert.deepEqual(draws.filter(criteria => criteria[first].length > 0 && criteria[second].length > 0), []);
  });
}

test("whenDrawCriteria_thenCanDrawEarlyStageWithEvolutionMethod", () => {
  // Given
  const values = { ...NO_CRITERIA, evolutionStage: ["1"], evolutionMethod: ["level"] };

  // When
  const draws = Array.from({ length: 50 }, () => drawCriteria(30, values));

  // Then
  assert.ok(draws.every(criteria => criteria.evolutionStage.length > 0 && criteria.evolutionMethod.length > 0));
});

test("whenDrawRange_thenDrawsOneOrTwoBoundsWithinLimits", () => {
  // Given
  const draws = Array.from({ length: 300 }, () => drawCriteria(1, NO_CRITERIA));

  for (const criteria of draws) {
    // When
    const [criterion, ...others] = RANGE_CRITERIA.filter(range => criteria[range].length > 0);
    const [min, max] = criteria[criterion].map(bound => bound === "" ? undefined : Number(bound));

    // Then
    assert.deepEqual(others, []);
    assert.ok(min !== undefined || max !== undefined);
    for (const bound of [min, max].filter(bound => bound !== undefined)) {
      const { min: lowest, max: highest } = RANGE_LIMITS[criterion];
      assert.ok(Number.isInteger(bound) && lowest <= bound && bound <= highest, `${criterion} ${bound}`);
    }
    assert.ok(min === undefined || max === undefined || min < max);
  }
});

test("whenDrawCriteria_thenLeavesNoCriteriaUntouched", () => {
  // Given

  // When
  drawCriteria(5, VALUES);

  // Then
  assert.equal(count(NO_CRITERIA), 0);
});

test("whenSummarizeCriteria_thenListsChosenCriteriaOnly", () => {
  // Given
  const data = {
    ...NO_CRITERIA,
    type: [{ value: "10", label: "Feu" }, { value: "3", label: "Vol" }, { value: "1", label: "Normal" }],
    legendary: [{ value: "1", label: "Oui" }, { value: "2", label: "Non" }],
  };

  // When
  const summary = summarizeCriteria({ ...NO_CRITERIA, type: ["10", "3"], legendary: ["2"] }, data);

  // Then
  assert.deepEqual(summary, [
    { criterion: "type", label: "Type", value: "Feu, Vol" },
    { criterion: "legendary", label: "Légendaire", value: "Non" },
  ]);
});

test("whenSummarizeRanges_thenFormatsBounds", () => {
  // Given
  const criteria = { ...NO_CRITERIA, hp: ["50", "100"], speed: ["100", ""], total: ["", "300"] };

  // When
  const summary = summarizeCriteria(criteria, {});

  // Then
  assert.deepEqual(summary, [
    { criterion: "hp", label: "PV", value: "50 à 100" },
    { criterion: "speed", label: "Statistique Vitesse", value: "≥ 100" },
    { criterion: "total", label: "Total des statistiques", value: "≤ 300" },
  ]);
});

test("whenSummarizeHeightAndWeight_thenShowsUnitsWithFrenchDecimals", () => {
  // Given
  const criteria = { ...NO_CRITERIA, height: ["1.5", ""], weight: ["", "10"] };

  // When
  const summary = summarizeCriteria(criteria, {});

  // Then
  assert.deepEqual(summary, [
    { criterion: "height", label: "Taille", value: "≥ 1,5 m" },
    { criterion: "weight", label: "Poids", value: "≤ 10 kg" },
  ]);
});

test("whenSummarizeEvolutionLevel_thenShowsNumber", () => {
  // Given
  const criteria = { ...NO_CRITERIA, evolutionLevel: ["36"] };

  // When
  const summary = summarizeCriteria(criteria, { evolutionLevel: [] });

  // Then
  assert.deepEqual(summary, [{ criterion: "evolutionLevel", label: "Niveau d'évolution", value: "36" }]);
});

for (const [min, max, expected] of [["", "", []], ["50", "", ["50", ""]], ["", "80", ["", "80"]], ["1", "2", ["1", "2"]]]) {
  test(`whenToRange${min || "Empty"}To${max || "Empty"}_thenReturns${expected.length}Bounds`, () => {
    // Given

    // When
    const range = toRange(min, max);

    // Then
    assert.deepEqual(range, expected);
  });
}

test("whenSummarizeNoCriteria_thenReturnsNothing", () => {
  // Given
  const data = {};

  // When
  const summary = summarizeCriteria(NO_CRITERIA, data);

  // Then
  assert.deepEqual(summary, []);
});

test("whenIsLearnable_thenRejectsZMaxShadowAndPartnerMoves", () => {
  // Given
  const englishNames = new Map(
    fs.readFileSync(new URL("../data/move_names.csv", import.meta.url), "utf8").split(/\r?\n/)
      .map(line => line.split(","))
      .filter(([, language]) => language === String(ENGLISH))
      .map(([id, , name]) => [id, name]),
  );

  // When
  const rejected = getMoves(FRENCH).map(({ id }) => id).filter(id => !isLearnable(id)).map(id => englishNames.get(id));
  const accepted = getMoves(FRENCH).map(({ id }) => id).filter(isLearnable).map(id => englishNames.get(id));

  // Then
  for (const name of ["Breakneck Blitz", "Catastropika", "Max Guard", "Max Steelspike", "Shadow Rush", "Zippy Zap", "Struggle", "Blazing Torque"]) {
    assert.ok(rejected.includes(name), name);
  }
  for (const name of ["Pound", "Dragon Ascent", "Shore Up", "Shell Trap", "Mind Blown", "Double Iron Bash", "Dynamax Cannon", "Bolt Beak", "Shadow Ball", "Blood Moon"]) {
    assert.ok(accepted.includes(name), name);
  }
  assert.deepEqual(accepted.filter(name => /^Max |Torque$/.test(name)), []);
});

test("whenDrawCriteriaWithRanges_thenRangesContainTheValues", () => {
  // Given
  const ranges = { hp: 1, attack: 255, total: 318, height: 0.3, weight: 6.9 };

  // When
  const draws = Array.from({ length: 300 }, () => drawCriteria(5, NO_CRITERIA, Math.random, ranges));

  // Then
  for (const criteria of draws) {
    for (const [criterion, value] of Object.entries(ranges)) {
      const [min, max] = criteria[criterion];
      assert.ok(criteria[criterion].length === 2, `${criterion} not drawn`);
      assert.ok((min === "" || Number(min) <= value) && (max === "" || value <= Number(max)), `${criterion} ${min}-${max}`);
      assert.ok(min !== "" || max !== "");
    }
  }
});

test("whenComparingRecordedStats_thenRangeLimitsAreTheLowestAndHighestValues", () => {
  // Given
  const { pokemon } = JSON.parse(fs.readFileSync(new URL("./fixtures/stats.response.json", import.meta.url), "utf8")).data;
  const statOf = (p, statId) => p.pokemonstats.find(({ stat_id }) => stat_id === statId).base_stat;
  const values = {
    ...Object.fromEntries(Object.entries(STAT_IDS).map(([criterion, statId]) => [criterion, pokemon.map(p => statOf(p, statId))])),
    total: pokemon.map(p => p.pokemonstats.reduce((total, { base_stat }) => total + base_stat, 0)),
    // PokeAPI counts in decimeters and hectograms.
    height: pokemon.map(p => p.height / 10),
    weight: pokemon.map(p => p.weight / 10),
  };

  // When
  const limits = Object.fromEntries(Object.entries(values).map(([criterion, list]) =>
    [criterion, { min: Math.min(...list), max: Math.max(...list) }]));

  // Then
  assert.deepEqual(RANGE_LIMITS, limits);
});

test("whenDrawCriteriaWithRanges_thenBoundsStayStrictlyInsideLimits", () => {
  // Given
  const ranges = { hp: 1, attack: 100, total: 500, height: 0.1, weight: 50 };

  // When
  const draws = Array.from({ length: 300 }, () => drawCriteria(5, NO_CRITERIA, Math.random, ranges));

  // Then
  for (const criteria of draws) {
    for (const criterion of Object.keys(ranges)) {
      // A min at the lowest value, or a max at the highest, would leave out no Pokémon.
      const { min: lowest, max: highest } = RANGE_LIMITS[criterion];
      const [min, max] = criteria[criterion];
      assert.ok(min === "" || (lowest < Number(min) && Number(min) <= highest), `${criterion} min ${min}`);
      assert.ok(max === "" || (lowest <= Number(max) && Number(max) < highest), `${criterion} max ${max}`);
    }
  }
});

test("whenDrawCriteriaWithValueAtLowestLimit_thenDrawsOnlyAMax", () => {
  // Given
  const ranges = { hp: RANGE_LIMITS.hp.min };

  // When
  const draws = Array.from({ length: 50 }, () => drawCriteria(1, NO_CRITERIA, Math.random, ranges));

  // Then
  assert.ok(draws.every(({ hp: [min, max] }) => min === "" && max !== ""));
});

// Random numbers that repeat for the same seed.
function aSeededRandom(seed) {
  let state = seed;
  return () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state / 2147483648;
  };
}

test("whenDrawClues_thenGivesOneStepPerDraw", () => {
  // Given
  const random = aRandom(pickCriterion("type"), 0, pickCriterion("move"), 0.99, pickCriterion("type"), 0);

  // When
  const clues = drawClues(3, VALUES, random);

  // Then
  assert.deepEqual(clues, [
    { criterion: "type", values: ["1"] },
    { criterion: "move", values: ["4"] },
    { criterion: "type", values: ["2"] },
  ]);
});

test("whenRevealAllClues_thenGivesSameCriteriaAsDrawCriteria", () => {
  // Given
  const ranges = { hp: 80, total: 400, height: 1.2 };

  for (let seed = 1; seed <= 50; seed++) {
    // When
    const clues = drawClues(8, VALUES, aSeededRandom(seed), ranges);

    // Then
    assert.deepEqual(revealClues(clues, clues.length), drawCriteria(8, VALUES, aSeededRandom(seed), ranges));
  }
});

test("whenRevealClues_thenAddsUpFirstStepsOnly", () => {
  // Given
  const clues = [
    { criterion: "type", values: ["1"] },
    { criterion: "hp", values: ["50", ""] },
    { criterion: "type", values: ["2"] },
  ];

  // When
  const criteria = revealClues(clues, 2);

  // Then
  assert.deepEqual(criteria, { ...NO_CRITERIA, type: ["1"], hp: ["50", ""] });
});

test("whenDrawCluesWithoutLimit_thenDrawsEveryValue", () => {
  // Given
  const values = { ...NO_CRITERIA, type: ["1", "2"], move: ["7", "8", "9"] };

  // When
  const clues = drawClues(Infinity, values, Math.random, { hp: 80 });

  // Then
  assert.equal(clues.length, 6);
  assert.deepEqual(revealClues(clues, clues.length).move.toSorted(), ["7", "8", "9"]);
});

test("whenDrawCriteriaWithRanges_thenSkipsRangesWithoutValue", () => {
  // Given
  const ranges = { speed: 80 };

  // When
  const criteria = drawCriteria(5, NO_CRITERIA, Math.random, ranges);

  // Then
  assert.equal(countDraws(criteria), 1);
  assert.equal(criteria.speed.length, 2);
});
