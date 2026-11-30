import assert from "node:assert/strict";
import { test } from "node:test";
import { MantineProvider } from "@mantine/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import Quiz, { AnswerTable } from "../app/components/Quiz.tsx";
import { countHintLetters, findLetterKeys, findMatches, formatLetterHint, normalizeName } from "../app/util/quiz.tsx";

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

for (const [name, shown, expected] of [
  ["Pikachu", 0, "_ _ _ _ _ _ _"],
  ["Pikachu", 1, "P _ _ _ _ _ _"],
  ["Galegon", 4, "G a l e _ _ _"],
  ["Mew", 3, "M e _"],
  ["M. Mime", 1, "M .   _ _ _ _"],
  ["Méga-Dracaufeu X", 14, "M é g a - D r a c a u f e u   _"],
]) {
  test(`whenFormatLetterHint${normalizeName(name)}With${shown}_thenShowsThatManyLetters`, () => {
    // Given

    // When
    const hint = formatLetterHint(name, shown);

    // Then
    assert.equal(hint, expected);
  });
}

const keysOf = (...names) => names.map(findLetterKeys);

for (const [name, names, found, level, expected] of [
  ["NothingBelowLevel2", ["Galedouce", "Galegon", "Galekid"], [0, 2], 1, [0, 0, 0]],
  ["FirstLetterWithoutBothNeighbors", ["Galedouce", "Galegon", "Galekid"], [2], 2, [1, 1, 0]],
  ["LettersSharedWithCloserNeighbor", ["Amonistar", "Ampharos", "Ampibidou"], [0, 2], 2, [0, 3, 0]],
  ["IgnoresAccentsAndPunctuation", ["Méga-Dracaufeu A", "méga dracaufeu x", "Méga-Dracaufeu Y"], [0, 2], 2, [0, 13, 0]],
  ["AtLeastTheFirstLetter", ["Abo", "Pikachu", "Zarbi"], [0, 2], 2, [0, 1, 0]],
]) {
  test(`whenCountHintLetters_then${name}`, () => {
    // Given
    const keys = keysOf(...names);

    // When
    const counts = countHintLetters(keys, new Set(found), level);

    // Then
    assert.deepEqual(counts, expected);
  });
}

