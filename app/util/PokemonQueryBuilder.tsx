import { FALLBACK_LANG_ID, LANG_ID } from "../Constants";
import type { Answer } from "./quiz";
import {
    DUPLICATE_FORMS,
    DUPLICATES_OF_OLDER_FORMS,
    EXCLUDED_POKEMON_IDS,
    NOT_EVOLVING_POKEMON_IDS,
    TYPED_FORM_POKEMON_IDS,
} from "./formRules";
import {
    classifyEvolution, type Evolution, EVOLUTION_FIELDS, EVOLUTION_METHOD_FILTERS, type EvolutionMethod,
} from "./evolutionRules";

type PokemonForm = {
    id: number;
    is_default: boolean;
    is_battle_only: boolean;
    is_mega: boolean;
    version_group_id: number;
    pokemonformtypes?: { type: { id: number; }; }[];
    pokemonformgenerations: { generation_id: number; }[];
    pokemonformnames: { language_id: number; pokemon_name: string; }[];
};

type ChainSpecies = { id: number; evolves_from_species_id: number | null; pokemonevolutions?: Evolution[]; };

/** A Pokémon as requested. The chain and stats are there only when a criterion needs them. */
export type Pokemon = {
    id: number;
    pokemonstats?: { base_stat: number; }[];
    pokemonforms: PokemonForm[];
    pokemonspecy: {
        id: number;
        evolutionchain?: { pokemonspecies: ChainSpecies[]; } | null;
        pokemonspeciesnames: { language_id: number; name: string; }[];
    };
};

/** Inclusive bounds, each optional. */
type Range = { min?: number; max?: number; };

/** A counted form. Only the forms of Arceus and Silvally have a type id. */
export type Entry = { pokemon: Pokemon; form: PokemonForm; typeId?: number; };

// PokeAPI has no generation rows for the forms of this generation, nor for Gigantamax and some Alcremie forms.
const GENERATION_WITHOUT_ROWS = 9;

// Scarlet and Violet.
const FIRST_VERSION_GROUP_WITHOUT_ROWS = 25;

const NORMAL_TYPE_ID = 1;

// Alphabetical, with accented letters among the plain ones (É with E).
const NAME_ORDER = new Intl.Collator("fr", { sensitivity: "base", numeric: true });

// "???", which players can't obtain.
const UNKNOWN_TYPE_ID = 10001;

// Main form id of each form in DUPLICATE_FORMS, main forms included.
const MAIN_FORM_IDS = new Map(
    Object.entries(DUPLICATE_FORMS)
        .flatMap(([mainId, duplicateIds]) => [Number(mainId), ...duplicateIds].map(id => [id, Number(mainId)] as const))
);

export function findEntries(pokemon: Pokemon): Entry[] {
    if (TYPED_FORM_POKEMON_IDS.includes(pokemon.id)) {
        return pokemon.pokemonforms
            .map(form => ({ pokemon, form, typeId: form.pokemonformtypes?.[0]?.type.id ?? NORMAL_TYPE_ID }))
            .filter(({ typeId }) => typeId !== UNKNOWN_TYPE_ID);
    }
    return pokemon.pokemonforms.toSorted(compareForms).slice(0, 1).map(form => ({ pokemon, form }));
}

// PokeAPI doesn't guarantee the order of forms.
function compareForms(a: PokemonForm, b: PokemonForm): number {
    return Number(a.is_battle_only) - Number(b.is_battle_only)
        || Number(b.is_default) - Number(a.is_default)
        || a.id - b.id;
}

/** Generation that introduced the form. */
export function findGeneration({ pokemonformgenerations, version_group_id }: PokemonForm): number {
    if (pokemonformgenerations.length > 0) {
        return Math.min(...pokemonformgenerations.map(({ generation_id }) => generation_id));
    }
    return version_group_id >= FIRST_VERSION_GROUP_WITHOUT_ROWS ? GENERATION_WITHOUT_ROWS : GENERATION_WITHOUT_ROWS - 1;
}

function findChain(pokemon: Pokemon) {
    return pokemon.pokemonspecy.evolutionchain?.pokemonspecies ?? [];
}

/** Species the Pokémon evolves into. */
function findNextSpecies(pokemon: Pokemon): ChainSpecies[] {
    if (NOT_EVOLVING_POKEMON_IDS.includes(pokemon.id) || pokemon.pokemonforms.every(form => form.is_mega)) {
        return [];
    }
    return findChain(pokemon).filter(({ evolves_from_species_id }) => evolves_from_species_id === pokemon.pokemonspecy.id);
}

