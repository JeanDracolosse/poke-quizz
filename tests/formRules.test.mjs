import assert from "node:assert/strict";
import { test } from "node:test";
import PokemonQueryBuilder from "../app/util/PokemonQueryBuilder.tsx";
import {
  DUPLICATE_FORMS,
  DUPLICATES_OF_OLDER_FORMS,
  EXCLUDED_POKEMON_IDS,
  NOT_EVOLVING_POKEMON_IDS,
  TYPED_FORM_POKEMON_IDS,
} from "../app/util/formRules.tsx";
import { aResponse, findNames, FRENCH, readFixture } from "./helpers.mjs";

const FIRE = 10;
const NORMAL = 1;
const TYPE_NAMES = { 1: "Normal", 10: "Feu", 11: "Eau" };

const recorded = [...readFixture("bases").pokemon, ...readFixture("alternates").pokemon];

function battleKey(pokemon) {
  const stats = pokemon.pokemonstats.toSorted((a, b) => a.stat.id - b.stat.id).map(stat => stat.base_stat);
  const types = pokemon.pokemontypes.map(({ type }) => type.id).sort((a, b) => a - b);
  return `${pokemon.pokemonspecy.id}/${stats}/${types}`;
}

// The recorded species have no French name or chain: only form names matter here.
function respond(builder, pokemon) {
  const complete = pokemon.map(p => ({
    ...p,
    // Defaults first: a test's own chain replaces the empty one.
    pokemonspecy: { evolutionchain: null, pokemonspeciesnames: [{ language_id: FRENCH, name: `Espèce ${p.pokemonspecy.id}` }], ...p.pokemonspecy },
  }));
  return findNames(builder, aResponse(...complete), FRENCH, TYPE_NAMES);
}

const ofSpecies = id => recorded.filter(pokemon => pokemon.pokemonspecy.id === id);
const byId = (...ids) => recorded.filter(pokemon => ids.includes(pokemon.id));

test("whenComparingRecordedForms_thenDuplicatesAreThoseWithSameStatsAndTypes", () => {
  // Given
  const groups = [...Map.groupBy(recorded, battleKey).values()].filter(group => group.length > 1);

  // When
  const expected = groups.map(([kept, ...duplicates]) => [kept.id, duplicates.map(({ id }) => id)]);

  // Then
  assert.deepEqual(DUPLICATE_FORMS, Object.fromEntries(expected));
});

test("whenBuild_thenKeepsBattleOnlyForms", () => {
  // Given
  const builder = new PokemonQueryBuilder();

  // When
  const { variables } = builder.build();

  // Then
  assert.doesNotMatch(JSON.stringify(variables), /is_battle_only/);
});

test("whenFormatReponse_thenCountsFormsWithOwnStatsOrTypes", () => {
  // Given

  // When
  const koraidon = respond(new PokemonQueryBuilder(), ofSpecies(1007));
  const zygarde = respond(new PokemonQueryBuilder(), ofSpecies(718));
  const charizard = respond(new PokemonQueryBuilder(), ofSpecies(6));

  // Then
  assert.deepEqual(koraidon, [
    "Koraidon Forme Finale / Koraidon Forme Limitée / Koraidon Forme de Course / Koraidon Forme de Nage / Koraidon Forme de Vol",
  ]);
  assert.deepEqual(new Set(zygarde), new Set(["Zygarde Forme 50 %", "Zygarde Forme 10 %", "Zygarde Forme Parfaite", "Méga-Zygarde"]));
  assert.equal(zygarde.length, 4);
  assert.deepEqual(charizard, ["Espèce 6 / Dracaufeu Gigamax", "Méga-Dracaufeu X", "Méga-Dracaufeu Y"]);
});

test("whenFormatReponseWithOnlyDuplicates_thenCountsThemOnceWithAllNames", () => {
  // Given
  const onlyDuplicates = byId(10264, 10265);

  // When
  const names = respond(new PokemonQueryBuilder(), onlyDuplicates);

  // Then
  assert.deepEqual(names, ["Koraidon Forme Limitée / Koraidon Forme de Course"]);
});

