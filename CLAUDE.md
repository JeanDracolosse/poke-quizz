# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Poké Quizz: a French-language, single-page Next.js app. The user picks criteria, gets the number of matching Pokémon, then types their names to find them all.

## Commands

```bash
npm run dev        # dev server on http://localhost:3000
npm run build      # production build
npm run lint       # ESLint (run on the whole project)
npx tsc --noEmit   # type-check
npm test           # all tests
# tests matching a name
node --import ./tests/register-tsx.mjs --test --test-name-pattern="NullChain" "tests/**/*.test.mjs"
```

- Tests use Node's built-in runner (Node 24). `tests/register-tsx.mjs` transpiles `.tsx` imports.
- `tests/fixtures/` holds recorded PokeAPI responses. PokeAPI limits requests: use these instead of calling it.
- `npx tsc --noEmit` passes. `npm run lint` already fails, on 5 `@typescript-eslint/no-explicit-any` errors in `lib/PokemonDataList.tsx`: compare against that baseline rather than expecting zero errors.

## Architecture

Data comes from two places, joined by PokeAPI ids:

1. **Select options, local CSVs.** `app/page.tsx` (server component) reads `data/*.csv` at module load through `lib/PokemonDataList.tsx`, which uses `fs` and is server-only. It keeps the rows for `LANG_ID` and passes `{ id, name }[]` props to the client. Moves also get `details` (type, category, power, accuracy, PP from `moves.csv`) and moves and abilities a `description` (from `*_flavor_text.csv`, French or else English). They show in the dropdown (`renderDetailedOption`) and on hover of the summary chip. The CSVs come from the PokeAPI repository (`data/v2/csv`); the flavor text files keep only the latest text in French and English. Ids stay strings here and are parsed to integers on search.
2. **Search results, PokeAPI GraphQL.** `app/components/CriteriaSelects.tsx` (client component) holds all the form state: the random draw ("Nombre de critères", "Au hasard") and a "Personnalisé" toggle that shows the inputs of `app/components/CriteriaForm.tsx` and the "C'est parti !" button, hidden otherwise. `toQueryBuilder` (`app/util/criteriaQuery.tsx`) turns the criteria into a builder. On search, the browser posts directly to `GRAPHQL_URL` through `postQuery` in `app/util/fetchAnswers.tsx`, which throws on HTTP or GraphQL errors; there is no API route.

### Random draw (`app/util/randomPokemon.tsx`)

"Au hasard" draws criteria from a random Pokémon, then searches at once, so the results are never empty. `RandomPokemonQueue` fetches 10 Pokémon per request (random ids in fixed ranges, `DRAWABLE_IDS`, without excluded and duplicate forms) and serves the next draws without a request. `describePokemon` works out the Pokémon's values with the same helpers as `matches` (exported from the builder), so it always matches its own draw; `drawFromPokemon` keeps the evolution method consistent with a drawn level.

### Game modes

