import assert from "node:assert/strict";
import { test } from "node:test";
import { getTypes } from "../lib/PokemonDataList.tsx";

const FRENCH = 5;

test("whenGetTypes_thenExcludesTypesWithoutPokemon", () => {
  // Given

  // When
  const names = getTypes(FRENCH).map(type => type.name);

  // Then
  assert.equal(names.length, 18);
  for (const name of ["Stellaire", "???", "Obscur"]) {
    assert.ok(!names.includes(name), name);
  }
});