test("whenFormatReponseWithDuplicateBeforeItsMainForm_thenNamesMainFormFirst", () => {
  // Given
  const reversed = byId(1007, 10264).reverse();

  // When
  const names = respond(new PokemonQueryBuilder(), reversed);

  // Then
  assert.deepEqual(names, ["Koraidon Forme Finale / Koraidon Forme Limitée"]);
});

// Sets the species name, and an empty chain when there is none.
function withSpeciesName(pokemon, name) {
  return pokemon.map(p => ({
    ...p, pokemonspecy: { evolutionchain: null, ...p.pokemonspecy, pokemonspeciesnames: [{ language_id: FRENCH, name }] },
  }));
}

test("whenFormatReponseWithDuplicates_thenAcceptsEachFormName", () => {
  // Given
  const koraidon = withSpeciesName(byId(1007, 10264), "Koraidon");

  // When
  const [answer] = new PokemonQueryBuilder().formatReponse(aResponse(...koraidon), FRENCH);

  // Then
  assert.deepEqual(answer.formNames, ["Koraidon Forme Finale", "Koraidon Forme Limitée"]);
});

test("whenFormatReponseWithFormOutsideDuplicates_thenHasNoFormNames", () => {
  // Given
  const megaCharizardX = withSpeciesName(byId(10034), "Dracaufeu");

  // When
  const answers = new PokemonQueryBuilder().formatReponse(aResponse(...megaCharizardX), FRENCH);

  // Then
  assert.equal(Object.values(DUPLICATE_FORMS).flat().includes(10034) || 10034 in DUPLICATE_FORMS, false);
  assert.deepEqual(answers.map(({ formNames }) => formNames), [undefined]);
});

test("whenFormatReponseWithGeneration_thenIgnoresDuplicatesOfOlderForms", () => {
  // Given
  const gigantamaxAndCap = byId(10196, 10094);

  // When
  const ninth = respond(new PokemonQueryBuilder().withGeneration(9), gigantamaxAndCap);
  const seventh = respond(new PokemonQueryBuilder().withGeneration(7), gigantamaxAndCap);

  // Then
  assert.deepEqual([...ninth, ...seventh], []);
});

test("whenFormatReponseWithGeneration_thenKeepsDuplicatesOfFormsOfSameGeneration", () => {
  // Given
  const blueBasculin = byId(10016);
  const lowKeyToxtricity = byId(10184);

  // When
  const fifth = respond(new PokemonQueryBuilder().withGeneration(5), blueBasculin);
  const eighth = respond(new PokemonQueryBuilder().withGeneration(8), lowKeyToxtricity);

  // Then
  assert.deepEqual([...fifth, ...eighth], ["Bargantua Bleu", "Salarsen Forme Grave"]);
});

test("whenComparingRecordedGenerations_thenListsDuplicatesOfOlderForms", () => {
  // Given
  const generationOf = pokemon => {
    const form = pokemon.pokemonforms.find(({ is_default }) => is_default) ?? pokemon.pokemonforms[0];
    const withoutRows = form.version_group_id >= 25 ? 9 : 8;
    return Math.min(...form.pokemonformgenerations.map(({ generation_id }) => generation_id), withoutRows);
  };

  // When
  const expected = Object.entries(DUPLICATE_FORMS).flatMap(([mainId, duplicateIds]) => {
    const [main] = byId(Number(mainId));
    return byId(...duplicateIds).filter(pokemon => generationOf(pokemon) > generationOf(main)).map(({ id }) => id);
  });

  // Then
  assert.deepEqual(new Set(DUPLICATES_OF_OLDER_FORMS), new Set(expected));
});

