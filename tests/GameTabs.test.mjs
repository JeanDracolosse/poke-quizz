import assert from "node:assert/strict";
import { test } from "node:test";
import { MantineProvider } from "@mantine/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import GameTabs from "../app/components/GameTabs.tsx";
import GuessGame from "../app/components/GuessGame.tsx";

const PROPS = {
  abilities: [], types: [], moves: [], shapes: [], eggGroups: [], habitats: [], colors: [],
  species: [{ id: "133", name: "Évoli" }],
};

function render(component) {
  return renderToStaticMarkup(createElement(MantineProvider, null, createElement(component, PROPS)));
}

test("whenRenderTabs_thenShowsBothModes", () => {
  // Given

  // When
  const html = render(GameTabs);

  // Then
  assert.match(html, /role="tab"[^>]*>(?:(?!<\/button>).)*Quiz/s);
  assert.match(html, /role="tab"[^>]*>(?:(?!<\/button>).)*Devine le Pokémon/s);
});

test("whenRenderGuessGame_thenShowsOnlyNewGameButton", () => {
  // Given

  // When
  const html = render(GuessGame);

  // Then
  assert.match(html, /Nouvelle partie/);
  assert.doesNotMatch(html, /Nom du Pokémon|Abandonner|data-summary/);
});
