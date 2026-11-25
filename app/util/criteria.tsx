/** Selected values of each criterion. */
export const NO_CRITERIA = {
    generation: [],
    ability: [],
    type: [],
    move: [],
    shape: [],
    eggGroup: [],
    habitat: [],
    color: [],
    evolutionStage: [],
    baby: [],
    legendary: [],
    mythical: [],
    evolve: [],
};

export type Criterion = keyof typeof NO_CRITERIA;

export type Criteria = Record<Criterion, string[]>;

/** How many values of a criterion a Pokémon can have at once. */
export const MAX_VALUES: Record<Criterion, number> = {
    generation: 1,
    ability: 3,
    type: 2,
    move: Infinity,
    shape: 1,
    eggGroup: 2,
    habitat: 1,
    color: 1,
    evolutionStage: 1,
    baby: 1,
    legendary: 1,
    mythical: 1,
    evolve: 1,
};
