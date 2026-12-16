import { LANG_ID } from "../Constants";
import { postQuery } from "./fetchAnswers";
import {
    buildFields, type Entry, findEntries, findEvolutionStage, findGeneration, findNextEvolutions, findTotal, isEvolving,
    type Pokemon, toAnswer,
} from "./PokemonQueryBuilder";
import {
    type Clue, type Criteria, drawClues, isLearnable, MAX_LEVEL, NO_CRITERIA, type RangeValues, revealClues, STAT_IDS,
} from "./criteria";
import type { Answer } from "./quiz";
import { classifyEvolution } from "./evolutionRules";
import { DUPLICATE_FORMS, EXCLUDED_POKEMON_IDS } from "./formRules";

/** A Pokémon with every field a criterion can be drawn from. */
export type RandomPokemon = Pokemon & {
    height: number;
    weight: number;
    pokemonstats: { base_stat: number; stat_id: number; }[];
    pokemontypes: { type: { id: number; }; }[];
    pokemonabilities: { ability: { id: number; }; }[];
    pokemonmoves: { move_id: number; }[];
    pokemonspecy: Pokemon["pokemonspecy"] & {
        is_baby: boolean;
        is_legendary: boolean;
        is_mythical: boolean;
        pokemonshape: { id: number; } | null;
        pokemoncolor: { id: number; } | null;
        pokemonhabitat: { id: number; } | null;
        pokemonegggroups: { egggroup: { id: number; }; }[];
    };
};

// Pokémon ids in the recorded PokeAPI data (stats fixture), for the species and for the alternate forms.
const LAST_SPECIES_ID = 1025;
const FIRST_FORM_ID = 10001;
const LAST_FORM_ID = 10326;

/** Pokémon fetched per request. The next draws use them without a request. */
export const BATCH_SIZE = 10;

const DUPLICATE_IDS = Object.values(DUPLICATE_FORMS).flat();

/**
 * Ids that a draw can pick. PokeAPI doesn't have them all: the missing ones are left out of the response.
 * Duplicates are left out, so that a generation filter can't drop the drawn Pokémon.
 */
export const DRAWABLE_IDS = [
    ...range(1, LAST_SPECIES_ID),
    ...range(FIRST_FORM_ID, LAST_FORM_ID),
].filter(id => !EXCLUDED_POKEMON_IDS.includes(id) && !DUPLICATE_IDS.includes(id));

// stat_id → criterion
const STAT_CRITERIA = Object.fromEntries(Object.entries(STAT_IDS).map(([criterion, id]) => [id, criterion]));

const YES = "1";
const NO = "2";

const FIELDS = buildFields({
    chain: true,
    evolutions: true,
    speciesFields: `
          is_baby
          is_legendary
          is_mythical
          pokemonshape { id }
          pokemoncolor { id }
          pokemonhabitat { id }
          pokemonegggroups { egggroup { id } }`,
}) + `
        height
        weight
        pokemonstats { base_stat stat_id }
        pokemontypes { type { id } }
        pokemonabilities { ability { id } }
        pokemonmoves(distinct_on: move_id) { move_id }`;

/** GraphQL request of a batch: its `$ids` variable holds the drawn ids. */
export const QUERY = `query RandomPokemon($ids: [Int!]!) {
      pokemon(where: { id: { _in: $ids } }) {${FIELDS}
      }
    }`;

function range(first: number, last: number): number[] {
    return Array.from({ length: last - first + 1 }, (_, i) => first + i);
}

function toValues(ids: (number | null | undefined)[]): string[] {
    return [...new Set(ids.filter(id => id !== null && id !== undefined))].map(String);
}

function toYesNo(value: boolean): string[] {
    return [value ? YES : NO];
}

/** Picks distinct drawable ids. */
export function drawPokemonIds(count: number, random: () => number = Math.random): number[] {
    const ids = [...DRAWABLE_IDS];
    return Array.from({ length: Math.min(count, ids.length) }, () => ids.splice(Math.floor(random() * ids.length), 1)[0]);
}

/**
 * Values of each criterion that the Pokémon matches, worked out as `PokemonQueryBuilder.matches` does.
 *
 * @param pokemon - The Pokémon, with all the fields of the random request.
 * @param random - Random number generator, to pick one of the typed forms of Arceus and Silvally.
 * @returns Its values, the value of each range criterion, and the form they describe.
 */
