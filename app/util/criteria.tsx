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

const CRITERIA = Object.keys(NO_CRITERIA) as Criterion[];

/** Ranges of move ids that no counted Pokémon learns. */
const UNLEARNABLE_MOVES = [
    [165, 165], // Struggle
    [622, 658], [695, 703], [719, 719], [723, 728], // Z-moves
    [729, 741], // Let's Go partners
    [743, 743], [757, 774], // Max moves
    [896, 900], // Starmobiles
    [10001, 10018], // Shadow Pokémon
];

export function isLearnable(moveId: string): boolean {
    const id = Number(moveId);
    return !UNLEARNABLE_MOVES.some(([first, last]) => first <= id && id <= last);
}

/**
 * Draws random criteria. A criterion that accepts several values can be drawn several times.
 *
 * @param count - Number of values to draw, fewer if there aren't enough.
 * @param values - Possible values of each criterion.
 * @param random - Random number generator, from 0 to 1 excluded.
 * @returns The drawn criteria.
 */
export function drawCriteria(count: number, values: Criteria, random: () => number = Math.random): Criteria {
    const pick = <T,>(items: T[]) => items[Math.floor(random() * items.length)];
    const drawn: Criteria = { ...NO_CRITERIA };

    for (let i = 0; i < count; i++) {
        const findRemaining = (criterion: Criterion) => values[criterion].filter(value => !drawn[criterion].includes(value));
        const available = CRITERIA.filter(criterion =>
            drawn[criterion].length < MAX_VALUES[criterion] && findRemaining(criterion).length > 0);
        if (available.length === 0) {
            break;
        }
        const criterion = pick(available);
        drawn[criterion] = [...drawn[criterion], pick(findRemaining(criterion))];
    }

    return drawn;
}
