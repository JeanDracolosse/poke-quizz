import assert from "node:assert/strict";
import { test } from "node:test";
import PokemonQueryBuilder, { toAnswer } from "../app/util/PokemonQueryBuilder.tsx";
import { USE_ITEM } from "../app/util/evolutionRules.tsx";
import { anEvolution, aPokemon, aResponse, ENGLISH, findNames, FRENCH, readFixture } from "./helpers.mjs";

/** Eevee's chain, with Vaporeon by stone and Espeon by happiness. */
const EEVEE_CHAIN = [
  { id: 133, evolves_from_species_id: null, pokemonevolutions: [] },
  { id: 134, evolves_from_species_id: 133, pokemonevolutions: [anEvolution({ evolution_trigger_id: USE_ITEM, evolution_item_id: 84 })] },
  { id: 196, evolves_from_species_id: 133, pokemonevolutions: [anEvolution({ min_happiness: 160 })] },
];

/** Charmander's chain, by level. */
const CHARMANDER_CHAIN = [
  { id: 4, evolves_from_species_id: null, pokemonevolutions: [] },
  { id: 5, evolves_from_species_id: 4, pokemonevolutions: [anEvolution({ min_level: 16 })] },
  { id: 6, evolves_from_species_id: 5, pokemonevolutions: [anEvolution({ min_level: 36 })] },
];

test("whenFormatReponse_thenSortsAnswersByNameWithTheirSpeciesName", () => {
  // Given
  const builder = new PokemonQueryBuilder();
  const response = aResponse(
    aPokemon({ id: 7 }),
    aPokemon({ id: 10034, speciesId: 6, formNames: [{ language_id: FRENCH, pokemon_name: "Méga 6" }] }),
    aPokemon({ id: 8, speciesNames: [{ language_id: FRENCH, name: "Évoli" }] }),
    aPokemon({ id: 9, speciesNames: [{ language_id: FRENCH, name: "Feunard" }] }),
  );

  // When
  const answers = builder.formatReponse(response, FRENCH);

  // Then
  assert.deepEqual(answers, [
    { name: "Espèce 7", speciesName: "Espèce 7", speciesId: 7 },
    { name: "Évoli", speciesName: "Évoli", speciesId: 8 },
    { name: "Feunard", speciesName: "Feunard", speciesId: 9 },
    { name: "Méga 6", speciesName: "Espèce 6", speciesId: 6 },
  ]);
});

test("whenFormatReponse_thenReturnsNamesInRequestedLanguage", () => {
  // Given
  const builder = new PokemonQueryBuilder();
  const response = aResponse(aPokemon({ id: 1 }), aPokemon({ id: 2, formNames: [{ language_id: FRENCH, pokemon_name: "Forme 2" }] }));

  // When
  const names = findNames(builder, response, FRENCH);

  // Then
  assert.deepEqual(names, ["Espèce 1", "Forme 2"]);
});

test("whenFormatReponseWithoutFrenchFormName_thenUsesSpeciesName", () => {
  // Given
  const builder = new PokemonQueryBuilder();
  const response = aResponse(aPokemon({ id: 3, formNames: [{ language_id: ENGLISH, pokemon_name: "Form 3" }] }));

  // When
  const names = findNames(builder, response, FRENCH);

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
  const names = findNames(builder, response, FRENCH);

  // Then
  assert.deepEqual(names, ["Form 4", "Species 3"]);
});

test("whenBuild_thenRequestsFieldsUsedToChooseForms", () => {
  // Given
  const builder = new PokemonQueryBuilder();

  // When
  const fields = builder.build().query.split("pokemonforms {")[1];

  // Then
  assert.match(fields, /^\s+id\s+is_default\s+is_battle_only\s+is_mega\s+version_group_id\s/);
});

