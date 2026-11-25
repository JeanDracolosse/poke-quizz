import assert from "node:assert/strict";
import { test } from "node:test";
import PokemonQueryBuilder from "../app/util/PokemonQueryBuilder.tsx";
import { aPokemon, aResponse, ENGLISH, FRENCH, readFixture } from "./helpers.mjs";

test("whenFormatReponse_thenReturnsNamesInRequestedLanguage", () => {
  // Given
  const builder = new PokemonQueryBuilder();
  const response = aResponse(aPokemon({ id: 1 }), aPokemon({ id: 2, formNames: [{ language_id: FRENCH, pokemon_name: "Forme 2" }] }));

  // When
  const names = builder.formatReponse(response, FRENCH);

  // Then
  assert.deepEqual(names, ["Espèce 1", "Forme 2"]);
});

test("whenFormatReponseWithoutFrenchFormName_thenUsesSpeciesName", () => {
  // Given
  const builder = new PokemonQueryBuilder();
  const response = aResponse(aPokemon({ id: 3, formNames: [{ language_id: ENGLISH, pokemon_name: "Form 3" }] }));

  // When
  const names = builder.formatReponse(response, FRENCH);

  // Then
  assert.deepEqual(names, ["Espèce 3"]);
});

test("whenFormatReponseWithoutAnyFrenchName_thenUsesEnglishName", () => {
  // Given
  const builder = new PokemonQueryBuilder();
  const response = aResponse(
    aPokemon({ id: 3, speciesNames: [{ language_id: ENGLISH, name: "Species 3" }] }),
    aPokemon({
      id: 4,
      formNames: [{ language_id: ENGLISH, pokemon_name: "Form 4" }],
      speciesNames: [{ language_id: ENGLISH, name: "Species 4" }],
    }),
  );

  // When
  const names = builder.formatReponse(response, FRENCH);

  // Then
  assert.deepEqual(names, ["Species 3", "Form 4"]);
});

test("whenBuild_thenRequestsFieldsUsedToChooseForms", () => {
  // Given
  const builder = new PokemonQueryBuilder();

  // When
  const fields = builder.build().split("pokemonforms {")[1];

  // Then
  assert.match(fields, /^\s+id\s+is_default\s+is_battle_only\s+is_mega\s+version_group_id\s/);
});

