// English
const FALLBACK_LANG_ID = 9;

// PokeAPI has no generation rows for the forms of this generation.
const GENERATION_WITHOUT_ROWS = 9;

function findDisplayedForm<T extends { is_battle_only: boolean; }>(forms: T[]): T {
    return forms.find(form => !form.is_battle_only) ?? forms[0];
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
        pokemontypes?: {
            type?: {
                id: {
                    _eq: number;
                };
            };
        };
        pokemonmoves?: {
            move?: {
                id:
                {
                    _eq: number;

                };
            };
        };
        pokemonspecy?: any;
        pokemonforms: {
            pokemonformgenerations?: {
                generation_id?: {
                    _eq: number;
                };
            };
            _not?: {
                pokemonformgenerations: Record<string, never>;
            };
            is_battle_only: {
                _eq: boolean;
            };
        };
    };
    fields: string;

    generation?: number;
    evolves?: boolean;
    evolutionStage?: number;

    constructor() {
        this.where = {
            pokemonforms: {
                is_battle_only: {
                    _eq: false,
                },
            },
        };

        this.fields = `
        id
        pokemonforms {
          is_battle_only
          pokemonformgenerations {
            generation_id
          }
          pokemonformnames {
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
          pokemonspeciesnames {
            language_id
            name
          }
        }
    `;
    }

    withGeneration(generationId: number) {
        if (generationId === GENERATION_WITHOUT_ROWS) {
            this.where.pokemonforms._not = { pokemonformgenerations: {} };
        } else {
            this.where.pokemonforms.pokemonformgenerations = {
                generation_id: {
                    _eq: generationId,
                },
            };
        }

        this.generation = generationId

        return this;
    }

    withType(typeId: number) {
        this.where.pokemontypes = {
            type: {
                id: {
                    _eq: typeId,
                },
            },
        };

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

    formatReponse(data: any, languageId: number) {
        const pokemonList = data.data.pokemon

        let resultPokemonList = pokemonList.map((pokemon: { id: any; pokemonforms: { is_battle_only: boolean; pokemonformnames: any[]; }[]; pokemonspecy: { pokemonspeciesnames: any[]; }; }) => {
            const id = pokemon.id
            const findName = (language: number) =>
                findDisplayedForm(pokemon.pokemonforms).pokemonformnames
                    .find(pokemonform => pokemonform.language_id === language)
                    ?.pokemon_name
                || pokemon.pokemonspecy.pokemonspeciesnames
                    .find(pokemonspecy => pokemonspecy.language_id === language)
                    ?.name

            return { id, name: findName(languageId) ?? findName(FALLBACK_LANG_ID) }
        })

        if (this.generation) {
            const generationPokemonIdList = pokemonList.filter(
                (pokemon: { pokemonforms: { is_battle_only: boolean; pokemonformgenerations: any[]; }[]; }) =>
                    Math.min(
                        GENERATION_WITHOUT_ROWS,
                        ...findDisplayedForm(pokemon.pokemonforms).pokemonformgenerations.map((generation: { generation_id: number; }) => generation.generation_id)
                    ) === this.generation
            ).map((pokemon: { id: any; }) => pokemon.id)
            resultPokemonList = resultPokemonList.filter((pokemon: { id: any; }) => generationPokemonIdList.includes(pokemon.id))
        }

        if (this.evolves !== undefined) {
            const evolvesPokemonList = pokemonList.filter(
                (pokemon: { pokemonspecy: { evolutionchain: { pokemonspecies: any[]; } | null; id: any; }; }) => {
                    const pokemonspecies = pokemon.pokemonspecy.evolutionchain?.pokemonspecies ?? []
                    if (this.evolves) {
                        return pokemonspecies.some(
                            pokemonSpecy =>
                                pokemonSpecy.evolves_from_species_id === pokemon.pokemonspecy.id)
                    } else {
                        return pokemonspecies.every(
                            pokemonSpecy =>
                                pokemonSpecy.evolves_from_species_id !== pokemon.pokemonspecy.id)
                    }
                }).map((pokemon: { id: any; }) => pokemon.id)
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



        return resultPokemonList.map((pokemon: { name: any; }) => pokemon.name)
    }
}

export default PokemonQueryBuilder;