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
    evolutionMethod: [],
    evolutionLevel: [],
    hp: [],
    attack: [],
    defense: [],
    specialAttack: [],
    specialDefense: [],
    speed: [],
    total: [],
    height: [],
    weight: [],
};

export type Criterion = keyof typeof NO_CRITERIA;

/** PokeAPI ids of the stats. */
export const STAT_IDS = { hp: 1, attack: 2, defense: 3, specialAttack: 4, specialDefense: 5, speed: 6 } as const;

/** Short names of the stat criteria, used by their inputs. */
export const STAT_NAMES = {
    hp: "PV",
    attack: "Attaque",
    defense: "Défense",
    specialAttack: "Attaque Spéciale",
    specialDefense: "Défense Spéciale",
    speed: "Vitesse",
    total: "Total",
} as const;

/** Short names of the range criteria: the stats, the height and the weight. */
export const RANGE_NAMES = { ...STAT_NAMES, height: "Taille", weight: "Poids" } as const;

export type RangeCriterion = keyof typeof RANGE_NAMES;

/** Criteria holding [min, max], where an empty string is no bound. */
export const RANGE_CRITERIA = Object.keys(RANGE_NAMES) as RangeCriterion[];

/** Stats and their total, shown together in the form. */
export const STAT_CRITERIA = Object.keys(STAT_NAMES) as RangeCriterion[];

/** Units of the range criteria that have one. Their bounds can have a decimal. */
export const RANGE_UNITS: Partial<Record<RangeCriterion, string>> = { height: "m", weight: "kg" };

function isRange(criterion: Criterion): criterion is RangeCriterion {
    return criterion in RANGE_NAMES;
}

/** Builds a value for each range criterion. */
function forRanges<T>(toValue: (criterion: RangeCriterion) => T): Record<RangeCriterion, T> {
    return Object.fromEntries(RANGE_CRITERIA.map(criterion => [criterion, toValue(criterion)])) as Record<RangeCriterion, T>;
}

export type Criteria = Record<Criterion, string[]>;

/** Options of a select. Moves and abilities also have details and a description. */
export type SelectData = { value: string, label: string, details?: string, description?: string }[];

export const LABELS: Record<Criterion, string> = {
    type: "Type",
    ability: "Talent",
    move: "Attaque",
    evolutionStage: "Stade d'évolution",
    evolve: "Stade final",
    evolutionMethod: "Méthode d'évolution",
    evolutionLevel: "Niveau d'évolution",
    generation: "Génération",
    baby: "Bébé",
    mythical: "Fabuleux",
    legendary: "Légendaire",
    shape: "Forme",
    eggGroup: "Groupe d'œuf",
    habitat: "Habitat",
    color: "Couleur",
    // "Statistique" tells them apart from the move criterion in the summary.
    ...forRanges(criterion => `Statistique ${RANGE_NAMES[criterion]}`),
    hp: "PV",
    total: "Total des statistiques",
    height: RANGE_NAMES.height,
    weight: RANGE_NAMES.weight,
};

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
    evolutionMethod: 1,
    evolutionLevel: 1,
    // A min and a max.
    ...forRanges(() => 2),
};

/** Highest evolution level. */
export const MAX_LEVEL = 100;

/**
 * Lowest and highest value of each range criterion among the counted Pokémon, in meters and kilograms for height
 * and weight. Checked against the recorded PokeAPI data in tests/criteria.test.mjs.
 */
export const RANGE_LIMITS: Record<RangeCriterion, { min: number; max: number; }> = {
    hp: { min: 1, max: 255 },
    attack: { min: 5, max: 190 },
    defense: { min: 5, max: 230 },
    specialAttack: { min: 10, max: 216 },
    specialDefense: { min: 20, max: 230 },
    speed: { min: 5, max: 200 },
    total: { min: 175, max: 780 },
    height: { min: 0.1, max: 75 },
    weight: { min: 0.1, max: 1000 },
};

const CRITERIA = Object.keys(NO_CRITERIA) as Criterion[];

/** Criteria that need a Pokémon that evolves next. */
const NEXT_EVOLUTION_CRITERIA: Criterion[] = ["evolutionMethod", "evolutionLevel"];

/** Values that mean a final Pokémon: "Stade final" Oui, and the third stage. */
const FINAL_VALUES: [Criterion, string][] = [["evolve", "1"], ["evolutionStage", "3"]];

/** Whether a draw must leave out this value, because it can't match with what is already drawn. */
function conflicts(criterion: Criterion, value: string, drawn: Criteria): boolean {
    if (NEXT_EVOLUTION_CRITERIA.includes(criterion)) {
        return FINAL_VALUES.some(([final, finalValue]) => drawn[final].includes(finalValue));
    }
    return FINAL_VALUES.some(([final, finalValue]) => final === criterion && finalValue === value)
        && NEXT_EVOLUTION_CRITERIA.some(other => drawn[other].length > 0);
}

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

/** Number of a bound, or undefined when it is empty. */
export function toBound(value: string): number | undefined {
    return value ? Number(value) : undefined;
}

/** Value of a range criterion, or no value when both bounds are empty. */
export function toRange(min: string, max: string): string[] {
    return min === "" && max === "" ? [] : [min, max];
}

/** Describes a range, such as "50 à 100", "≥ 1,5 m" or "≤ 300", with French decimals. */
function formatRange([min, max]: string[], unit?: string): string {
    const format = (bound: string) => Number(bound).toLocaleString("fr");
    const text = min === "" ? `≤ ${format(max)}` : max === "" ? `≥ ${format(min)}` : `${format(min)} à ${format(max)}`;
    return unit ? `${text} ${unit}` : text;
}

