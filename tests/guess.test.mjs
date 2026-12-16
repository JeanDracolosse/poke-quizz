import assert from "node:assert/strict";
import { test } from "node:test";
import { isRightGuess } from "../app/util/guess.tsx";

const ALOLAN_RAICHU = { name: "Raichu d'Alola", speciesName: "Raichu", speciesId: 26 };

test("whenIsRightGuessWithItsSpecies_thenAcceptsAnyForm", () => {
  // Given
  const raichu = "26";

  // When
  const right = isRightGuess(ALOLAN_RAICHU, raichu);

  // Then
  assert.equal(right, true);
});

test("whenIsRightGuessWithAnotherSpecies_thenRefuses", () => {
  // Given
  const pikachu = "25";

  // When
  const right = isRightGuess(ALOLAN_RAICHU, pikachu);

  // Then
  assert.equal(right, false);
});
