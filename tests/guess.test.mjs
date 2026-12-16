import assert from "node:assert/strict";
import { test } from "node:test";
import { isRightGuess } from "../app/util/guess.tsx";

const ALOLAN_RAICHU = { name: "Raichu d'Alola", speciesName: "Raichu", speciesId: 26 };

test("whenIsRightGuessWithSpeciesName_thenAccepts", () => {
  // Given
  const typed = "raichu";

  // When
  const right = isRightGuess(ALOLAN_RAICHU, typed);

  // Then
  assert.equal(right, true);
});

test("whenIsRightGuessWithFormNameWithoutAccentsOrPunctuation_thenAccepts", () => {
  // Given
  const typed = "RAICHU DALOLA";

  // When
  const right = isRightGuess(ALOLAN_RAICHU, typed);

  // Then
  assert.equal(right, true);
});

test("whenIsRightGuessWithAccents_thenIgnoresThem", () => {
  // Given
  const answer = { name: "Électhor", speciesName: "Électhor", speciesId: 145 };

  // When
  const right = isRightGuess(answer, "electhor");

  // Then
  assert.equal(right, true);
});

test("whenIsRightGuessWithAnotherName_thenRefuses", () => {
  // Given
  const typed = "Pikachu";

  // When
  const right = isRightGuess(ALOLAN_RAICHU, typed);

  // Then
  assert.equal(right, false);
});

test("whenIsRightGuessWithEmptyText_thenRefuses", () => {
  // Given
  const typed = "  ";

  // When
  const right = isRightGuess(ALOLAN_RAICHU, typed);

  // Then
  assert.equal(right, false);
});