/** Describes each chosen criterion, such as { criterion: "type", label: "Type", value: "Feu, Vol" }. */
export function summarizeCriteria(
    criteria: Criteria,
    data: Partial<Record<Criterion, SelectData>>,
): { criterion: Criterion; label: string; value: string; }[] {
    return (Object.keys(LABELS) as Criterion[])
        .filter(criterion => criteria[criterion].length > 0)
        .map(criterion => ({
            criterion,
            label: LABELS[criterion],
            value: isRange(criterion)
                ? formatRange(criteria[criterion], RANGE_UNITS[criterion])
                : criteria[criterion]
                    .map(value => data[criterion]?.find(option => option.value === value)?.label ?? value)
                    .join(", "),
        }));
}

type Limits = { min: number; max: number; };

/** Draws a whole number from first to last, both included. */
function drawInteger(first: number, last: number, random: () => number): number {
    return first + Math.floor(random() * (last - first + 1));
}

/** Draws a range of whole numbers within the limits: a min, a max, or both. */
function drawRange({ min, max }: Limits, random: () => number): string[] {
    const drawBound = () => drawInteger(Math.ceil(min), Math.floor(max), random);
    const [a, b] = [drawBound(), drawBound()];
    const kind = Math.floor(random() * 3);
    if (kind === 0 || a === b) {
        return [String(a), ""];
    }
    return kind === 1 ? ["", String(a)] : [String(Math.min(a, b)), String(Math.max(a, b))];
}

/**
 * Draws a range of whole numbers that contains the value: a min, a max, or both.
 * Bounds stay strictly inside the limits, so that each one leaves out some Pokémon.
 *
 * @returns The range, or no range when no bound fits (a value at both limits).
 */
function drawRangeAround(value: number, { min, max }: Limits, random: () => number): string[] {
    const lows = [Math.floor(min) + 1, Math.floor(value)];
    const highs = [Math.ceil(value), Math.ceil(max) - 1];
    const kinds = [
        ...(lows[0] <= lows[1] ? ["min"] : []),
        ...(highs[0] <= highs[1] ? ["max"] : []),
    ];
    if (kinds.length === 2) {
        kinds.push("both");
    }
    if (kinds.length === 0) {
        return [];
    }
    const kind = kinds[Math.floor(random() * kinds.length)];
    const low = kind === "max" ? "" : String(drawInteger(lows[0], lows[1], random));
    const high = kind === "min" ? "" : String(drawInteger(highs[0], highs[1], random));
    return [low, high];
}

/** Value of each range criterion for one Pokémon. */
export type RangeValues = Partial<Record<RangeCriterion, number>>;

/** One drawn value, or the [min, max] of a range. */
export type Clue = { criterion: Criterion; values: string[]; };

/** Adds a clue to criteria: a range replaces its bounds, another value is added to the others. */
function addClue(criteria: Criteria, { criterion, values }: Clue): Criteria {
    return { ...criteria, [criterion]: isRange(criterion) ? values : [...criteria[criterion], ...values] };
}

/**
 * Criteria of the first clues.
 *
 * @param clues - Clues, in the order they were drawn.
 * @param shown - Number of clues to add up.
 */
export function revealClues(clues: Clue[], shown: number): Criteria {
    return clues.slice(0, shown).reduce(addClue, { ...NO_CRITERIA });
}

/**
 * Draws random criteria, one clue at a time. A criterion that accepts several values can be drawn several times.
 * Ranges get random bounds, around their value when ranges are given. Other criteria without values are never drawn.
 *
 * @param count - Number of clues to draw, fewer if there aren't enough. Infinity draws them all.
 * @param values - Possible values of each criterion.
 * @param random - Random number generator, from 0 to 1 excluded.
 * @param ranges - Values that the drawn ranges must contain. When given, ranges without a value are never drawn.
 * @returns The clues, in the order they were drawn.
 */
export function drawClues(
    count: number,
    values: Criteria,
    random: () => number = Math.random,
    ranges?: RangeValues,
): Clue[] {
    const pick = <T,>(items: T[]) => items[Math.floor(random() * items.length)];
    const clues: Clue[] = [];
    let drawn: Criteria = { ...NO_CRITERIA };
    // Ranges whose value leaves no bound to draw.
    const skipped = new Set<Criterion>();

    while (clues.length < count) {
        const findRemaining = (criterion: Criterion) => values[criterion]
            .filter(value => !drawn[criterion].includes(value) && !conflicts(criterion, value, drawn));
        const isAvailable = (criterion: Criterion) => isRange(criterion)
            ? drawn[criterion].length === 0 && !skipped.has(criterion)
                && (ranges === undefined || ranges[criterion] !== undefined)
            : drawn[criterion].length < MAX_VALUES[criterion] && findRemaining(criterion).length > 0;
        const available = CRITERIA.filter(isAvailable);
        if (available.length === 0) {
            break;
        }
        const criterion = pick(available);
        const rangeValue = isRange(criterion) ? ranges?.[criterion] : undefined;
        const clue = {
            criterion,
            values: !isRange(criterion)
                ? [pick(findRemaining(criterion))]
                : rangeValue === undefined
                    ? drawRange(RANGE_LIMITS[criterion], random)
                    : drawRangeAround(rangeValue, RANGE_LIMITS[criterion], random),
        };
        if (clue.values.length === 0) {
            skipped.add(criterion);
            continue;
        }
        clues.push(clue);
        drawn = addClue(drawn, clue);
    }

    return clues;
}

/**
 * Draws random criteria, as `drawClues` does, all at once.
 *
 * @returns The drawn criteria.
 */
export function drawCriteria(
    count: number,
    values: Criteria,
    random: () => number = Math.random,
    ranges?: RangeValues,
): Criteria {
    const clues = drawClues(count, values, random, ranges);
    return revealClues(clues, clues.length);
}