test("whenCheckingRecordedLearnsets_thenOnlyDuplicatesHaveNoMoves", () => {
  // Given
  const duplicateIds = Object.values(DUPLICATE_FORMS).flat();

  // When
  const { withoutMoves } = readFixture("learnsets");

  // Then
  assert.equal(withoutMoves.length, 34);
  assert.deepEqual(withoutMoves.filter(({ id }) => !duplicateIds.includes(id)), []);
});

test("whenFormatReponseWithFormsInAnyOrder_thenUsesSameForm", () => {
  // Given
  const pokemon = byId(869, 716, 421);
  const reversed = pokemon.map(p => ({ ...p, pokemonforms: p.pokemonforms.toReversed() }));

  // When
  const names = respond(new PokemonQueryBuilder(), reversed);
  const eighth = respond(new PokemonQueryBuilder().withGeneration(8), reversed);

  // Then
  assert.deepEqual(names, respond(new PokemonQueryBuilder(), pokemon));
  assert.deepEqual(eighth, ["Charmilly Lait Vanille Fraise en Sucre"]);
});

function withChain(pokemon, ...chain) {
  return pokemon.map(p => ({ ...p, pokemonspecy: { ...p.pokemonspecy, evolutionchain: { pokemonspecies: chain } } }));
}

test("whenFormatReponseWithEvolve_thenTreatsMegasAsFinal", () => {
  // Given
  const floette = withChain(
    byId(670, 10296),
    { id: 669, evolves_from_species_id: null }, { id: 670, evolves_from_species_id: 669 }, { id: 671, evolves_from_species_id: 670 },
  );

  // When
  const final = respond(new PokemonQueryBuilder().withEvolve(false), floette);
  const evolving = respond(new PokemonQueryBuilder().withEvolve(true), floette);

  // Then
  assert.deepEqual(final, ["Méga-Floette"]);
  assert.equal(evolving.length, 1);
});

test("whenFormatReponseWithEvolve_thenKeepsGigantamaxWithItsMainForm", () => {
  // Given
  const pikachu = withChain(byId(25, 10199), { id: 25, evolves_from_species_id: 172 }, { id: 26, evolves_from_species_id: 25 });

  // When
  const final = respond(new PokemonQueryBuilder().withEvolve(false), pikachu);

  // Then
  assert.deepEqual(final, []);
});

test("whenFormatReponseWithEvolve_thenUsesEvolutionOfEachRegionalForm", () => {
  // Given
  const rules = [
    { speciesId: 83, finalId: 83, evolvingId: 10166, evolvedSpeciesId: 865 },
    { speciesId: 122, finalId: 122, evolvingId: 10168, evolvedSpeciesId: 866 },
    { speciesId: 211, finalId: 211, evolvingId: 10234, evolvedSpeciesId: 904 },
    { speciesId: 222, finalId: 222, evolvingId: 10173, evolvedSpeciesId: 864 },
    { speciesId: 264, finalId: 264, evolvingId: 10175, evolvedSpeciesId: 862 },
    { speciesId: 550, finalId: 550, evolvingId: 10247, evolvedSpeciesId: 902 },
    { speciesId: 550, finalId: 10016, evolvingId: 10247, evolvedSpeciesId: 902 },
    { speciesId: 670, finalId: 10061, evolvingId: 670, evolvedSpeciesId: 671 },
  ];
  assert.deepEqual(new Set(rules.map(({ finalId }) => finalId)), new Set(NOT_EVOLVING_POKEMON_IDS));

  for (const { speciesId, finalId, evolvingId, evolvedSpeciesId } of rules) {
    const pokemon = withChain(
      byId(finalId, evolvingId),
      { id: speciesId, evolves_from_species_id: null }, { id: evolvedSpeciesId, evolves_from_species_id: speciesId },
    );
    const nameOf = id => respond(new PokemonQueryBuilder(), byId(id))[0];

    // When
    const final = respond(new PokemonQueryBuilder().withEvolve(false), pokemon);
    const evolving = respond(new PokemonQueryBuilder().withEvolve(true), pokemon);

    // Then
    assert.deepEqual(final, [nameOf(finalId)]);
    assert.deepEqual(evolving, [nameOf(evolvingId)]);
  }
});

