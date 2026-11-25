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

type Entry = { id: number; form: PokemonForm; name: string; };

// PokeAPI has no generation rows for the forms of this generation.
const GENERATION_WITHOUT_ROWS = 9;

const NORMAL_TYPE_ID = 1;

// "???", which players can't obtain.
const UNKNOWN_TYPE_ID = 10001;

const MAIN_FORM_IDS = new Map(
    Object.entries(DUPLICATE_FORMS).flatMap(([mainId, duplicateIds]) => duplicateIds.map(id => [id, Number(mainId)] as const))
);

function findFormType(form: PokemonForm): number {
    return form.pokemonformtypes?.[0]?.type.id ?? NORMAL_TYPE_ID;
}

function findCountedForms(pokemon: Pokemon): PokemonForm[] {
    if (TYPED_FORM_POKEMON_IDS.includes(pokemon.id)) {
        return pokemon.pokemonforms.filter(form => findFormType(form) !== UNKNOWN_TYPE_ID);
    }
    return pokemon.pokemonforms.toSorted(compareForms).slice(0, 1);
}

// PokeAPI doesn't guarantee the order of forms.
function compareForms(a: PokemonForm, b: PokemonForm): number {
    return Number(a.is_battle_only) - Number(b.is_battle_only)
        || Number(b.is_default) - Number(a.is_default)
        || a.id - b.id;
}

function isEvolving(pokemon: Pokemon): boolean {
    if (NOT_EVOLVING_POKEMON_IDS.includes(pokemon.id) || pokemon.pokemonforms.every(form => form.is_mega)) {
        return false;
    }
    const species = pokemon.pokemonspecy.evolutionchain?.pokemonspecies ?? [];
    return species.some(({ evolves_from_species_id }) => evolves_from_species_id === pokemon.pokemonspecy.id);
}

function findEntryName(pokemon: Pokemon, form: PokemonForm, languageId: number, typeNames: Record<string, string>) {
    const formName = form.pokemonformnames.find(name => name.language_id === languageId)?.pokemon_name;
    if (formName) {
        return formName;
    }
    const speciesName = pokemon.pokemonspecy.pokemonspeciesnames.find(name => name.language_id === languageId)?.name;
    const typeName = TYPED_FORM_POKEMON_IDS.includes(pokemon.id) && typeNames[findFormType(form)];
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
        const ids = new Set(entries.map(entry => entry.id))
        const shownMainIds = new Set<number>()

        return entries.filter(({ id }) => {
            const mainId = MAIN_FORM_IDS.get(id)
            if (mainId === undefined) {
                return true
            }
            const isOlder = this.generation !== undefined && DUPLICATES_OF_OLDER_FORMS.includes(id)
            if (isOlder || ids.has(mainId) || shownMainIds.has(mainId)) {
                return false
            }
            shownMainIds.add(mainId)
            return true
        })
    }

    formatReponse(data: any, languageId: number, typeNames: Record<string, string> = {}) {
        const pokemonList = data.data.pokemon

        let resultPokemonList: Entry[] = pokemonList
            .filter((pokemon: Pokemon) => !EXCLUDED_POKEMON_IDS.includes(pokemon.id))
            .flatMap((pokemon: Pokemon) => findCountedForms(pokemon).map(form => ({
                id: pokemon.id,
                form,
                name: findEntryName(pokemon, form, languageId, typeNames)
                    ?? findEntryName(pokemon, form, FALLBACK_LANG_ID, typeNames)
                    ?? "",
            })))

        if (this.type !== undefined) {
            resultPokemonList = resultPokemonList.filter(({ id, form }) =>
                !TYPED_FORM_POKEMON_IDS.includes(id) || findFormType(form) === this.type)
        }

        if (this.generation) {
            resultPokemonList = resultPokemonList.filter(({ form }) =>
                Math.min(
                    GENERATION_WITHOUT_ROWS,
                    ...form.pokemonformgenerations.map(generation => generation.generation_id)
                ) === this.generation)
        }

        if (this.evolves !== undefined) {
            const evolvesPokemonList = pokemonList
                .filter((pokemon: Pokemon) => isEvolving(pokemon) === this.evolves)
                .map((pokemon: Pokemon) => pokemon.id)
            resultPokemonList = resultPokemonList.filter((pokemon: { id: any; }) => evolvesPokemonList.includes(pokemon.id))
        }

        if (this.evolutionStage !== undefined) {
            const evolvesPokemonList = pokemonList.map(
                (pokemon: { id: any; pokemonspecy: { evolutionchain: { pokemonspecies: any[]; } | null; id: any; }; }) => {
                    const speciesId = pokemon.pokemonspecy.id
                    const pokemonspecies = pokemon.pokemonspecy.evolutionchain?.pokemonspecies ?? []

                    let currentPokemonIndexes = pokemonspecies.filter(pokemonChain => pokemonChain.evolves_from_species_id === null)
                        .map((pokemonspecy: { id: any; }) => pokemonspecy.id)
                    let currentStage = 1

                    while (currentPokemonIndexes.length > 0 && !currentPokemonIndexes.includes(speciesId)) {
                        currentPokemonIndexes = pokemonspecies
                            .filter(pokemonChain =>
                                currentPokemonIndexes.includes(pokemonChain.evolves_from_species_id))
                            .map((pokemonspecy: { id: any; }) => pokemonspecy.id)
                        currentStage++
                    }
                    const isReachable = currentPokemonIndexes.length > 0
                    return { id: pokemon.id, evolutionStage: isReachable ? currentStage : undefined }
                })
                .filter((pokemon: { evolutionStage: number | undefined; }) => pokemon.evolutionStage === this.evolutionStage)
                .map((pokemon: { id: any; }) => pokemon.id)
            resultPokemonList = resultPokemonList.filter((pokemon: { id: any; }) => evolvesPokemonList.includes(pokemon.id))
        }

        return this.removeDuplicates(resultPokemonList).map(({ name }) => name)
    }
}

export default PokemonQueryBuilder;