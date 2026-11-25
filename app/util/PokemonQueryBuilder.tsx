import { FALLBACK_LANG_ID, LANG_ID } from "../Constants";
import {
    DUPLICATE_FORMS,
    DUPLICATES_OF_OLDER_FORMS,
    EXCLUDED_POKEMON_IDS,
    NOT_EVOLVING_POKEMON_IDS,
    TYPED_FORM_POKEMON_IDS,
} from "./formRules";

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

type Pokemon = {
    id: number;
    pokemonforms: PokemonForm[];
    pokemonspecy: {
        id: number;
        evolutionchain: { pokemonspecies: { id: number; evolves_from_species_id: number | null; }[]; } | null;
        pokemonspeciesnames: { language_id: number; name: string; }[];
    };
};

/** A counted form. Only the forms of Arceus and Silvally have a type id. */
type Entry = { pokemon: Pokemon; form: PokemonForm; typeId?: number; };

// PokeAPI has no generation rows for the forms of this generation, nor for Gigantamax and some Alcremie forms.
const GENERATION_WITHOUT_ROWS = 9;

// Scarlet and Violet.
const FIRST_VERSION_GROUP_WITHOUT_ROWS = 25;

const NORMAL_TYPE_ID = 1;

// "???", which players can't obtain.
const UNKNOWN_TYPE_ID = 10001;

const MAIN_FORM_IDS = new Map(
    Object.entries(DUPLICATE_FORMS).flatMap(([mainId, duplicateIds]) => duplicateIds.map(id => [id, Number(mainId)] as const))
);

