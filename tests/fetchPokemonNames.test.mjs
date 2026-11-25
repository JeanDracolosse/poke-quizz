import assert from "node:assert/strict";
import { test } from "node:test";
import PokemonQueryBuilder from "../app/util/PokemonQueryBuilder.tsx";
import fetchPokemonNames from "../app/util/fetchPokemonNames.tsx";

function mockFetch(t, response) {
  t.mock.method(globalThis, "fetch", async () => response);
}

test("whenFetchPokemonNames_thenReturnsNames", async t => {
  // Given
  const pokemon = {
    id: 1,
    pokemonforms: [{ pokemonformgenerations: [], pokemonformnames: [] }],
    pokemonspecy: { id: 1, evolutionchain: null, pokemonspeciesnames: [{ language_id: 5, name: "Bulbizarre" }] },
  };
  mockFetch(t, Response.json({ data: { pokemon: [pokemon] } }));

  // When
  const names = await fetchPokemonNames(new PokemonQueryBuilder());

  // Then
  assert.deepEqual(names, ["Bulbizarre"]);
});

test("whenFetchPokemonNamesWithHttpError_thenThrows", async t => {
  // Given
  mockFetch(t, new Response("Bad gateway", { status: 502 }));

  // When
  const result = fetchPokemonNames(new PokemonQueryBuilder());

  // Then
  await assert.rejects(result, /502/);
});

test("whenFetchPokemonNamesWithGraphqlErrors_thenThrows", async t => {
  // Given
  mockFetch(t, Response.json({ errors: [{ message: "unexpected null value" }] }));

  // When
  const result = fetchPokemonNames(new PokemonQueryBuilder());

  // Then
  await assert.rejects(result, /unexpected null value/);
});
