# Backlog

## To check on the real site

- [ ] Generation 9 search, end to end: total count, response size.
- [ ] Types "Stellaire", "???" and "Obscur" are hidden, but it was not checked on PokeAPI that no Pokémon has them.
- [ ] Moves of battle-only forms: all counted ones have some, but the lists may be incomplete. 9 recent Megas have no ability yet.
- [ ] Changing a criterion clears the results, and the selects are disabled during a search: no automated test covers clicks.
- [ ] Type search (Arceus and Silvally), and a search with only an evolution criterion (its filter is now empty).
- [ ] The search button while a search runs (loading, disabled): no automated test covers clicks.

- [ ] Playing the quiz (typing, giving up, winning): the rules are tested, the clicks and keys are not.
- [ ] A name that starts another one is accepted at once: typing "Mewtwo" fills Mew first, then "two" is left to type.
- [ ] Look of the shape icons, type colors and Pokédex colors in the selects.
- [ ] Before publishing the site: rights on the shape icons (Pokémon artwork, PokéSprite's MIT license covers its own work).
- [ ] Multiselects (2 types, 2 attacks...) and the random button: no automated test covers clicks.
- [ ] The moves left out of random draws (`UNLEARNABLE_MOVES`) come from game knowledge, not PokeAPI.

- [ ] Evolution method on real searches. Rows are per species, not per form: both Yamask forms get Niveau and Autre, and Alolan or Galarian forms may get their regional form's methods.
- [ ] Stat inputs and the level input: no automated test covers typing in them.
- [ ] The move dropdown now shows details and a description for about 900 moves: check that opening and searching it stays smooth (else add a `limit`).
- [ ] Chip icons (shape, color) and the move/ability tooltips: no automated test, since criteria can't be set in a static render.

## Keep the site simple (site visit on 2026-11-26)

Ranked, most useful first.

- [ ] "Tout effacer" needed 2 clicks after typing in a number field. Fixed by giving the inputs numbers; check it by hand.
- [ ] After "C'est parti !" the accordion stays open and the quiz starts about 2000 px down: close it, or scroll to the quiz.
- [ ] 31 fields once opened, 14 of them for stats: put Statistiques (and maybe Pokédex) behind a "Plus de critères" fold.
- [x] Mobile: the answer table kept a 500 px minimum width and cut its 3rd column. It is now a grid with 2 columns on phones, 3 from 48em. Check the look by hand.
- [ ] "Stade final" overlaps "Stade d'évolution", and its Oui means "doesn't evolve": merge them into one select.
- [ ] Bébé, Fabuleux, Légendaire and Stade final stay Oui/Non selects: "Tous / Oui / Non" buttons were tried and felt odd.
- [ ] A select set to Oui is cleared by clicking Oui again, easy to do by accident.
- [x] Only the "Au hasard" button is left; it draws 2 criteria.
- [x] One stat row per stat ("PV [min] [max]"), without up/down buttons.
- [x] Génération moved into "Pokédex" (was "Critères du Pokédex"); "Critères stratégiques" is now "Combat".
- [x] Wording: "Pokémon particuliers", "Groupe d'œuf".
- [x] "Choisissez au moins un critère." removed: the disabled button already shows it.
- [ ] "Aucun Pokémon ne correspond" gives no hint: suggest "Tout effacer" or removing a criterion.

## Random draw

- [x] A draw could have no result. It now draws from a random Pokémon's own values.
- [x] Random request checked on PokeAPI (request 9, `random.*` fixtures): accepted, 86 KB for 10 Pokémon.
- [ ] Not covered by request 9: Silvally, Alcremie forms without generation rows, and a batch with an id PokeAPI doesn't have.
- [ ] Show which Pokémon was drawn, once the quiz is won or given up?
- [ ] `LAST_FORM_ID` (10326, from request 10) is fixed: newer forms are never drawn. Refresh the `stats` fixture when PokeAPI adds some.
- [x] Range limits are the real lowest and highest values (request 10), and a drawn bound never equals them.
- [ ] Ranges can still draw loose bounds (PV ≤ 250): draw them closer to the value?

## PokeAPI usage

- [ ] A search with only "Stade final" or "Stade d'évolution" still asks for every Pokémon: PokeAPI does not filter on them.
- [x] Ask for the evolution chain only when an evolution criterion is chosen.
- [ ] A search with only "Méthode d'évolution" or "Total des statistiques" still asks for every Pokémon: check the response size.
- [ ] Keep the results of identical searches in memory.
- [x] Each evolution method but "Autre" adds a loose server filter on the chain, as the level does.
- [x] Hasura can't filter on a sum (`pokemonstats_aggregate` only has `count`, request 8): the total stays in the browser.
- [x] Stats filter on `stat_id` (checked by request 8).

## Quiz

- [ ] Merged cells list every form: Pikachu's cell has 16 names. Check the look, and the letter hint on such long names.
- [ ] Viskuse mâle / femelle aren't in the recorded data: check on a real search that they are merged (else they already are 2 cells).

- [ ] "Nidoran" finds both Nidoran♀ and Nidoran♂: `normalizeName` drops ♀ and ♂.
- [ ] An answer with no French or English name can never be found, so that quiz can't be won.

## Guessing game

- [ ] Playing it (new game, wrong guess, win, give up, switching tabs): the rules are tested, the clicks are not.
- [ ] A guess that isn't a Pokémon name (a typo) still costs a clue: there is no list of all names to check it against.
- [ ] Moves have no limit: a Pokémon can give hundreds of clues, mostly moves. Cap the moves, or draw them last?
- [ ] The summary orders chips by criterion, so the new clue isn't always last: highlight it?
- [ ] An Arceus or Silvally form is found by "Arceus" alone, like the quiz: check that this feels right.

## Cleanup

- [ ] One descriptor per criterion (kind, label, short label, bounds, drawn or not, max values) instead of the parallel tables in `criteria.tsx` and `CriteriaSelects.tsx`. It would remove range special cases and most of the "Adding a criterion" checklist.
- [ ] The quiz normalizes every answer name on each keystroke: build a map of normalized names once.
- [x] The second letter hint was quadratic; it now compares each answer with its 2 nearest found ones only.
- [ ] Méthode d'évolution "Autre" alone has no server filter and downloads every chain: add a broad one (another trigger, or a special column set).

- [ ] Remove `app/util/PokemonDataList.tsx` and the unused `graphql` and `graphql-request` packages.
- [ ] Fix the 9 lint errors, all `any`.
- [ ] New Pokémon or forms: record them and update the lists in `formRules.tsx`.
- [ ] A bug in `formatReponse` shows the same message as a PokeAPI failure.
- [ ] Declare the Node version (24) in `package.json`.
