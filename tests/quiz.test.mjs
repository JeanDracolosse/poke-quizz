import assert from "node:assert/strict";
import { test } from "node:test";
import { MantineProvider } from "@mantine/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import Quiz, { AnswerTable } from "../app/components/Quiz.tsx";
import { findMatches, formatLetterHint, normalizeName } from "../app/util/quiz.tsx";

function anAnswer(name, speciesName = name, speciesId = 1) {
  return { name, speciesName, speciesId };
}

const CHARIZARDS = [
  anAnswer("Dracaufeu"),
  anAnswer("Méga-Dracaufeu X", "Dracaufeu"),
  anAnswer("Méga-Dracaufeu Y", "Dracaufeu"),
  anAnswer("Salamèche"),
];

const render = element => renderToStaticMarkup(createElement(MantineProvider, null, element));

for (const [typed, expected] of [
  ["Salamèche", "salameche"],
  ["  MÉGA-dracaufeu  x ", "megadracaufeux"],
  ["M. Mime", "mmime"],
  ["Nidoran♀", "nidoran"],
  ["Zygarde Forme 10 %", "zygardeforme10"],
  ["Rattata d’Alola", "rattatadalola"],
  ["Rattata d'Alola", "rattatadalola"],
  ["Type:0", "type0"],
  ["Cœur", "coeur"],
  [" - ", ""],
]) {
  test(`whenNormalizeName_thenSimplifies ${typed}`, () => {
    // Given

    // When
    const normalized = normalizeName(typed);

    // Then
    assert.equal(normalized, expected);
  });
}

test("whenFindMatchesWithSpeciesName_thenFindsAllItsForms", () => {
  // Given
  const typed = "dracaufeu";

  // When
  const matches = findMatches(CHARIZARDS, typed);

  // Then
  assert.deepEqual(matches, [0, 1, 2]);
});

test("whenFindMatchesWithFormName_thenFindsOnlyThatForm", () => {
  // Given
  const typed = "mega dracaufeu x";

  // When
  const matches = findMatches(CHARIZARDS, typed);

  // Then
  assert.deepEqual(matches, [1]);
});

test("whenFindMatchesWithPartialOrWrongName_thenFindsNothing", () => {
  // Given
  const answers = CHARIZARDS;

  // When
  const matches = ["dracau", "pikachu", "", " ", "-"].flatMap(typed => findMatches(answers, typed));

  // Then
  assert.deepEqual(matches, []);
});

test("whenFindMatchesWithUnnamedAnswer_thenNeverMatchesIt", () => {
  // Given
  const answers = [anAnswer("")];

  // When
  const matches = findMatches(answers, "");

  // Then
  assert.deepEqual(matches, []);
});

test("whenRenderQuiz_thenHidesAnswersAndShowsScore", () => {
  // Given

  // When
  const html = render(createElement(Quiz, { answers: CHARIZARDS }));

  // Then
  assert.doesNotMatch(html, /Dracaufeu|Salamèche/);
  assert.match(html, /0 \/ 4/);
  assert.match(html, /Abandonner/);
  assert.equal(html.match(/data-answer/g).length, 4);
});

test("whenRenderAnswerTable_thenUsesTwoColumnsOnPhonesWithoutMinimumWidth", () => {
  // Given

  // When
  const html = render(createElement(AnswerTable, { answers: CHARIZARDS, found: new Set(), revealed: false }));

  // Then
  // CSS columns fill each column from top to bottom, then the next one.
  assert.match(html, /class="[^"]*\bcolumns-2\b[^"]*\bsm:columns-3\b/);
  assert.match(html, /data-answer="true"[^>]*class="[^"]*break-inside-avoid|class="[^"]*break-inside-avoid[^"]*"[^>]*data-answer="true"/);
  assert.doesNotMatch(html, /ScrollContainer/);
});

test("whenRenderQuizWithoutAnswers_thenSaysNothingMatches", () => {
  // Given

  // When
  const html = render(createElement(Quiz, { answers: [] }));

  // Then
  assert.match(html, /Aucun Pokémon ne correspond à ces critères/);
  assert.doesNotMatch(html, /Bravo|Abandonner|Nom du Pokémon/);
});