export function describePokemon(
    pokemon: RandomPokemon,
    random: () => number = Math.random,
): { values: Criteria; ranges: RangeValues; entry: Entry; } {
    const entries = findEntries(pokemon);
    const entry = entries[Math.floor(random() * entries.length)];
    const { form, typeId } = entry;
    const species = pokemon.pokemonspecy;
    const generation = findGeneration(form);
    const stage = findEvolutionStage(pokemon);
    const evolutions = findNextEvolutions(pokemon);
    const ranges: RangeValues = { total: findTotal(pokemon), height: pokemon.height / 10, weight: pokemon.weight / 10 };
    for (const { stat_id, base_stat } of pokemon.pokemonstats) {
        const criterion = STAT_CRITERIA[stat_id] as keyof typeof STAT_IDS | undefined;
        if (criterion) {
            ranges[criterion] = base_stat;
        }
    }

    return {
        values: {
            ...NO_CRITERIA,
            // Generation 8 forms without rows don't match the generation filter, which needs a row.
            generation: form.pokemonformgenerations.length > 0 || generation === 9 ? [String(generation)] : [],
            type: typeId !== undefined ? [String(typeId)] : toValues(pokemon.pokemontypes.map(({ type }) => type.id)),
            ability: toValues(pokemon.pokemonabilities.map(({ ability }) => ability.id)),
            move: toValues(pokemon.pokemonmoves.map(({ move_id }) => move_id)).filter(isLearnable),
            shape: toValues([species.pokemonshape?.id]),
            eggGroup: toValues(species.pokemonegggroups.map(({ egggroup }) => egggroup.id)),
            habitat: toValues([species.pokemonhabitat?.id]),
            color: toValues([species.pokemoncolor?.id]),
            evolutionStage: toValues([stage]),
            baby: toYesNo(species.is_baby),
            legendary: toYesNo(species.is_legendary),
            mythical: toYesNo(species.is_mythical),
            // "Stade final" Oui means that it doesn't evolve.
            evolve: toYesNo(!isEvolving(pokemon)),
            evolutionMethod: [...new Set(evolutions.map(classifyEvolution))],
            evolutionLevel: toValues(evolutions.map(({ min_level }) => min_level))
                .filter(level => Number(level) >= 1 && Number(level) <= MAX_LEVEL),
        },
        ranges,
        entry,
    };
}

/**
 * Draws clues that the Pokémon matches, at every step.
 *
 * @param count - Number of clues to draw, fewer if the Pokémon hasn't enough.
 * @param pokemon - The Pokémon.
 * @param random - Random number generator, from 0 to 1 excluded.
 * @returns The clues, and the form they describe.
 */
function drawPokemonClues(count: number, pokemon: RandomPokemon, random: () => number): { clues: Clue[]; entry: Entry; } {
    const { values, ranges, entry } = describePokemon(pokemon, random);
    const clues = drawClues(count, values, random, ranges);
    const level = clues.find(({ criterion }) => criterion === "evolutionLevel")?.values[0];
    const methodIndex = clues.findIndex(({ criterion }) => criterion === "evolutionMethod");
    if (level === undefined || methodIndex === -1) {
        return { clues, entry };
    }
    // With a level, the method must be met by an evolution at that level.
    const methods: string[] = [...new Set(findNextEvolutions(pokemon)
        .filter(({ min_level }) => String(min_level) === level)
        .map(classifyEvolution))];
    if (!methods.includes(clues[methodIndex].values[0])) {
        clues[methodIndex] = { criterion: "evolutionMethod", values: [methods[Math.floor(random() * methods.length)]] };
    }
    return { clues, entry };
}

/**
 * Draws criteria that the Pokémon matches.
 *
 * @param count - Number of values to draw, fewer if the Pokémon hasn't enough.
 * @param pokemon - The Pokémon.
 * @param random - Random number generator, from 0 to 1 excluded.
 * @returns The drawn criteria.
 */
export function drawFromPokemon(count: number, pokemon: RandomPokemon, random: () => number = Math.random): Criteria {
    const { clues } = drawPokemonClues(count, pokemon, random);
    return revealClues(clues, clues.length);
}

/**
 * Draws every clue the Pokémon has, in order, for the guessing game. Each first clues match the Pokémon.
 *
 * @param pokemon - The Pokémon to guess.
 * @param random - Random number generator, from 0 to 1 excluded.
 * @param languageId - Language of the answer's names.
 * @param typeNames - Name of each type id, for the typed forms of Arceus and Silvally.
 * @returns The clues, and the answer to find.
 */
export function drawCluesFromPokemon(
    pokemon: RandomPokemon,
    random: () => number = Math.random,
    languageId: number = LANG_ID,
    typeNames: Record<string, string> = {},
): { clues: Clue[]; answer: Answer; } {
    const { clues, entry } = drawPokemonClues(Infinity, pokemon, random);
    return { clues, answer: toAnswer([entry], languageId, typeNames) };
}

/** Random Pokémon, fetched from PokeAPI by batches. */
export class RandomPokemonQueue {
    private queue: RandomPokemon[] = [];

    constructor(private readonly random: () => number = Math.random) {}

    /**
     * Next random Pokémon. Requests a batch only when none is left.
     *
     * @throws Error when the request fails or finds no Pokémon twice.
     */
    async next(): Promise<RandomPokemon> {
        for (let attempt = 0; this.queue.length === 0 && attempt < 2; attempt++) {
            const body = await postQuery({ query: QUERY, variables: { ids: drawPokemonIds(BATCH_SIZE, this.random) } });
            this.queue = body.data.pokemon;
        }
        const pokemon = this.queue.shift();
        if (!pokemon) {
            throw new Error("PokeAPI found no Pokémon to draw");
        }
        return pokemon;
    }
}
