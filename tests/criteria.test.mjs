import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
import { drawCriteria, isLearnable, MAX_VALUES, NO_CRITERIA } from "../app/util/criteria.tsx";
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

test("whenDrawCriteria_thenDrawsRequestedNumber", () => {
  // Given
  const requested = [1, 2, 5, 13];

  // When
  const counts = requested.map(number => count(drawCriteria(number, VALUES)));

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
  const values = { ...Object.fromEntries(Object.keys(NO_CRITERIA).map(criterion => [criterion, []])), color: ["1", "2"], type: ["1"] };

  // When
  const criteria = drawCriteria(10, values);

  // Then
  assert.equal(count(criteria), 2);
});

test("whenDrawCriteria_thenLeavesNoCriteriaUntouched", () => {
  // Given

  // When
  drawCriteria(5, VALUES);

  // Then
  assert.equal(count(NO_CRITERIA), 0);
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