test("whenRenderAnswerTable_thenShowsFoundAnswersOnly", () => {
  // Given
  const found = new Set([3]);

  // When
  const html = render(createElement(AnswerTable, { answers: CHARIZARDS, found, revealed: false }));

  // Then
  assert.match(html, /Salamèche/);
  assert.doesNotMatch(html, /Dracaufeu/);
});

test("whenRenderRevealedAnswerTable_thenShowsMissedAnswersInRed", () => {
  // Given
  const found = new Set([1]);

  // When
  const html = render(createElement(AnswerTable, { answers: CHARIZARDS.slice(2), found, revealed: true }));

  // Then
  assert.match(html, /color:var\(--mantine-color-red-[^>]*>Méga-Dracaufeu Y/);
  assert.doesNotMatch(html, /color:var\(--mantine-color-red-[^>]*>Salamèche/);
});

for (const [name, others, expected] of [
  ["Pikachu", ["Raichu"], "P _ _ _ _ _ _"],
  ["Raichu", ["Rattata", "Pikachu"], "R a i _ _ _"],
  ["Rattata", ["Raichu", "Ratentif"], "R a t t _ _ _"],
  ["Mew", ["Mewtwo"], "M e _"],
  ["Mewtwo", ["Mew"], "M e w t _ _"],
  ["M. Mime", [], "M .   _ _ _ _"],
  ["Méga-Dracaufeu X", ["Méga-Dracaufeu Y"], "M é g a - D r a c a u f e u   _"],
]) {
  test(`whenFormatLetterHint${normalizeName(name)}_thenShowsShortestDistinctStart`, () => {
    // Given

    // When
    const hint = formatLetterHint(name, others);

    // Then
    assert.equal(hint, expected);
  });
}

test("whenRenderAnswerTableWithHints_thenShowsNumberAndLettersOfMissingAnswers", () => {
  // Given
  const answers = [anAnswer("Salamèche", "Salamèche", 4), anAnswer("Dracaufeu", "Dracaufeu", 6)];
  const hints = { numbers: true, letters: 1 };

  // When
  const html = render(createElement(AnswerTable, { answers, found: new Set([0]), revealed: false, hints }));

  // Then
  assert.match(html, /Salamèche/);
  assert.doesNotMatch(html, /#004/);
  assert.match(html, /#006/);
  assert.match(html, /D _ _ _ _ _ _ _ _/);
});

test("whenRenderAnswerTableWithoutHints_thenShowsNoHint", () => {
  // Given
  const answers = [anAnswer("Dracaufeu", "Dracaufeu", 6)];

  // When
  const html = render(createElement(AnswerTable, { answers, found: new Set(), revealed: false, hints: { numbers: false, letters: 0 } }));

  // Then
  assert.doesNotMatch(html, /#006|D _/);
});

for (const [level, expected] of [[1, ["R _ _ _ _ _", "R _ _ _ _ _ _"]], [2, ["R a i _ _ _", "R a t _ _ _ _"]]]) {
  test(`whenRenderAnswerTableWithLetterLevel${level}_thenShows${level === 1 ? "FirstLetter" : "DistinctStart"}`, () => {
    // Given
    const answers = [anAnswer("Raichu", "Raichu", 26), anAnswer("Rattata", "Rattata", 19)];

    // When
    const html = render(createElement(AnswerTable, { answers, found: new Set(), revealed: false, hints: { numbers: false, letters: level } }));

    // Then
    for (const hint of expected) {
      assert.match(html, new RegExp(`>${hint}<`));
    }
  });
}

test("whenRenderQuiz_thenShowsHintButtons", () => {
  // Given

  // When
  const html = render(createElement(Quiz, { answers: CHARIZARDS }));

  // Then
  assert.match(html, /<button[^>]*aria-pressed="false"[^>]*>(?:(?!<\/button>).)*Indice : numéros/s);
  assert.match(html, /<button(?:(?!disabled)[^>])*>(?:(?!<\/button>).)*Indice : 1re lettre/s);
});
