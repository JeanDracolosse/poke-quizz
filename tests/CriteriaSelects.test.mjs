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

test("whenRenderWithoutResults_thenHidesList", () => {
  // Given

  // When
  const html = render();

  // Then
  assert.doesNotMatch(html, /mantine-Spoiler-root|Dévoiler la liste/);
});
