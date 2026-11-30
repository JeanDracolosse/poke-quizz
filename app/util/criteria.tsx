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

/** Highest bound of each range criterion. */
export const RANGE_LIMITS: Record<RangeCriterion, number> = { ...forRanges(() => 255), total: 1200, height: 100, weight: 1000 };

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

/** Draws a range within 1 and the limit: a min, a max, or both. */
function drawRange(limit: number, random: () => number): string[] {
    const drawBound = () => 1 + Math.floor(random() * limit);
    const [a, b] = [drawBound(), drawBound()];
    const kind = Math.floor(random() * 3);
    if (kind === 0 || a === b) {
        return [String(a), ""];
    }
    return kind === 1 ? ["", String(a)] : [String(Math.min(a, b)), String(Math.max(a, b))];
}

/** Draws a range within 1 and the limit that contains the value: a min, a max, or both. */
function drawRangeAround(value: number, limit: number, random: () => number): string[] {
    const floor = Math.floor(value);
    const ceil = Math.max(1, Math.ceil(value));
    const min = String(1 + Math.floor(random() * floor));
    const max = String(ceil + Math.floor(random() * (Math.max(limit, ceil) - ceil + 1)));
    // A value under 1 can't have a min of 1 or more.
    const kind = floor < 1 ? 1 : Math.floor(random() * 3);
    return kind === 0 ? [min, ""] : kind === 1 ? ["", max] : [min, max];
}

/** Value of each range criterion for one Pokémon. */
export type RangeValues = Partial<Record<RangeCriterion, number>>;

/**
 * Draws random criteria. A criterion that accepts several values can be drawn several times.
 * Ranges get random bounds, around their value when ranges are given. Other criteria without values are never drawn.
 *
 * @param count - Number of values to draw, fewer if there aren't enough.
 * @param values - Possible values of each criterion.
 * @param random - Random number generator, from 0 to 1 excluded.
 * @param ranges - Values that the drawn ranges must contain. When given, ranges without a value are never drawn.
 * @returns The drawn criteria.
 */
export function drawCriteria(
    count: number,
    values: Criteria,
    random: () => number = Math.random,
    ranges?: RangeValues,
): Criteria {
    const pick = <T,>(items: T[]) => items[Math.floor(random() * items.length)];
    const drawn: Criteria = { ...NO_CRITERIA };

    for (let i = 0; i < count; i++) {
        const findRemaining = (criterion: Criterion) => values[criterion]
            .filter(value => !drawn[criterion].includes(value) && !conflicts(criterion, value, drawn));
        const isAvailable = (criterion: Criterion) => isRange(criterion)
            ? drawn[criterion].length === 0 && (ranges === undefined || ranges[criterion] !== undefined)
            : drawn[criterion].length < MAX_VALUES[criterion] && findRemaining(criterion).length > 0;
        const available = CRITERIA.filter(isAvailable);
        if (available.length === 0) {
            break;
        }
        const criterion = pick(available);
        const rangeValue = isRange(criterion) ? ranges?.[criterion] : undefined;
        drawn[criterion] = !isRange(criterion)
            ? [...drawn[criterion], pick(findRemaining(criterion))]
            : rangeValue === undefined
                ? drawRange(RANGE_LIMITS[criterion], random)
                : drawRangeAround(rangeValue, RANGE_LIMITS[criterion], random);
    }

    return drawn;
}