test("whenRenderAnswerTableWithHints_thenShowsNumberAndLettersOfMissingAnswers", () => {
  // Given
  const answers = [anAnswer("Salamèche", "Salamèche", 4), anAnswer("Dracaufeu", "Dracaufeu", 6)];
  const hints = { numbers: true, letters: 2 };

  // When
  const html = render(createElement(AnswerTable, { answers, found: new Set([0]), revealed: false, hints }));

  // Then
  assert.match(html, /#006/);
  assert.match(html, /D _ _ _ _ _ _ _ _/);
});

test("whenFindMatchesWithOneFormNameOfMergedAnswer_thenFindsIt", () => {
  // Given
  const answers = [{ ...anAnswer("Koraidon Forme Finale / Koraidon Forme Limitée", "Koraidon"), formNames: ["Koraidon Forme Finale", "Koraidon Forme Limitée"] }];

  // When
  const matches = ["koraidon forme limitee", "Koraidon Forme Finale", "Koraidon"].map(typed => findMatches(answers, typed));

  // Then
  assert.deepEqual(matches, [[0], [0], [0]]);
});

test("whenRenderAnswerTableWithLetterLevel2_thenHintsOnlyFirstNameOfMergedAnswer", () => {
  // Given
  const pikachu = { ...anAnswer("Pikachu / Pikachu Rockeur", "Pikachu"), formNames: ["Pikachu", "Pikachu Rockeur"] };
  const answers = [anAnswer("Pichu"), pikachu, anAnswer("Pikachu Partenaire", "Pikachu")];
  const hints = { numbers: false, letters: 2 };

  // When
  const html = render(createElement(AnswerTable, { answers, found: new Set([0, 2]), revealed: false, hints }));

  // Then
  assert.match(html, />P i k a c h _</);
});

test("whenRenderAnswerTableWithNumberHint_thenShowsNumberOfFoundAnswers", () => {
  // Given
  const answers = [anAnswer("Salamèche", "Salamèche", 4)];
  const hints = { numbers: true, letters: 2 };

  // When
  const html = render(createElement(AnswerTable, { answers, found: new Set([0]), revealed: false, hints }));

  // Then
  assert.match(html, /Salamèche.*#004/s);
  assert.doesNotMatch(html, /S _/);
});

test("whenRenderAnswerTableWithoutNumberHint_thenShowsOnlyNameOfFoundAnswers", () => {
  // Given
  const answers = [anAnswer("Salamèche", "Salamèche", 4)];

  // When
  const html = render(createElement(AnswerTable, { answers, found: new Set([0]), revealed: false }));

  // Then
  assert.doesNotMatch(html, /#004/);
});

test("whenRenderAnswerTableWithoutHints_thenShowsNoHint", () => {
  // Given
  const answers = [anAnswer("Dracaufeu", "Dracaufeu", 6)];

  // When
  const html = render(createElement(AnswerTable, { answers, found: new Set(), revealed: false, hints: { numbers: false, letters: 0 } }));

  // Then
  assert.doesNotMatch(html, /#006|D _/);
});

const GALE = [anAnswer("Galedouce"), anAnswer("Galegon"), anAnswer("Galekid")];

for (const [name, level, found, expected] of [
  ["BlanksOnly", 1, [], "_ _ _ _ _ _ _"],
  ["FirstLetterWhenNothingFound", 2, [], "G _ _ _ _ _ _"],
  ["FirstLetterWithOneFoundNeighbor", 2, [2], "G _ _ _ _ _ _"],
  ["LettersSharedWithFoundNeighbors", 2, [0, 2], "G a l e _ _ _"],
]) {
  test(`whenRenderAnswerTableWithLetterLevel${level}_thenShows${name}`, () => {
    // Given
    const hints = { numbers: false, letters: level };

    // When
    const html = render(createElement(AnswerTable, { answers: GALE, found: new Set(found), revealed: false, hints }));

    // Then
    assert.match(html, new RegExp(`>${expected}<`));
  });
}

test("whenRenderAnswerTableWithLetterLevel2_thenSkipsMissingAnswersToFindNeighbors", () => {
  // Given
  const answers = [anAnswer("Galedouce"), anAnswer("Galegon"), anAnswer("Galeking"), anAnswer("Galekid")];
  const hints = { numbers: false, letters: 2 };

  // When
  const html = render(createElement(AnswerTable, { answers, found: new Set([0, 3]), revealed: false, hints }));

  // Then
  assert.match(html, />G a l e _ _ _</);
  assert.match(html, />G a l e k i _ _</);
});

test("whenRenderAnswerTableWithLetterLevel2_thenShowsLettersSharedWithTheCloserFoundNeighbor", () => {
  // Given
  const answers = [anAnswer("Amonistar"), anAnswer("Ampharos"), anAnswer("Ampibidou")];
  const hints = { numbers: false, letters: 2 };

  // When
  const html = render(createElement(AnswerTable, { answers, found: new Set([0, 2]), revealed: false, hints }));

  // Then
  assert.match(html, />A m p _ _ _ _ _</);
});

test("whenRenderQuiz_thenShowsHintButtons", () => {
  // Given

  // When
  const html = render(createElement(Quiz, { answers: CHARIZARDS }));

  // Then
  assert.match(html, /<button[^>]*aria-pressed="false"[^>]*>(?:(?!<\/button>).)*Indice : numéros/s);
  assert.match(html, /<button(?:(?!disabled)[^>])*>(?:(?!<\/button>).)*Indice : longueur/s);
});
