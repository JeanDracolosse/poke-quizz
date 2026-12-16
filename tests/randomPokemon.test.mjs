import assert from "node:assert/strict";
import { test } from "node:test";
import { NO_CRITERIA, revealClues } from "../app/util/criteria.tsx";
import { toQueryBuilder } from "../app/util/criteriaQuery.tsx";
import { DUPLICATE_FORMS, EXCLUDED_POKEMON_IDS } from "../app/util/formRules.tsx";
import {
  BATCH_SIZE, describePokemon, DRAWABLE_IDS, drawCluesFromPokemon, drawFromPokemon, drawPokemonIds, RandomPokemonQueue,
} from "../app/util/randomPokemon.tsx";
import { anEvolution, aRandomPokemon, aResponse, FRENCH, readFixture } from "./helpers.mjs";

// Species 2, between 1 and 3, which it becomes at level 32, at level 20 in a place, or by trade.
const CHAIN = [
  { id: 1, evolves_from_species_id: null, pokemonevolutions: [] },
  { id: 2, evolves_from_species_id: 1, pokemonevolutions: [anEvolution({ min_level: 16 })] },
  {
    id: 3,
    evolves_from_species_id: 2,
    pokemonevolutions: [
      anEvolution({ min_level: 32 }),
      anEvolution({ min_level: 20, location_id: 5 }),
      anEvolution({ evolution_trigger_id: 2 }),
    ],
  },
];

test("whenDescribePokemon_thenReturnsItsValues", () => {
  // Given
  const pokemon = aRandomPokemon({ id: 2, chain: CHAIN, generations: [1, 2] });

  // When
  const { values, ranges } = describePokemon(pokemon);

  // Then
  assert.deepEqual(values, {
    ...NO_CRITERIA,
    generation: ["1"],
    type: ["12", "4"],
    ability: ["65", "34"],
    // 165 (Struggle) is never drawn.
    move: ["33", "45"],
    shape: ["8"],
    eggGroup: ["1", "7"],
    habitat: ["3"],
    color: ["5"],
    evolutionStage: ["2"],
    baby: ["2"],
    legendary: ["2"],
    mythical: ["2"],
    evolve: ["2"],
    evolutionMethod: ["level", "location", "trade"],
    evolutionLevel: ["32", "20"],
  });
  assert.deepEqual(ranges, {
    hp: 45, attack: 49, defense: 49, specialAttack: 65, specialDefense: 65, speed: 45, total: 318, height: 0.7, weight: 6.9,
  });
});

test("whenDescribePokemonWithoutHabitat_thenHasNoHabitat", () => {
  // Given
  const pokemon = aRandomPokemon({ species: { pokemonhabitat: null } });

  // When
  const { values } = describePokemon(pokemon);

  // Then
  assert.deepEqual(values.habitat, []);
});

test("whenDescribeFinalPokemon_thenIsFinalWithoutEvolution", () => {
  // Given
  const pokemon = aRandomPokemon({ id: 3, chain: CHAIN });

  // When
  const { values } = describePokemon(pokemon);

  // Then
  assert.deepEqual([values.evolve, values.evolutionStage, values.evolutionMethod, values.evolutionLevel], [["1"], ["3"], [], []]);
});

test("whenDescribeTypedFormPokemon_thenUsesFormType", () => {
  // Given
  const pokemon = aRandomPokemon({ id: 493, types: [1] });
  pokemon.pokemonforms[0].pokemonformtypes = [{ type: { id: 10 } }];

  // When
  const { values } = describePokemon(pokemon);

  // Then
  assert.deepEqual(values.type, ["10"]);
});

test("whenDrawFromPokemon_thenPokemonMatchesTheDraw", () => {
  // Given
  const pokemon = aRandomPokemon({
    id: 2, chain: CHAIN, speciesNames: [{ language_id: FRENCH, name: "Herbizarre" }],
  });

  for (let i = 0; i < 300; i++) {
    // When
    const criteria = drawFromPokemon(1 + (i % 30), pokemon);

    // Then
    const names = toQueryBuilder(criteria).formatReponse(aResponse(pokemon), FRENCH).map(({ name }) => name);
    assert.deepEqual(names, ["Herbizarre"], JSON.stringify(criteria));
  }
});

test("whenDescribeRecordedArceus_thenDrawsEveryFormType", () => {
  // Given
  const arceus = readFixture("random").pokemon.find(({ id }) => id === 493);

  // When
  const types = new Set(Array.from({ length: 500 }, () => describePokemon(arceus).values.type[0]));

  // Then
  assert.equal(types.size, 18);
  assert.ok(!types.has("10001"));
});

test("whenDrawFromRecordedPokemon_thenEachMatchesItsDraw", () => {
  // Given
  const { pokemon: recorded } = readFixture("random");

  for (const pokemon of recorded) {
    for (let i = 0; i < 100; i++) {
      // When
      const criteria = drawFromPokemon(1 + (i % 30), pokemon);

      // Then
      const builder = toQueryBuilder(criteria);
      const ids = builder.formatReponse(aResponse(pokemon), FRENCH).map(({ speciesId }) => speciesId);
      // Arceus counts once per type, so it can be there several times.
      assert.ok(ids.includes(pokemon.pokemonspecy.id), `${pokemon.id} ${JSON.stringify(criteria)}`);
    }
  }
});

