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
  assert.match(html, /Choisissez au moins un critère/);
});

test("whenRender_thenShowsRandomButtonAndMultiselects", () => {
  // Given

  // When
  const html = render();

  // Then
  assert.match(html, /Au hasard/);
  assert.equal(html.match(/mantine-MultiSelect-root/g).length, 4);
});

test("whenRenderWithoutResults_thenHidesCountAndList", () => {
  // Given

  // When
  const html = render();

  // Then
  assert.doesNotMatch(html, /mantine-Spoiler-root|Dévoiler la liste|Nombre total/);
});

test("whenRender_thenShowsAllCriteria", () => {
  // Given
  const expected = [
    "Nombre de critères aléatoires", "Type", "Talent", "Attaque", "Stade d&#x27;évolution", "Stade final", "Génération", "Bébé", "Fabuleux", "Légendaire",
    "Forme", "Groupe d&#x27;oeuf", "Habitat", "Couleur",
  ];

  // When
  const labels = [...render().matchAll(/<label[^>]*>([^<]*)/g)].map(match => match[1]);

  // Then
  assert.deepEqual(labels, expected);
});