test("whenBuild_thenRequestsFrenchAndEnglishNamesOnly", () => {
  // Given
  const builder = new PokemonQueryBuilder();

  // When
  const { query } = builder.build();

  // Then
  assert.match(query, /pokemonformnames\(where: \{ language_id: \{ _in: \[5, 9\] \} \}\) \{/);
  assert.match(query, /pokemonspeciesnames\(where: \{ language_id: \{ _in: \[5, 9\] \} \}\) \{/);
});

test("whenFormatReponseWithBattleOnlyFirstForm_thenUsesFirstNormalForm", () => {
  // Given
  const builder = new PokemonQueryBuilder();
  const recorded = readFixture("reserve").mixedBattleOnly.filter(pokemon => [421, 716].includes(pokemon.id));

  // When
  const names = findNames(builder, aResponse(...recorded), FRENCH);

  // Then
  assert.deepEqual(names, ["Ceriflor Couvert", "Xerneas Paisible"]);
});

test("whenFormatReponseWithBattleOnlyFirstForm_thenUsesGenerationOfFirstNormalForm", () => {
  // Given
  const builder = new PokemonQueryBuilder().withGeneration(6);
  const pokemon = aPokemon({ id: 716, generations: [6] });
  pokemon.pokemonforms.unshift({ id: 1, is_default: false, is_battle_only: true, is_mega: false, pokemonformgenerations: [{ generation_id: 7 }], pokemonformnames: [] });

  // When
  const names = findNames(builder, aResponse(pokemon), FRENCH);

  // Then
  assert.deepEqual(names, ["Espèce 716"]);
});

test("whenBuild_thenSendsFilterAsVariable", () => {
  // Given
  const builder = new PokemonQueryBuilder();

  // When
  const { query } = builder.build();

  // Then
  assert.match(query, /query Answers\(\$where: pokemon_bool_exp!\)/);
  assert.match(query, /pokemon\(where: \$where, order_by: \{ id: asc \}\)/);
});

test("whenBuildWithoutCriteria_thenFiltersNothing", () => {
  // Given
  const builder = new PokemonQueryBuilder();

  // When
  const { variables } = builder.build();

  // Then
  assert.deepEqual(variables, { where: { _and: [] } });
});

test("whenBuildWithSeveralValues_thenRequiresAllOfThem", () => {
  // Given
  const builder = new PokemonQueryBuilder()
    .withType(10).withType(3).withAbility(66).withAbility(94).withMove(1).withMove(2).withEggGroup(1).withEggGroup(14);

  // When
  const conditions = builder.build().variables.where._and;

  // Then
  assert.deepEqual(conditions, [
    ...[10, 3].map(id => ({ _or: [{ pokemontypes: { type: { id: { _eq: id } } } }, { id: { _in: [493, 773] } }] })),
    ...[66, 94].map(id => ({ pokemonabilities: { ability: { id: { _eq: id } } } })),
    ...[1, 2].map(id => ({ pokemonmoves: { move: { id: { _eq: id } } } })),
    ...[1, 14].map(id => ({ pokemonspecy: { pokemonegggroups: { egggroup: { id: { _eq: id } } } } })),
  ]);
});

test("whenBuildWithSpeciesCriteria_thenAddsOneConditionEach", () => {
  // Given
  const builder = new PokemonQueryBuilder()
    .withEggGroup(1).withColor(8).withShape(2).withHabitat(3).withBaby(true).withLegendary(false).withMythical(true);

  // When
  const conditions = builder.build().variables.where._and;

  // Then
  assert.deepEqual(conditions, [
    { pokemonspecy: { pokemonegggroups: { egggroup: { id: { _eq: 1 } } } } },
    { pokemonspecy: { pokemoncolor: { id: { _eq: 8 } } } },
    { pokemonspecy: { pokemonshape: { id: { _eq: 2 } } } },
    { pokemonspecy: { pokemonhabitat: { id: { _eq: 3 } } } },
    { pokemonspecy: { is_baby: { _eq: true } } },
    { pokemonspecy: { is_legendary: { _eq: false } } },
    { pokemonspecy: { is_mythical: { _eq: true } } },
  ]);
});

test("whenBuildWithGenerationNine_thenFiltersOnFormsWithoutGenerationRows", () => {
  // Given
  const builder = new PokemonQueryBuilder().withGeneration(9);

  // When
  const conditions = builder.build().variables.where._and;

  // Then
  assert.deepEqual(conditions, [{ pokemonforms: { _not: { pokemonformgenerations: {} } } }]);
});

test("whenBuildWithOtherGeneration_thenFiltersOnItsId", () => {
  // Given
  const builder = new PokemonQueryBuilder().withGeneration(8);

  // When
  const conditions = builder.build().variables.where._and;

  // Then
  assert.deepEqual(conditions, [{ pokemonforms: { pokemonformgenerations: { generation_id: { _eq: 8 } } } }]);
});

test("whenFormatReponseWithGenerationNine_thenKeepsOnlyPokemonIntroducedInIt", () => {
  // Given
  const builder = new PokemonQueryBuilder().withGeneration(9);
  const response = aResponse(aPokemon({ id: 1, generations: [1, 8] }), aPokemon({ id: 906, generations: [] }));

  // When
  const names = findNames(builder, response, FRENCH);

  // Then
  assert.deepEqual(names, ["Espèce 906"]);
});

test("whenFormatReponseWithOlderGeneration_thenExcludesGenerationNine", () => {
  // Given
  const builder = new PokemonQueryBuilder().withGeneration(1);
  const response = aResponse(aPokemon({ id: 1, generations: [1, 8] }), aPokemon({ id: 906, generations: [] }));

  // When
  const names = findNames(builder, response, FRENCH);

  // Then
  assert.deepEqual(names, ["Espèce 1"]);
});

test("whenFormatReponseWithRecordedGenerationNine_thenKeepsPaldeanFormsAndExcludesAlcremie", () => {
  // Given
  const builder = new PokemonQueryBuilder().withGeneration(9);
  const recorded = [...readFixture("forms").pokemon, ...readFixture("reserve").noRowsBase]
    .filter(pokemon => [906, 1025, 10253, 869].includes(pokemon.id));

  // When
  const names = findNames(builder, aResponse(...recorded), FRENCH);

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
  const names = findNames(builder, response, FRENCH);

  // Then
  assert.deepEqual(names, ["Espèce 38", "Feunard d'Alola"]);
});

test("whenFormatReponseWithUnreachableSpecies_thenExcludesIt", () => {
  // Given
  const builder = new PokemonQueryBuilder().withEvolutionStage(2);
  const chain = [{ id: 1, evolves_from_species_id: null }, { id: 3, evolves_from_species_id: 2 }];
  const response = aResponse(aPokemon({ id: 3, chain }));

  // When
  const names = findNames(builder, response, FRENCH);

  // Then
  assert.deepEqual(names, []);
});

test("whenFormatReponseWithStageAndNullChain_thenExcludesPokemon", () => {
  // Given
  const builder = new PokemonQueryBuilder().withEvolutionStage(1);
  const response = aResponse(aPokemon({ id: 1 }), aPokemon({ id: 2, chain: null }));

  // When
  const names = findNames(builder, response, FRENCH);

  // Then
  assert.deepEqual(names, ["Espèce 1"]);
});

for (const [evolves, expected] of [[true, []], [false, ["Espèce 2"]]]) {
  test(`whenFormatReponseWithEvolve${evolves}AndNullChain_thenTreatsItAsNotEvolving`, () => {
    // Given
    const builder = new PokemonQueryBuilder().withEvolve(evolves);
    const response = aResponse(aPokemon({ id: 2, chain: null }));

    // When
    const names = findNames(builder, response, FRENCH);

    // Then
    assert.deepEqual(names, expected);
  });
}

test("whenBuildWithoutEvolutionCriterion_thenOmitsChainAndStats", () => {
  // Given
  const builder = new PokemonQueryBuilder().withColor(8).withStat(1, 50);

  // When
  const { query } = builder.build();

  // Then
  assert.doesNotMatch(query, /evolutionchain|pokemonstats/);
});

for (const [name, addCriterion] of [
  ["Evolve", builder => builder.withEvolve(true)],
  ["EvolutionStage", builder => builder.withEvolutionStage(2)],
]) {
  test(`whenBuildWith${name}_thenRequestsChainWithoutEvolutions`, () => {
    // Given
    const builder = addCriterion(new PokemonQueryBuilder());

    // When
    const { query } = builder.build();

    // Then
    assert.match(query, /evolutionchain \{\s+pokemonspecies \{\s+id\s+evolves_from_species_id\s+\}/);
    assert.doesNotMatch(query, /pokemonevolutions/);
  });
}

for (const [name, addCriterion] of [
  ["EvolutionMethod", builder => builder.withEvolutionMethod("item")],
  ["EvolutionLevel", builder => builder.withEvolutionLevel(16)],
]) {
  test(`whenBuildWith${name}_thenRequestsEvolutionsOfChain`, () => {
    // Given
    const builder = addCriterion(new PokemonQueryBuilder());

    // When
    const { query } = builder.build();

    // Then
    assert.match(query, /evolutionchain \{\s+pokemonspecies \{\s+id\s+evolves_from_species_id\s+pokemonevolutions \{\s+evolution_trigger_id/);
  });
}

test("whenBuildWithEvolutionMethod_thenPrefiltersChain", () => {
  // Given
  const builder = new PokemonQueryBuilder().withEvolutionMethod("trade").withEvolutionMethod("other");

  // When
  const conditions = builder.build().variables.where._and;

  // Then
  assert.deepEqual(conditions, [
    { pokemonspecy: { evolutionchain: { pokemonspecies: { pokemonevolutions: { evolution_trigger_id: { _eq: 2 } } } } } },
  ]);
});

test("whenBuildWithEvolutionLevel_thenPrefiltersChain", () => {
  // Given
  const builder = new PokemonQueryBuilder().withEvolutionLevel(16);

  // When
  const conditions = builder.build().variables.where._and;

  // Then
  assert.deepEqual(conditions, [
    { pokemonspecy: { evolutionchain: { pokemonspecies: { pokemonevolutions: { min_level: { _eq: 16 } } } } } },
  ]);
});

test("whenFormatReponseWithEvolutionMethod_thenMatchesAnyNextEvolution", () => {
  // Given
  const eevee = aPokemon({ id: 133, chain: EEVEE_CHAIN });
  const response = aResponse(eevee, aPokemon({ id: 4, chain: CHARMANDER_CHAIN }));

  // When
  const names = ["item", "happiness", "level"].map(method =>
    findNames(new PokemonQueryBuilder().withEvolutionMethod(method), response, FRENCH));

  // Then
  assert.deepEqual(names, [["Espèce 133"], ["Espèce 133"], ["Espèce 4"]]);
});

test("whenFormatReponseWithSeveralEvolutionMethods_thenRequiresAllOfThem", () => {
  // Given
  const builder = new PokemonQueryBuilder().withEvolutionMethod("item").withEvolutionMethod("level");
  const response = aResponse(aPokemon({ id: 133, chain: EEVEE_CHAIN }));

  // When
  const names = findNames(builder, response, FRENCH);

  // Then
  assert.deepEqual(names, []);
});

test("whenFormatReponseWithEvolutionMethod_thenExcludesFinalStagesAndMegas", () => {
  // Given
  const builder = new PokemonQueryBuilder().withEvolutionMethod("item");
  const mega = aPokemon({ id: 10001, speciesId: 133, chain: EEVEE_CHAIN });
  mega.pokemonforms[0].is_mega = true;
  const response = aResponse(aPokemon({ id: 134, chain: EEVEE_CHAIN }), mega);

  // When
  const names = findNames(builder, response, FRENCH);

  // Then
  assert.deepEqual(names, []);
});

test("whenFormatReponseWithEvolutionLevel_thenMatchesExactLevelOnly", () => {
  // Given
  const response = aResponse(
    aPokemon({ id: 4, chain: CHARMANDER_CHAIN }),
    aPokemon({ id: 5, chain: CHARMANDER_CHAIN }),
    aPokemon({ id: 133, chain: EEVEE_CHAIN }),
  );

  // When
  const names = [16, 17, 36].map(level =>
    findNames(new PokemonQueryBuilder().withEvolutionLevel(level), response, FRENCH));

  // Then
  assert.deepEqual(names, [["Espèce 4"], [], ["Espèce 5"]]);
});

test("whenFormatReponseWithEvolutionMethodAndLevel_thenRequiresOneEvolutionWithBoth", () => {
  // Given
  const kirliaChain = [
    { id: 280, evolves_from_species_id: null, pokemonevolutions: [] },
    { id: 281, evolves_from_species_id: 280, pokemonevolutions: [anEvolution({ min_level: 20 })] },
    { id: 282, evolves_from_species_id: 281, pokemonevolutions: [anEvolution({ min_level: 30 })] },
    { id: 475, evolves_from_species_id: 281, pokemonevolutions: [anEvolution({ evolution_trigger_id: USE_ITEM, evolution_item_id: 109 })] },
  ];
  const response = aResponse(aPokemon({ id: 281, chain: kirliaChain }));

  // When
  const names = ["item", "level"].map(method =>
    findNames(new PokemonQueryBuilder().withEvolutionMethod(method).withEvolutionLevel(30), response, FRENCH));

  // Then
  assert.deepEqual(names, [[], ["Espèce 281"]]);
});

test("whenBuildWithStatBounds_thenAddsOneConditionPerStat", () => {
  // Given
  const builder = new PokemonQueryBuilder().withStat(1, 50, 100).withStat(6, undefined, 30).withStat(2);

  // When
  const conditions = builder.build().variables.where._and;

  // Then
  assert.deepEqual(conditions, [
    { pokemonstats: { stat_id: { _eq: 1 }, base_stat: { _gte: 50, _lte: 100 } } },
    { pokemonstats: { stat_id: { _eq: 6 }, base_stat: { _lte: 30 } } },
  ]);
});

test("whenBuildWithHeightAndWeight_thenFiltersInPokeApiUnits", () => {
  // Given
  // Meters and kilograms become decimeters and hectograms.
  const builder = new PokemonQueryBuilder().withHeight(1.5, 2).withWeight(undefined, 10.5).withHeight();

  // When
  const conditions = builder.build().variables.where._and;

  // Then
  assert.deepEqual(conditions, [
    { height: { _gte: 15, _lte: 20 } },
    { weight: { _lte: 105 } },
  ]);
});

test("whenBuildWithTotal_thenRequestsStatsWithoutFilter", () => {
  // Given
  const builder = new PokemonQueryBuilder().withTotal(500);

  // When
  const { query, variables } = builder.build();

  // Then
  assert.match(query, /pokemonstats \{\s+base_stat\s+\}/);
  assert.deepEqual(variables.where._and, []);
});

test("whenFormatReponseWithTotal_thenKeepsInclusiveRange", () => {
  // Given
  // Pikachu 320, Venusaur 525, Charizard 534.
  const builder = new PokemonQueryBuilder().withTotal(321, 525);
  const recorded = readFixture("bases").pokemon.filter(pokemon => [3, 6, 25].includes(pokemon.id));
  const response = aResponse(...recorded.map(({ id, pokemonstats }) => ({ ...aPokemon({ id }), pokemonstats })));

  // When
  const ids = builder.formatReponse(response, FRENCH).map(({ speciesId }) => speciesId);

  // Then
  assert.deepEqual(ids, [3]);
});
test("whenToAnswer_thenUsesFrenchNamesOfTheForm", () => {
  // Given
  const pokemon = aPokemon({
    id: 10100,
    speciesId: 26,
    formNames: [{ language_id: FRENCH, pokemon_name: "Raichu d'Alola" }],
    speciesNames: [{ language_id: FRENCH, name: "Raichu" }],
  });

  // When
  const answer = toAnswer([{ pokemon, form: pokemon.pokemonforms[0] }], FRENCH);

  // Then
  assert.deepEqual(answer, { name: "Raichu d'Alola", speciesName: "Raichu", speciesId: 26 });
});

test("whenToAnswerWithoutFrenchName_thenUsesEnglishName", () => {
  // Given
  const pokemon = aPokemon({ id: 1, speciesNames: [{ language_id: ENGLISH, name: "Bulbasaur" }] });

  // When
  const answer = toAnswer([{ pokemon, form: pokemon.pokemonforms[0] }], FRENCH);

  // Then
  assert.deepEqual(answer, { name: "Bulbasaur", speciesName: "Bulbasaur", speciesId: 1 });
});

test("whenToAnswerTypedForm_thenAddsTypeName", () => {
  // Given
  const pokemon = aPokemon({ id: 493, speciesNames: [{ language_id: FRENCH, name: "Arceus" }] });

  // When
  const answer = toAnswer([{ pokemon, form: pokemon.pokemonforms[0], typeId: 10 }], FRENCH, { 10: "Feu" });

  // Then
  assert.equal(answer.name, "Arceus Feu");
});