export function findNextEvolutions(pokemon: Pokemon): Evolution[] {
    return findNextSpecies(pokemon).flatMap(species => species.pokemonevolutions ?? []);
}

export function isEvolving(pokemon: Pokemon): boolean {
    return findNextSpecies(pokemon).length > 0;
}

function isInRange(value: number, { min = -Infinity, max = Infinity }: Range): boolean {
    return min <= value && value <= max;
}

export function findTotal(pokemon: Pokemon): number {
    return (pokemon.pokemonstats ?? []).reduce((total, { base_stat }) => total + base_stat, 0);
}

/** Position in the evolution chain, from 1, or undefined when the chain doesn't lead to the species. */
export function findEvolutionStage(pokemon: Pokemon): number | undefined {
    const chain = findChain(pokemon);
    const findNextIds = (ids: (number | null)[]) => chain
        .filter(({ evolves_from_species_id }) => ids.includes(evolves_from_species_id))
        .map(({ id }) => id);

    let stage = 1;
    for (let ids = findNextIds([null]); ids.length > 0; ids = findNextIds(ids)) {
        if (ids.includes(pokemon.pokemonspecy.id)) {
            return stage;
        }
        stage++;
    }
}

function findSpeciesName(pokemon: Pokemon, languageId: number): string | undefined {
    return pokemon.pokemonspecy.pokemonspeciesnames.find(name => name.language_id === languageId)?.name;
}

function findEntryName({ pokemon, form, typeId }: Entry, languageId: number, typeNames: Record<string, string>) {
    const formName = form.pokemonformnames.find(name => name.language_id === languageId)?.pokemon_name;
    if (formName) {
        return formName;
    }
    const speciesName = findSpeciesName(pokemon, languageId);
    const typeName = typeId !== undefined && typeNames[typeId];
    return speciesName && typeName ? `${speciesName} ${typeName}` : speciesName;
}

/**
 * Cell of the quiz for forms merged together, or for a single form.
 *
 * @param group - The forms, main form first.
 * @param languageId - Language of the names, English when a name is missing.
 * @param typeNames - Name of each type id, for the typed forms of Arceus and Silvally.
 */
export function toAnswer(group: Entry[], languageId: number, typeNames: Record<string, string> = {}): Answer {
    const [{ pokemon }] = group;
    const nameOf = (entry: Entry) => findEntryName(entry, languageId, typeNames)
        ?? findEntryName(entry, FALLBACK_LANG_ID, typeNames)
        ?? "";
    const names = [...new Set(group.map(nameOf))];
    return {
        name: names.join(" / "),
        speciesName: findSpeciesName(pokemon, languageId) ?? findSpeciesName(pokemon, FALLBACK_LANG_ID) ?? "",
        speciesId: pokemon.pokemonspecy.id,
        ...(names.length > 1 && { formNames: names }),
    };
}

const LANGUAGES = `(where: { language_id: { _in: [${LANG_ID}, ${FALLBACK_LANG_ID}] } })`;

// Only the total is filtered on the client, so the stat ids aren't needed.
const STAT_FIELDS = `
        pokemonstats {
          base_stat
        }`;

/**
 * Fields of each Pokémon.
 *
 * @param chain - Whether to request the evolution chain.
 * @param evolutions - Whether to request the evolution rows of the chain.
 * @param stats - Whether to request the base stats.
 * @param speciesFields - More fields of the species.
 */
export function buildFields({ chain = false, evolutions = false, stats = false, speciesFields = "" }): string {
    const evolutionFields = evolutions ? `
              pokemonevolutions {${EVOLUTION_FIELDS}
              }` : "";
    const chainFields = chain || evolutions ? `
          evolutionchain {
            pokemonspecies {
              id
              evolves_from_species_id${evolutionFields}
            }
          }` : "";

    return `
        id${stats ? STAT_FIELDS : ""}
        pokemonforms {
          id
          is_default
          is_battle_only
          is_mega
          version_group_id
          pokemonformtypes {
            type {
              id
            }
          }
          pokemonformgenerations {
            generation_id
          }
          pokemonformnames${LANGUAGES} {
            language_id
            pokemon_name
          }
        }
        pokemonspecy {
          id${speciesFields}${chainFields}
          pokemonspeciesnames${LANGUAGES} {
            language_id
            name
          }
        }`;
}

