import assert from "node:assert/strict";
import { test } from "node:test";
import PokemonQueryBuilder from "../app/util/PokemonQueryBuilder.tsx";
import fetchPokemonNames from "../app/util/fetchPokemonNames.tsx";
import { aPokemon, aResponse, FRENCH } from "./helpers.mjs";

function mockFetch(t, response) {
  t.mock.method(globalThis, "fetch", async () => response);
}

test("whenFetchPokemonNames_thenReturnsNames", async t => {
  // Given
  const pokemon = aPokemon({ speciesNames: [{ language_id: FRENCH, name: "Bulbizarre" }] });
  mockFetch(t, Response.json(aResponse(pokemon)));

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