`app/page.tsx` renders `app/components/GameTabs.tsx`: a "Quiz" tab (`CriteriaSelects`) and a "Devine le Pokémon" tab (`app/components/GuessGame.tsx`). Both build their select options with `buildCriteriaData` (`app/util/criteriaData.tsx`) and show criteria with `CriteriaSummary` (chips can't be removed without `onRemove`).

The guessing game hides a random Pokémon and shows one clue; each wrong guess shows one more, with no limit, until the player wins or gives up. `drawCluesFromPokemon` (`randomPokemon.tsx`) draws every clue of the Pokémon in order (`drawClues` in `criteria.tsx`, which `drawCriteria` adds up), so that the first clues always match it, and returns its `Answer` (`toAnswer`, shared with `formatReponse`). `revealClues` adds up the shown clues. The player picks a guess in a searchable list of every species (`getSpecies`, from `data/pokemon_species_names.csv`, which keeps only the French and English names); wrong guesses leave the list. Only the species counts: `isRightGuess` (`app/util/guess.tsx`) compares species ids, so any form of the species is right.

`app/util/PokemonDataList.tsx` is an unused GraphQL version of the CSV loaders. The live one is `lib/PokemonDataList.tsx`.

### PokemonQueryBuilder (`app/util/PokemonQueryBuilder.tsx`)

It does two jobs, so one instance must be used for both `build()` and `formatReponse()`:

- **Server-side criteria** (type, ability, move, shape, egg group, habitat, color, baby, legendary, mythical, each stat) are one `addCondition` each (`addSpeciesCondition` for species fields) into `where._and`. `build()` returns `{ query, variables: { where } }`: the filter is a `pokemon_bool_exp` variable, and `fetchAnswers` posts that object as is.
- **Client-side criteria** (evolves, evolution stage, evolution method, stat total) are only stored on the instance. `formatReponse` applies them in `matches`. `buildFields` requests the evolution chain, its evolution rows and the stats only when one of these criteria needs them.
- **Evolution method and level** describe how the Pokémon evolves *next*: any evolution row of any next species counts. `classifyEvolution` in `app/util/evolutionRules.tsx` turns a row into a category; rows exist for every game (Kadabra is both Échange and Objet). The level and each method but "other" also add a loose server-side filter on the chain (`addChainCondition`, `EVOLUTION_METHOD_FILTERS`), so that requests stay small. Stats filter on `stat_id`; the total can't be filtered by PokeAPI (`pokemonstats_aggregate` only accepts `count`).
- **Generation is both**: filtered in `where`, then narrowed in `formatReponse` to Pokémon whose *earliest* form generation matches. It means "introduced in", not "appears in". Generation 9 forms have no `pokemonformgenerations` rows, so the filter is `_not: { pokemonformgenerations: {} }` and `findGeneration` uses `version_group_id` when rows are missing (Gigantamax and some Alcremie forms, from generation 8, lack rows too).

A form counts when its stats or types differ from the others of its species (Megas and other battle-only forms included). The rules are in `app/util/formRules.tsx`, applied in `formatReponse`:

- `DUPLICATE_FORMS` merges forms with the same stats and types (Gigantamax, Koraidon's ride modes...) into one cell (`groupDuplicates`), named after all of them ("A / B", main form first), and each name is kept in `formNames`. It is a fixed list, checked against the recorded data, so that requests stay small. With a generation filter, those in `DUPLICATES_OF_OLDER_FORMS` are dropped even when their main form isn't in the results.
- `NOT_EVOLVING_POKEMON_IDS` are final although their species evolves through another form. Megas are always final.
- `EXCLUDED_POKEMON_IDS` are never counted.
- `TYPED_FORM_POKEMON_IDS` (Arceus, Silvally) count once per type. Their types are on the forms, so `withType` always requests them and `formatReponse` keeps the matching ones.

Other Pokémon with several forms use one form: not battle-only, then default, then lowest id (PokeAPI doesn't guarantee their order). Display names use the French form name, then the French species name, then the same in English.

`pokemon.id` and `pokemonspecy.id` differ for alternate forms. Match evolution chains on the species id and results on the pokemon id.

### Quiz

`formatReponse` returns `Answer`s sorted by name (French alphabetical order, accents ignored), which `app/components/Quiz.tsx` hides until the player types their names. `findMatches` in `app/util/quiz.tsx` decides what a typed name finds: a species name finds all its forms, a full form name only that one (any name of a merged cell finds it), ignoring accents, capitals, spaces and punctuation. Two hint buttons fill the empty cells: the Pokédex number (`speciesId`, so forms share it), and `formatLetterHint`, in two steps: blanks only, then the first letter, or, when found answers surround it in the list, the letters it shares with the closer of the two (`countHintLetters`, never the last letter).

### Adding a criterion

Touch all of these: the CSV and its loader in `lib/PokemonDataList.tsx` (if options come from data), props in `app/page.tsx`, then `NO_CRITERIA`, `LABELS` (which orders the summary) and `MAX_VALUES` in `app/util/criteria.tsx`, `data` in `CriteriaSelects.tsx`, `toQueryBuilder` in `criteriaQuery.tsx`, `describePokemon` in `randomPokemon.tsx`, a `Select` (`selectProps`) or `MultiSelect` (`multiSelectProps`) in `CriteriaForm.tsx`, and a `withX` method on the builder (plus `matches` if PokeAPI can't filter on it).

Every criterion holds a list of values, and a Pokémon must match all of them. Calls to `addCondition` add up, so a criterion can accept several values. Range criteria (`RANGE_CRITERIA`, named in `RANGE_NAMES`: the 6 stats, the total, the height in m and the weight in kg, which PokeAPI counts in tenths and `withHeight`/`withWeight` convert) hold `[min, max]`, with `""` for no bound; they use a pair of `NumberInput` (`rangeProps`). `RANGE_LIMITS` holds the real lowest and highest value of each range (checked against the `stats` fixture), used by the inputs and the draw. `drawCriteria` picks among the given values, and draws ranges with random bounds within `RANGE_LIMITS`, around the Pokémon's value when `ranges` are given (a min above the lowest value, a max below the highest, so each bound leaves some Pokémon out). A new criterion must also be added to `describePokemon` and the random request's fields.

## Conventions

- UI text is in French. `LANG_ID` (5 = French) and the GraphQL URL are in `app/Constants.tsx`.
- Yes/no selects use `"1"` for Oui and `"2"` for Non. "Stade final" is inverted: Oui means `withEvolve(false)`.
- UI uses Mantine 9 components, with Tailwind 4 utility classes for spacing. The `postcss-preset-mantine` and `postcss-simple-vars` packages are installed but not enabled in `postcss.config.mjs`, so Mantine's PostCSS helpers don't work in CSS files.
- Type and Pokédex colors are in `app/util/appearance.tsx`. Shape icons are `public/shapes/<shape id>.png`, from PokéSprite (pokesprite-images 2.7.0, `misc/body-style/*-gen8.png`).
- `@/*` maps to the repository root.
- Next.js 16 may differ from what you know. Its docs are bundled in `node_modules/next/dist/docs/`.
