import assert from "node:assert/strict";
import { test } from "node:test";
import { getAbilities, getMoves, getTypes } from "../lib/PokemonDataList.tsx";

const FRENCH = 5;

test("whenGetMoves_thenAddsStatsAndFrenchDescription", () => {
  // Given
  const moves = getMoves(FRENCH);

  // When
  const [thunderbolt, swordsDance] = ["85", "14"].map(id => moves.find(move => move.id === id));

  // Then
  assert.equal(thunderbolt.details, "Électrik · Spéciale · Puissance 90 · Précision 100 % · PP 15");
  assert.equal(thunderbolt.description, "Une grosse décharge électrique frappe la cible. Peut aussi la paralyser.");
  assert.equal(swordsDance.details, "Normal · Statut · PP 20");
});

test("whenGetMoves_thenJoinsWrappedDescriptionLines", () => {
  // Given

  // When
  const descriptions = getMoves(FRENCH).map(move => move.description).filter(Boolean);

  // Then
  assert.ok(descriptions.length > 800);
  assert.deepEqual(descriptions.filter(text => /[\n­]| {2}/.test(text)), []);
});

test("whenGetAbilities_thenAddsFrenchDescription", () => {
  // Given

  // When
  const stench = getAbilities(FRENCH).find(ability => ability.id === "1");

  // Then
  assert.match(stench.description, /^\S.*\S$/);
  assert.doesNotMatch(stench.description, /[A-Z]{4}/);
});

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