/** Hasura filter on the pokemon table. The Pokémon must match every condition. */
type Where = { _and: object[]; };

class PokemonQueryBuilder {
    where: Where = { _and: [] };

    generation?: number;
    types: number[] = [];
    evolves?: boolean;
    evolutionStage?: number;
    evolutionMethods: EvolutionMethod[] = [];
    evolutionLevel?: number;
    total?: Range;

    withGeneration(generationId: number) {
        this.generation = generationId

        return this.addCondition({
            pokemonforms: generationId === GENERATION_WITHOUT_ROWS
                ? { _not: { pokemonformgenerations: {} } }
                : { pokemonformgenerations: { generation_id: { _eq: generationId } } },
        });
    }

    /** Adds a condition that the Pokémon must match, along with all the others. */
    addCondition(condition: object) {
        this.where._and.push(condition);

        return this;
    }

    /** Adds a condition on the species of the Pokémon. */
    addSpeciesCondition(condition: object) {
        return this.addCondition({ pokemonspecy: condition });
    }

    withType(typeId: number) {
        this.types.push(typeId)

        return this.addCondition({
            _or: [
                { pokemontypes: { type: { id: { _eq: typeId } } } },
                { id: { _in: TYPED_FORM_POKEMON_IDS } },
            ],
        });
    }

    withAbility(abilityId: number) {
        return this.addCondition({ pokemonabilities: { ability: { id: { _eq: abilityId } } } });
    }

    withMove(moveId: number) {
        return this.addCondition({ pokemonmoves: { move: { id: { _eq: moveId } } } });
    }

    withShape(shapeId: number) {
        return this.addSpeciesCondition({ pokemonshape: { id: { _eq: shapeId } } });
    }

    withEggGroup(groupId: number) {
        return this.addSpeciesCondition({ pokemonegggroups: { egggroup: { id: { _eq: groupId } } } });
    }

    withHabitat(habitatId: number) {
        return this.addSpeciesCondition({ pokemonhabitat: { id: { _eq: habitatId } } });
    }

    withColor(colorId: number) {
        return this.addSpeciesCondition({ pokemoncolor: { id: { _eq: colorId } } });
    }

    withBaby(baby: boolean) {
        return this.addSpeciesCondition({ is_baby: { _eq: baby } });
    }

    withLegendary(legendary: boolean) {
        return this.addSpeciesCondition({ is_legendary: { _eq: legendary } });
    }

    withMythical(mythical: boolean) {
        return this.addSpeciesCondition({ is_mythical: { _eq: mythical } });
    }

    withEvolve(evolve: boolean) {
        this.evolves = evolve
        return this;
    }

    withEvolutionStage(evolutionStage: number) {
        this.evolutionStage = evolutionStage
        return this;
    }

    /** Keeps the Pokémon that evolve next with this method. Several methods must all be met. */
    withEvolutionMethod(method: EvolutionMethod) {
        this.evolutionMethods.push(method)
        const filter = EVOLUTION_METHOD_FILTERS[method]
        return filter ? this.addChainCondition(filter) : this;
    }

    /** Keeps the Pokémon that evolve next at exactly this level. */
    withEvolutionLevel(level: number) {
        this.evolutionLevel = level
        return this.addChainCondition({ min_level: { _eq: level } });
    }

    /**
     * Keeps the Pokémon whose chain has an evolution row matching the filter.
     * It lets through every species of the chain: `matches` keeps the right ones.
     */
    addChainCondition(evolutionFilter: object) {
        return this.addSpeciesCondition({ evolutionchain: { pokemonspecies: { pokemonevolutions: evolutionFilter } } });
    }

    /** Keeps the Pokémon whose base stat is within the bounds. Does nothing without bounds. */
    withStat(statId: number, min?: number, max?: number) {
        if (min === undefined && max === undefined) {
            return this;
        }
        return this.addCondition({
            pokemonstats: {
                stat_id: { _eq: statId },
                base_stat: { ...(min !== undefined && { _gte: min }), ...(max !== undefined && { _lte: max }) },
            },
        });
    }

    /** Keeps the Pokémon whose height in meters is within the bounds. PokeAPI counts in decimeters. */
    withHeight(min?: number, max?: number) {
        return this.addTenthsCondition("height", min, max);
    }