test("whenDescribeTypedFormPokemon_thenReturnsTheDrawnForm", () => {
  // Given
  const arceus = readFixture("random").pokemon.find(({ id }) => id === 493);

  for (let i = 0; i < 50; i++) {
    // When
    const { values, entry } = describePokemon(arceus);

    // Then
    assert.deepEqual(values.type, [String(entry.typeId)]);
  }
});

test("whenDrawCluesFromPokemon_thenPokemonMatchesEachStep", () => {
  // Given
  const pokemon = aRandomPokemon({
    id: 2, chain: CHAIN, speciesNames: [{ language_id: FRENCH, name: "Herbizarre" }],
  });

  for (let i = 0; i < 100; i++) {
    // When
    const { clues } = drawCluesFromPokemon(pokemon);

    // Then
    for (let shown = 1; shown <= clues.length; shown++) {
      const criteria = revealClues(clues, shown);
      const names = toQueryBuilder(criteria).formatReponse(aResponse(pokemon), FRENCH).map(({ name }) => name);
      assert.deepEqual(names, ["Herbizarre"], JSON.stringify(criteria));
    }
  }
});

test("whenDrawCluesFromPokemon_thenReturnsItsAnswer", () => {
  // Given
  const pokemon = aRandomPokemon({ id: 2, speciesNames: [{ language_id: FRENCH, name: "Herbizarre" }] });

  // When
  const { answer } = drawCluesFromPokemon(pokemon, Math.random, FRENCH);

  // Then
  assert.deepEqual(answer, { name: "Herbizarre", speciesName: "Herbizarre", speciesId: 2 });
});

test("whenDrawCluesFromRecordedPokemon_thenEachMatchesItsFirstSteps", () => {
  // Given
  const { pokemon: recorded } = readFixture("random");

  for (const pokemon of recorded) {
    // When
    const { clues } = drawCluesFromPokemon(pokemon);

    // Then
    // Moves can give hundreds of steps: the first ones and the last are enough.
    for (const shown of [1, 2, 3, 5, 8, 13, clues.length]) {
      const criteria = revealClues(clues, Math.min(shown, clues.length));
      const ids = toQueryBuilder(criteria).formatReponse(aResponse(pokemon), FRENCH).map(({ speciesId }) => speciesId);
      assert.ok(ids.includes(pokemon.pokemonspecy.id), `${pokemon.id} ${JSON.stringify(criteria)}`);
    }
  }
});

test("whenDrawPokemonIds_thenSkipsExcludedAndDuplicateIds", () => {
  // Given
  const skipped = [...EXCLUDED_POKEMON_IDS, ...Object.values(DUPLICATE_FORMS).flat()];

  // When
  const ids = Array.from({ length: 200 }, () => drawPokemonIds(BATCH_SIZE)).flat();

  // Then
  assert.deepEqual(ids.filter(id => skipped.includes(id)), []);
  assert.deepEqual(ids.filter(id => !(id >= 1 && id <= 1025) && !(id >= 10001 && id <= 10326)), []);
});

test("whenComparingRecordedIds_thenDrawableIdsAreTheCountedPokemon", () => {
  // Given
  const skipped = [...EXCLUDED_POKEMON_IDS, ...Object.values(DUPLICATE_FORMS).flat()];

  // When
  const recorded = readFixture("stats").pokemon.map(({ id }) => id).filter(id => !skipped.includes(id));

  // Then
  assert.deepEqual(DRAWABLE_IDS, recorded);
});

test("whenDrawPokemonIds_thenIdsAreDistinct", () => {
  // Given

  // When
  const ids = drawPokemonIds(BATCH_SIZE);

  // Then
  assert.equal(new Set(ids).size, BATCH_SIZE);
});

test("whenNextForAWholeBatch_thenRequestsOnce", async t => {
  // Given
  const batch = Array.from({ length: BATCH_SIZE }, (_, i) => aRandomPokemon({ id: i + 1 }));
  const fetch = t.mock.method(globalThis, "fetch", async () => Response.json(aResponse(...batch)));
  const queue = new RandomPokemonQueue();

  // When
  const drawn = [];
  for (let i = 0; i < BATCH_SIZE; i++) {
    drawn.push((await queue.next()).id);
  }

  // Then
  assert.equal(fetch.mock.callCount(), 1);
  assert.deepEqual(drawn, batch.map(({ id }) => id));
  const { variables } = JSON.parse(fetch.mock.calls[0].arguments[1].body);
  assert.equal(variables.ids.length, BATCH_SIZE);
});

test("whenNextAfterABatch_thenRequestsAgain", async t => {
  // Given
  const fetch = t.mock.method(globalThis, "fetch", async () => Response.json(aResponse(aRandomPokemon())));
  const queue = new RandomPokemonQueue();

  // When
  await queue.next();
  await queue.next();

  // Then
  assert.equal(fetch.mock.callCount(), 2);
});

test("whenNextFindsNoPokemonTwice_thenThrows", async t => {
  // Given
  const fetch = t.mock.method(globalThis, "fetch", async () => Response.json(aResponse()));
  const queue = new RandomPokemonQueue();

  // When
  const result = queue.next();

  // Then
  await assert.rejects(result, /no Pokémon/);
  assert.equal(fetch.mock.callCount(), 2);
});