test("whenFormatReponseWithGenerationNine_thenKeepsOnlyFormsOfItsVersionGroups", () => {
  // Given
  const withoutRows = recorded.filter(pokemon => pokemon.pokemonforms.some(form => form.pokemonformgenerations.length === 0));
  const generationNineIds = new Set(withoutRows.filter(p => p.pokemonforms[0].version_group_id >= 25).map(p => p.id));

  // When
  const kept = withoutRows.filter(pokemon => respond(new PokemonQueryBuilder().withGeneration(9), [pokemon]).length > 0);

  // Then
  assert.ok(kept.length > 60);
  assert.deepEqual(kept.filter(pokemon => !generationNineIds.has(pokemon.id)).map(({ name }) => name), []);
});

test("whenFormatReponse_thenExcludesFormsOutOfPlayersBattles", () => {
  // Given
  const excluded = byId(...EXCLUDED_POKEMON_IDS);

  // When
  const names = respond(new PokemonQueryBuilder(), excluded);

  // Then
  assert.equal(excluded.length, 4);
  assert.deepEqual(names, []);
});

test("whenFormatReponse_thenCountsArceusAndSilvallyOncePerType", () => {
  // Given

  // When
  const arceus = respond(new PokemonQueryBuilder(), ofSpecies(493));
  const silvally = respond(new PokemonQueryBuilder(), ofSpecies(773));

  // Then
  assert.deepEqual([arceus.length, silvally.length], [18, 18]);
  assert.ok(arceus.includes("Arceus Feu") && arceus.includes("Arceus Normal") && !arceus.includes("Arceus ???"));
  assert.ok(silvally.includes("Espèce 773 Feu") && silvally.includes("Espèce 773 Normal"));
});

test("whenBuildWithType_thenAlsoRequestsPokemonWithTypedForms", () => {
  // Given
  const builder = new PokemonQueryBuilder().withType(FIRE);

  // When
  const conditions = builder.build().variables.where._and;

  // Then
  assert.deepEqual(TYPED_FORM_POKEMON_IDS, [493, 773]);
  assert.deepEqual(conditions, [{ _or: [{ pokemontypes: { type: { id: { _eq: FIRE } } } }, { id: { _in: [493, 773] } }] }]);
});

test("whenFormatReponseWithType_thenKeepsOnlyMatchingTypedForms", () => {
  // Given
  const pokemon = [...ofSpecies(493), ...ofSpecies(773), ...byId(6)];

  // When
  const fire = respond(new PokemonQueryBuilder().withType(FIRE), pokemon);
  const normal = respond(new PokemonQueryBuilder().withType(NORMAL), ofSpecies(493));

  // Then
  assert.deepEqual(new Set(fire), new Set(["Arceus Feu", "Espèce 773 Feu", "Espèce 6"]));
  assert.deepEqual(normal, ["Arceus Normal"]);
});

test("whenFormatReponseWithTwoTypes_thenExcludesTypedForms", () => {
  // Given
  const pokemon = [...ofSpecies(493), ...byId(6)];

  // When
  const names = respond(new PokemonQueryBuilder().withType(FIRE).withType(3), pokemon);

  // Then
  assert.deepEqual(names, ["Espèce 6"]);
});

test("whenFormatReponseWithGeneration_thenUsesGenerationOfEachTypedForm", () => {
  // Given

  // When
  const fourth = respond(new PokemonQueryBuilder().withGeneration(4), ofSpecies(493));
  const sixth = respond(new PokemonQueryBuilder().withGeneration(6), ofSpecies(493));

  // Then
  assert.equal(fourth.length, 17);
  assert.deepEqual(sixth, ["Arceus Fée"]);
});