    /** Keeps the Pokémon whose weight in kilograms is within the bounds. PokeAPI counts in hectograms. */
    withWeight(min?: number, max?: number) {
        return this.addTenthsCondition("weight", min, max);
    }

    /** Filters a column counted in tenths of the unit of the bounds. Does nothing without bounds. */
    addTenthsCondition(column: "height" | "weight", min?: number, max?: number) {
        if (min === undefined && max === undefined) {
            return this;
        }
        const toTenths = (value: number) => Math.round(value * 10);
        return this.addCondition({
            [column]: { ...(min !== undefined && { _gte: toTenths(min) }), ...(max !== undefined && { _lte: toTenths(max) }) },
        });
    }

    /**
     * Keeps the Pokémon whose total of base stats is within the bounds.
     * PokeAPI can't filter on a sum: `pokemonstats_aggregate` only accepts `count` (statfilters fixture).
     */
    withTotal(min?: number, max?: number) {
        if (min !== undefined || max !== undefined) {
            this.total = { min, max }
        }
        return this;
    }

    /** The GraphQL request body: the filter is sent as a variable. */
    build(): { query: string; variables: { where: Where; }; } {
        const fields = buildFields({
            chain: this.evolves !== undefined || this.evolutionStage !== undefined,
            evolutions: this.evolutionMethods.length > 0 || this.evolutionLevel !== undefined,
            stats: this.total !== undefined,
        });
        return {
            query: `query Answers($where: pokemon_bool_exp!) {
      pokemon(where: $where, order_by: { id: asc }) {${fields}
      }
    }`,
            variables: { where: this.where },
        };
    }

    /**
     * Groups the forms with the same stats and types, so that they count once. The main form comes first in its group.
     * With a generation filter, duplicates of older forms are dropped.
     */
    groupDuplicates(entries: Entry[]): Entry[][] {
        const kept = entries.filter(({ pokemon: { id } }) =>
            this.generation === undefined || !DUPLICATES_OF_OLDER_FORMS.includes(id))
        // Not Map.groupBy: it is too recent for some supported browsers (Safari before 17.4).
        const groups = new Map<number | Entry, Entry[]>()
        for (const entry of kept) {
            // Other entries stay alone, even those of one Pokémon (Arceus's forms).
            const key = MAIN_FORM_IDS.get(entry.pokemon.id) ?? entry
            const group = groups.get(key)
            if (group) {
                group.push(entry)
            } else {
                groups.set(key, [entry])
            }
        }
        const isMain = ({ pokemon: { id } }: Entry) => MAIN_FORM_IDS.get(id) === id
        return [...groups.values()].map(group => group.toSorted((a, b) => Number(isMain(b)) - Number(isMain(a))))
    }

    /** Applies the criteria that PokeAPI doesn't filter on, or only partly. */
    matches({ pokemon, form, typeId }: Entry): boolean {
        return (typeId === undefined || this.types.every(type => type === typeId))
            && (this.generation === undefined || findGeneration(form) === this.generation)
            && (this.evolves === undefined || isEvolving(pokemon) === this.evolves)
            && (this.evolutionStage === undefined || findEvolutionStage(pokemon) === this.evolutionStage)
            && this.matchesEvolutions(pokemon)
            && (this.total === undefined || isInRange(findTotal(pokemon), this.total))
    }

    matchesEvolutions(pokemon: Pokemon): boolean {
        if (this.evolutionMethods.length === 0 && this.evolutionLevel === undefined) {
            return true
        }
        // With a level, each method must be met by an evolution at that level.
        const evolutions = findNextEvolutions(pokemon)
            .filter(({ min_level }) => this.evolutionLevel === undefined || min_level === this.evolutionLevel)
        const methods = new Set(evolutions.map(classifyEvolution))
        return evolutions.length > 0 && this.evolutionMethods.every(method => methods.has(method))
    }

    formatReponse(
        response: { data: { pokemon: Pokemon[]; }; },
        languageId: number,
        typeNames: Record<string, string> = {},
    ): Answer[] {
        const entries = response.data.pokemon
            .filter(pokemon => !EXCLUDED_POKEMON_IDS.includes(pokemon.id))
            .flatMap(findEntries)
            .filter(entry => this.matches(entry))

        return this.groupDuplicates(entries)
            .map(group => toAnswer(group, languageId, typeNames))
            .toSorted((a, b) => NAME_ORDER.compare(a.name, b.name))
    }
}

export default PokemonQueryBuilder;