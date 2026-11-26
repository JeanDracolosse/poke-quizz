import assert from "node:assert/strict";
import { test } from "node:test";
import { MantineProvider } from "@mantine/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import CriteriaSelects from "../app/components/CriteriaSelects.tsx";

function render() {
  const props = { abilities: [], types: [], moves: [], shapes: [], eggGroups: [], habitats: [], colors: [] };
  return renderToStaticMarkup(createElement(MantineProvider, null, createElement(CriteriaSelects, props)));
}

test("whenRenderWithoutCriteria_thenDisablesSearch", () => {
  // Given

  // When
  const html = render();

  // Then
  const searchButton = html.match(/<button[^>]*>(?:(?!<\/button>).)*parti/s)[0];
  assert.match(searchButton, /disabled/);
  assert.doesNotMatch(html, /Choisissez au moins un critère/);
});

test("whenRenderWithoutCriteria_thenDisablesClearButton", () => {
  // Given

  // When
  const html = render();

  // Then
  const clearButton = html.match(/<button[^>]*>(?:(?!<\/button>).)*Tout effacer/s)[0];
  assert.match(clearButton, /disabled/);
});

test("whenRender_thenShowsRandomCountAndButtons", () => {
  // Given

  // When
  const html = render();

  // Then
  assert.match(html, /<label[^>]*>Nombre de critères</);
  assert.match(html, /Au hasard/);
  assert.match(html, /<button[^>]*aria-pressed="false"[^>]*>(?:(?!<\/button>).)*Personnalisé/s);
});

test("whenRender_thenShowsActionsInOneBar", () => {
  // Given
  const buttons = ["Au hasard", "Personnalisé", "Tout effacer", "C&#x27;est parti !"];

  // When
  const html = render();

  // Then
  const bar = html.match(/data-actions="true"[^>]*>(.*)/s)[1];
  const positions = buttons.map(button => bar.indexOf(button));
  assert.ok(positions.every(position => position >= 0), positions.join());
  assert.deepEqual(positions, positions.toSorted((a, b) => a - b));
});

test("whenRender_thenHidesCriteriaForm", () => {
  // Given

  // When
  const html = render();

  // Then
  assert.doesNotMatch(html, /Talent|mantine-MultiSelect-root/);
});

test("whenRenderWithoutCriteria_thenShowsNoSummary", () => {
  // Given

  // When
  const html = render();

  // Then
  assert.doesNotMatch(html, /data-summary/);
});

test("whenRenderWithoutResults_thenHidesQuiz", () => {
  // Given

  // When
  const html = render();

  // Then
  assert.doesNotMatch(html, /Nom du Pokémon|Abandonner/);
});