function findEntries(pokemon: Pokemon): Entry[] {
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
function findGeneration({ pokemonformgenerations, version_group_id }: PokemonForm): number {
    if (pokemonformgenerations.length > 0) {
        return Math.min(...pokemonformgenerations.map(({ generation_id }) => generation_id));
    }
    return version_group_id >= FIRST_VERSION_GROUP_WITHOUT_ROWS ? GENERATION_WITHOUT_ROWS : GENERATION_WITHOUT_ROWS - 1;
}

function findChain(pokemon: Pokemon) {
    return pokemon.pokemonspecy.evolutionchain?.pokemonspecies ?? [];
}

function isEvolving(pokemon: Pokemon): boolean {
    if (NOT_EVOLVING_POKEMON_IDS.includes(pokemon.id) || pokemon.pokemonforms.every(form => form.is_mega)) {
        return false;
    }
    return findChain(pokemon).some(({ evolves_from_species_id }) => evolves_from_species_id === pokemon.pokemonspecy.id);
}

/** Position in the evolution chain, from 1, or undefined when the chain doesn't lead to the species. */
function findEvolutionStage(pokemon: Pokemon): number | undefined {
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

function findEntryName({ pokemon, form, typeId }: Entry, languageId: number, typeNames: Record<string, string>) {
    const formName = form.pokemonformnames.find(name => name.language_id === languageId)?.pokemon_name;
    if (formName) {
        return formName;
    }
    const speciesName = pokemon.pokemonspecy.pokemonspeciesnames.find(name => name.language_id === languageId)?.name;
    const typeName = typeId !== undefined && typeNames[typeId];
    return speciesName && typeName ? `${speciesName} ${typeName}` : speciesName;
}

class PokemonQueryBuilder {
    where: {
        pokemonabilities?: {
            ability?: {
                id: {
                    _eq: number;
                };
            };
        };
        _or?: object[];
        pokemonmoves?: {
            move?: {
                id:
                {
                    _eq: number;

                };
            };
        };
        pokemonspecy?: any;
        pokemonforms?: {
            pokemonformgenerations?: {
                generation_id?: {
                    _eq: number;
                };
            };
            _not?: {
                pokemonformgenerations: Record<string, never>;
            };
        };
    };
    fields: string;

    generation?: number;
    type?: number;
    evolves?: boolean;
    evolutionStage?: number;

    constructor() {
        this.where = {};

        const languages = `(where: { language_id: { _in: [${LANG_ID}, ${FALLBACK_LANG_ID}] } })`;

        this.fields = `
        id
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
          pokemonformnames${languages} {
            language_id
            pokemon_name
          }
        }
        pokemonspecy {
          id
          evolutionchain {
          pokemonspecies {
            id
            evolves_from_species_id
          }
          }
          pokemonspeciesnames${languages} {
            language_id
            name
          }
        }
    `;
    }

    withGeneration(generationId: number) {
        this.where.pokemonforms = generationId === GENERATION_WITHOUT_ROWS
            ? { _not: { pokemonformgenerations: {} } }
            : { pokemonformgenerations: { generation_id: { _eq: generationId } } };

        this.generation = generationId

        return this;
    }

    withType(typeId: number) {
        this.where._or = [
            { pokemontypes: { type: { id: { _eq: typeId } } } },
            { id: { _in: TYPED_FORM_POKEMON_IDS } },
        ];

        this.type = typeId

        return this;
    }

    withAbility(abilityId: number) {
        this.where.pokemonabilities = {
            ability: {
                id: {
                    _eq: abilityId,
                },
            },
        };

        return this;
    }

    withMove(moveId: number) {
        this.where.pokemonmoves = {
            move: {
                id: {
                    _eq: moveId,
                },
            },
        };

        return this;
    }

    withShape(shapeId: number) {
        this.ensureSpecy();

        this.where.pokemonspecy.pokemonshape = {
            id: {
                _eq: shapeId,
            },
        };

        return this;
    }

    withEggGroup(groupId: number) {
        this.ensureSpecy();

        this.where.pokemonspecy.pokemonegggroups = {
            egggroup: {
                id: {
                    _eq: groupId,
                },
            },
        };

        return this;
    }

    withHabitat(habitatId: number) {
        this.ensureSpecy();

        this.where.pokemonspecy.pokemonhabitat = {
            id: {
                _eq: habitatId,
            },
        };

        return this;
    }

    withColor(colorId: number) {
        this.ensureSpecy();

        this.where.pokemonspecy.pokemoncolor = {
            id: {
                _eq: colorId,
            },
        };

        return this;
    }

    withBaby(baby: boolean) {
        this.ensureSpecy();

        this.where.pokemonspecy.is_baby = {
            _eq: baby,
        };

        return this;
    }

    withLegendary(legendary: boolean) {
        this.ensureSpecy();

        this.where.pokemonspecy.is_legendary = {
            _eq: legendary,
        };

        return this;
    }

    withMythical(mythical: boolean) {
        this.ensureSpecy();

        this.where.pokemonspecy.is_mythical = {
            _eq: mythical,
        };

        return this;
    }

    withEvolve(evolve: boolean) {
        this.evolves = evolve
        return this;

    }

    withEvolutionStage(evolutionStage: number) {
        this.evolutionStage = evolutionStage
        return this;
    }


    ensureSpecy() {
        if (!this.where.pokemonspecy) {
            this.where.pokemonspecy = {};
        }
    }

    buildWhere(obj: any): string {
        if (typeof obj !== "object" || obj === null) {
            return JSON.stringify(obj);
        }

        if (Array.isArray(obj)) {
            return `[${obj.map((v) => this.buildWhere(v)).join(", ")}]`;
        }

        return `{ ${Object.entries(obj)
            .map(([key, value]) => `${key}: ${this.buildWhere(value)}`)
            .join(", ")} }`;
    }

    build() {
        const whereString = this.buildWhere(this.where);

        return `
      query {
        pokemon(
          where: ${whereString}
        ) {
          ${this.fields}
        }
      }
    `;
    }

    /** Keeps each form with the same stats and types once, preferring the main one. */
    removeDuplicates(entries: Entry[]): Entry[] {
        const shownIds = new Set(entries.map(({ pokemon }) => pokemon.id))

        return entries.filter(({ pokemon: { id } }) => {
            const mainId = MAIN_FORM_IDS.get(id)
            if (mainId === undefined) {
                return true
            }
            const isOlder = this.generation !== undefined && DUPLICATES_OF_OLDER_FORMS.includes(id)
            if (isOlder || shownIds.has(mainId)) {
                return false
            }
            shownIds.add(mainId)
            return true
        })
    }

    /** Applies the criteria that PokeAPI doesn't filter on, or only partly. */
    matches({ pokemon, form, typeId }: Entry): boolean {
        return (this.type === undefined || typeId === undefined || typeId === this.type)
            && (this.generation === undefined || findGeneration(form) === this.generation)
            && (this.evolves === undefined || isEvolving(pokemon) === this.evolves)
            && (this.evolutionStage === undefined || findEvolutionStage(pokemon) === this.evolutionStage)
    }

    formatReponse(
        response: { data: { pokemon: Pokemon[]; }; },
        languageId: number,
        typeNames: Record<string, string> = {},
    ): string[] {
        const entries = response.data.pokemon
            .filter(pokemon => !EXCLUDED_POKEMON_IDS.includes(pokemon.id))
            .flatMap(findEntries)
            .filter(entry => this.matches(entry))

        return this.removeDuplicates(entries).map(entry =>
            findEntryName(entry, languageId, typeNames)
            ?? findEntryName(entry, FALLBACK_LANG_ID, typeNames)
            ?? "")
    }
}

export default PokemonQueryBuilder;