import assert from "node:assert/strict";
import { test } from "node:test";
import { MantineProvider } from "@mantine/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import CriteriaForm from "../app/components/CriteriaForm.tsx";
import { filterOptions } from "../app/components/CriteriaOptions.tsx";
import { NO_CRITERIA } from "../app/util/criteria.tsx";

function render(props = {}) {
  const form = createElement(CriteriaForm, { criteria: NO_CRITERIA, data: NO_CRITERIA, onChange: () => {}, disabled: false, ...props });
  return renderToStaticMarkup(createElement(MantineProvider, null, form));
}

test("whenRender_thenShowsAllCriteria", () => {
  // Given
  const expected = [
    "Type", "Talent", "Attaque", "Stade d&#x27;évolution", "Stade final", "Méthode d&#x27;évolution",
    "Niveau d&#x27;évolution", "Bébé", "Fabuleux", "Légendaire",
    "Génération", "Forme", "Groupe d&#x27;œuf", "Habitat", "Couleur", "Taille (m)", "Poids (kg)",
    "PV", "Attaque", "Défense", "Attaque Spéciale", "Défense Spéciale", "Vitesse", "Total",
  ];

  // When
  const labels = [...render().matchAll(/<label[^>]*>([^<]*)/g)].map(match => match[1]);

  // Then
  assert.deepEqual(labels, expected);
});

test("whenRender_thenShowsMultiselects", () => {
  // Given

  // When
  const html = render();

  // Then
  assert.equal(html.match(/mantine-MultiSelect-root/g).length, 4);
});

test("whenRender_thenOnlyYesNoSelectsCantBeSearched", () => {
  // Given

  // When
  const html = render();

  // Then
  // Stade final, Bébé, Fabuleux and Légendaire.
  const readOnly = html.match(/<input[^>]*readonly[^>]*>/gi) ?? [];
  assert.equal(readOnly.length, 4, readOnly.join("\n"));
});

test("whenFilterOptions_thenIgnoresAccentsCapitalsAndPunctuation", () => {
  // Given
  const options = [
    { value: "1", label: "Électrik" },
    { value: "2", label: "Lance-Flammes" },
    { value: "3", label: "Plante" },
  ];

  // When
  const found = [filterOptions({ options, search: "electrik" }), filterOptions({ options, search: "lance flam" })];

  // Then
  assert.deepEqual(found.map(items => items.map(({ value }) => value)), [["1"], ["2"]]);
});

test("whenFilterOptionsWithEmptySearch_thenKeepsAll", () => {
  // Given
  const options = [{ value: "1", label: "Électrik" }, { value: "2", label: "Plante" }];

  // When
  const found = filterOptions({ options, search: " " });

  // Then
  assert.equal(found.length, 2);
});

test("whenRenderDisabled_thenDisablesEveryInput", () => {
  // Given

  // When
  const html = render({ disabled: true });

  // Then
  const inputs = html.match(/<input[^>]*>/g).filter(input => !/type="hidden"/.test(input));
  assert.ok(inputs.length > 0);
  assert.deepEqual(inputs.filter(input => !/disabled/.test(input)), []);
});
