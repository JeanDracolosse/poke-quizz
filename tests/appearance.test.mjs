import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
import { MantineProvider } from "@mantine/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  CriterionChip, renderColorOption, renderDetailedOption, renderShapeOption, renderTypeOption, renderTypePill,
} from "../app/components/CriteriaOptions.tsx";
import { findEggGroupLabel, findShapeImage, POKEDEX_COLORS, TYPE_COLORS } from "../app/util/appearance.tsx";
import { getColors, getEggGroups, getShapes, getTypes } from "../lib/PokemonDataList.tsx";
import { FRENCH } from "./helpers.mjs";

const ids = options => options.map(({ id }) => id).sort();

const render = element => renderToStaticMarkup(createElement(MantineProvider, null, element));

test("whenGetTypes_thenAllHaveColor", () => {
  // Given
  const types = getTypes(FRENCH);

  // When
  const typeIds = ids(types);

  // Then
  assert.deepEqual(Object.keys(TYPE_COLORS).sort(), typeIds);
});

test("whenGetColors_thenAllHaveColor", () => {
  // Given
  const colors = getColors(FRENCH);

  // When
  const colorIds = ids(colors);

  // Then
  assert.deepEqual(Object.keys(POKEDEX_COLORS).sort(), colorIds);
});

test("whenFindShapeImage_thenPngExistsForEachShape", () => {
  // Given
  const shapes = getShapes(FRENCH);

  for (const { id, name } of shapes) {
    // When
    const file = fs.readFileSync(new URL(`../public${findShapeImage(id)}`, import.meta.url));

    // Then
    assert.equal(file.subarray(1, 4).toString(), "PNG", name);
  }
});

test("whenFindEggGroupLabel_thenDescribesWaterGroupsOnly", () => {
  // Given
  const eggGroups = getEggGroups(FRENCH);

  // When
  const labels = eggGroups.map(findEggGroupLabel);

  // Then
  assert.deepEqual(labels.filter(label => label.startsWith("Aquatique")).sort(), [
    "Aquatique 1 (amphibies)",
    "Aquatique 2 (poissons, céphalopodes)",
    "Aquatique 3 (invertébrés)",
  ]);
  assert.equal(labels.filter(label => label.includes("(")).length, 3);
});

test("whenRenderShapeOption_thenShowsIconAndName", () => {
  // Given
  const option = { value: "8", label: "Quadrupède" };

  // When
  const html = render(renderShapeOption({ option }));

  // Then
  assert.match(html, /src="\/shapes\/8\.png"/);
  assert.match(html, /Quadrupède/);
});

test("whenRenderColorOption_thenShowsColorAndName", () => {
  // Given
  const option = { value: "8", label: "Rouge" };

  // When
  const html = render(renderColorOption({ option }));

  // Then
  assert.match(html, /#d9383a/);
  assert.match(html, /Rouge/);
});

test("whenRenderDetailedOption_thenShowsNameDetailsAndDescription", () => {
  // Given
  const option = { value: "85", label: "Tonnerre", details: "Électrik · Spéciale · PP 15", description: "Une grosse décharge." };

  // When
  const html = render(renderDetailedOption({ option }));

  // Then
  assert.match(html, /Tonnerre.*Électrik · Spéciale · PP 15.*Une grosse décharge\./s);
});

test("whenRenderDetailedOptionWithoutDetails_thenShowsNameOnly", () => {
  // Given
  const option = { value: "1", label: "Puanteur" };

  // When
  const html = render(renderDetailedOption({ option }));

  // Then
  assert.match(html, /Puanteur/);
  assert.doesNotMatch(html, /undefined/);
});

test("whenRenderCriterionChip_thenIsAButtonThatRemovesTheCriterion", () => {
  // Given
  const props = { label: "Génération", value: "7", onRemove: () => {} };

  // When
  const html = render(createElement(CriterionChip, props));

  // Then
  assert.match(html, /<button[^>]*aria-label="Retirer Génération : 7"/);
  assert.match(html, /Génération.*7.*×/s);
});

test("whenRenderDisabledCriterionChip_thenDisablesTheButton", () => {
  // Given
  const props = { label: "Génération", value: "7", onRemove: () => {}, disabled: true };

  // When
  const html = render(createElement(CriterionChip, props));

  // Then
  assert.match(html, /<button[^>]*disabled/);
});

test("whenRenderTypes_thenUsesReadableTextColor", () => {
  // Given
  const fighting = { value: "2", label: "Combat" };
  const electric = { value: "13", label: "Électrik" };

  // When
  const onDark = render(renderTypeOption({ option: fighting }));
  const onLight = render(renderTypePill({ option: electric, value: "13" }));

  // Then
  assert.match(onDark, /background-color:#c22e28;color:white/);
  assert.match(onLight, /background-color:#f7d02c;color:black/);
});