test("whenBuild_thenRequestsFrenchAndEnglishNamesOnly", () => {
  // Given
  const builder = new PokemonQueryBuilder();

  // When
  const query = builder.build();

  // Then
  assert.match(query, /pokemonformnames\(where: \{ language_id: \{ _in: \[5, 9\] \} \}\) \{/);
  assert.match(query, /pokemonspeciesnames\(where: \{ language_id: \{ _in: \[5, 9\] \} \}\) \{/);
});

test("whenFormatReponseWithBattleOnlyFirstForm_thenUsesFirstNormalForm", () => {
  // Given
  const builder = new PokemonQueryBuilder();
  const recorded = readFixture("reserve").mixedBattleOnly.filter(pokemon => [421, 716].includes(pokemon.id));

  // When
  const names = builder.formatReponse(aResponse(...recorded), FRENCH);

  // Then
  assert.deepEqual(names, ["Ceriflor Couvert", "Xerneas Paisible"]);
});

test("whenFormatReponseWithBattleOnlyFirstForm_thenUsesGenerationOfFirstNormalForm", () => {
  // Given
  const builder = new PokemonQueryBuilder().withGeneration(6);
  const pokemon = aPokemon({ id: 716, generations: [6] });
  pokemon.pokemonforms.unshift({ id: 1, is_default: false, is_battle_only: true, is_mega: false, pokemonformgenerations: [{ generation_id: 7 }], pokemonformnames: [] });

  // When
  const names = builder.formatReponse(aResponse(pokemon), FRENCH);

  // Then
  assert.deepEqual(names, ["Espèce 716"]);
});

test("whenBuildWithSeveralValues_thenRequiresAllOfThem", () => {
  // Given
  const builder = new PokemonQueryBuilder()
    .withType(10).withType(3).withAbility(66).withAbility(94).withMove(1).withMove(2).withEggGroup(1).withEggGroup(14);

  // When
  const query = builder.build();

  // Then
  for (const id of [10, 3]) {
    assert.ok(query.includes(`{ _or: [{ pokemontypes: { type: { id: { _eq: ${id} } } } }, { id: { _in: [493, 773] } }] }`));
  }
  for (const id of [66, 94]) {
    assert.ok(query.includes(`{ pokemonabilities: { ability: { id: { _eq: ${id} } } } }`));
  }
  for (const id of [1, 2]) {
    assert.ok(query.includes(`{ pokemonmoves: { move: { id: { _eq: ${id} } } } }`));
  }
  for (const id of [1, 14]) {
    assert.ok(query.includes(`{ pokemonspecy: { pokemonegggroups: { egggroup: { id: { _eq: ${id} } } } } }`));
  }
  assert.equal(query.split("_and:").length, 2);
});

test("whenBuildWithEggGroupAndColor_thenKeepsBoth", () => {
  // Given
  const builder = new PokemonQueryBuilder().withEggGroup(1).withColor(8);

  // When
  const query = builder.build();

  // Then
  assert.ok(query.includes("pokemonspecy: { pokemoncolor: { id: { _eq: 8 } } }"));
  assert.ok(query.includes("{ pokemonspecy: { pokemonegggroups: { egggroup: { id: { _eq: 1 } } } } }"));
});

test("whenBuildWithGenerationNine_thenFiltersOnFormsWithoutGenerationRows", () => {
  // Given
  const builder = new PokemonQueryBuilder().withGeneration(9);

  // When
  const query = builder.build();

  // Then
  assert.match(query, /pokemonforms: \{ _not: \{ pokemonformgenerations: \{ {2}\} \} \}/);
});

test("whenBuildWithOtherGeneration_thenFiltersOnItsId", () => {
  // Given
  const builder = new PokemonQueryBuilder().withGeneration(8);

  // When
  const query = builder.build();

  // Then
  assert.match(query, /generation_id: \{ _eq: 8 \}/);
});

test("whenFormatReponseWithGenerationNine_thenKeepsOnlyPokemonIntroducedInIt", () => {
  // Given
  const builder = new PokemonQueryBuilder().withGeneration(9);
  const response = aResponse(aPokemon({ id: 1, generations: [1, 8] }), aPokemon({ id: 906, generations: [] }));

  // When
  const names = builder.formatReponse(response, FRENCH);

  // Then
  assert.deepEqual(names, ["Espèce 906"]);
});

test("whenFormatReponseWithOlderGeneration_thenExcludesGenerationNine", () => {
  // Given
  const builder = new PokemonQueryBuilder().withGeneration(1);
  const response = aResponse(aPokemon({ id: 1, generations: [1, 8] }), aPokemon({ id: 906, generations: [] }));

  // When
  const names = builder.formatReponse(response, FRENCH);

  // Then
  assert.deepEqual(names, ["Espèce 1"]);
});

test("whenFormatReponseWithRecordedGenerationNine_thenKeepsPaldeanFormsAndExcludesAlcremie", () => {
  // Given
  const builder = new PokemonQueryBuilder().withGeneration(9);
  const recorded = [...readFixture("forms").pokemon, ...readFixture("reserve").noRowsBase]
    .filter(pokemon => [906, 1025, 10253, 869].includes(pokemon.id));

  // When
  const names = builder.formatReponse(aResponse(...recorded), FRENCH);

  // Then
  assert.deepEqual(new Set(names), new Set(["Poussacha", "Pêchaminus", "Axoloto de Paldea"]));
});

test("whenFormatReponseWithEvolutionStage_thenKeepsAlternateForms", () => {
  // Given
  const builder = new PokemonQueryBuilder().withEvolutionStage(2);
  const chain = [{ id: 37, evolves_from_species_id: null }, { id: 38, evolves_from_species_id: 37 }];
  const response = aResponse(
    aPokemon({ id: 10103, speciesId: 37, chain }),
    aPokemon({ id: 38, chain }),
    aPokemon({ id: 10104, speciesId: 38, chain, formNames: [{ language_id: FRENCH, pokemon_name: "Feunard d'Alola" }] }),
  );

  // When
  const names = builder.formatReponse(response, FRENCH);

  // Then
  assert.deepEqual(names, ["Espèce 38", "Feunard d'Alola"]);
});

test("whenFormatReponseWithUnreachableSpecies_thenExcludesIt", () => {
  // Given
  const builder = new PokemonQueryBuilder().withEvolutionStage(2);
  const chain = [{ id: 1, evolves_from_species_id: null }, { id: 3, evolves_from_species_id: 2 }];
  const response = aResponse(aPokemon({ id: 3, chain }));

  // When
  const names = builder.formatReponse(response, FRENCH);

  // Then
  assert.deepEqual(names, []);
});

test("whenFormatReponseWithStageAndNullChain_thenExcludesPokemon", () => {
  // Given
  const builder = new PokemonQueryBuilder().withEvolutionStage(1);
  const response = aResponse(aPokemon({ id: 1 }), aPokemon({ id: 2, chain: null }));

  // When
  const names = builder.formatReponse(response, FRENCH);

  // Then
  assert.deepEqual(names, ["Espèce 1"]);
});

for (const [evolves, expected] of [[true, []], [false, ["Espèce 2"]]]) {
  test(`whenFormatReponseWithEvolve${evolves}AndNullChain_thenTreatsItAsNotEvolving`, () => {
    // Given
    const builder = new PokemonQueryBuilder().withEvolve(evolves);
    const response = aResponse(aPokemon({ id: 2, chain: null }));

    // When
    const names = builder.formatReponse(response, FRENCH);

    // Then
    assert.deepEqual(names, expected);
  });
}
