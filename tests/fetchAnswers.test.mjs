import assert from "node:assert/strict";
import { test } from "node:test";
import PokemonQueryBuilder from "../app/util/PokemonQueryBuilder.tsx";
import fetchAnswers from "../app/util/fetchAnswers.tsx";
import { aPokemon, aResponse, FRENCH } from "./helpers.mjs";

function mockFetch(t, response) {
  t.mock.method(globalThis, "fetch", async () => response);
}

test("whenFetchAnswers_thenReturnsAnswers", async t => {
  // Given
  const pokemon = aPokemon({ speciesNames: [{ language_id: FRENCH, name: "Bulbizarre" }] });
  mockFetch(t, Response.json(aResponse(pokemon)));

  // When
  const answers = await fetchAnswers(new PokemonQueryBuilder());

  // Then
  assert.deepEqual(answers, [{ name: "Bulbizarre", speciesName: "Bulbizarre", speciesId: 1 }]);
});

test("whenFetchAnswers_thenPostsQueryAndVariables", async t => {
  // Given
  const fetch = t.mock.method(globalThis, "fetch", async () => Response.json(aResponse()));
  const builder = new PokemonQueryBuilder().withColor(8);

  // When
  await fetchAnswers(builder);

  // Then
  const [, init] = fetch.mock.calls[0].arguments;
  assert.equal(init.method, "POST");
  assert.deepEqual(JSON.parse(init.body), builder.build());
});

test("whenFetchAnswersWithHttpError_thenThrows", async t => {
  // Given
  mockFetch(t, new Response("Bad gateway", { status: 502 }));

  // When
  const result = fetchAnswers(new PokemonQueryBuilder());

  // Then
  await assert.rejects(result, /502/);
});

test("whenFetchAnswersWithGraphqlErrors_thenThrows", async t => {
  // Given
  mockFetch(t, Response.json({ errors: [{ message: "unexpected null value" }] }));

  // When
  const result = fetchAnswers(new PokemonQueryBuilder());

  // Then
  await assert.rejects(result, /unexpected null value/);
});
