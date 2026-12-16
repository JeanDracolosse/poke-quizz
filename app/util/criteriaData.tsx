import { findEggGroupLabel } from "./appearance";
import { type Criterion, MAX_LEVEL, NO_CRITERIA, type SelectData } from "./criteria";
import { EVOLUTION_METHOD_DATA } from "./evolutionRules";

/** A value from the CSV files. Moves and abilities also have details and a description. */
export type Option = { id: string, name: string, details?: string, description?: string };

/** Options read from the CSV files, passed by the page to both game modes. */
export type OptionProps = {
    abilities: Option[];
    types: Option[];
    moves: Option[];
    shapes: Option[];
    eggGroups: Option[];
    habitats: Option[];
    colors: Option[];
};

const YES = "1";
const YES_NO_DATA: SelectData = [{ value: YES, label: "Oui" }, { value: "2", label: "Non" }];
const EVOLUTION_STAGE_DATA = toNumberData(3);
const GENERATION_DATA = toNumberData(9);
const LEVEL_DATA = toNumberData(MAX_LEVEL);

function toSelectData(options: Option[]): SelectData {
    return options.map(({ id, name, details, description }) => ({ value: id, label: name, details, description }));
}

function toNumberData(max: number): SelectData {
    return Array.from({ length: max }, (_, n) => (n + 1).toString()).map(value => ({ value, label: value }));
}

/** Options of each criterion. Stats have none: the draw makes up their bounds. */
export function buildCriteriaData(
    { abilities, types, moves, shapes, eggGroups, habitats, colors }: OptionProps,
): Record<Criterion, SelectData> {
    return {
        ...NO_CRITERIA,
        generation: GENERATION_DATA,
        ability: toSelectData(abilities),
        type: toSelectData(types),
        move: toSelectData(moves),
        shape: toSelectData(shapes),
        eggGroup: eggGroups.map(eggGroup => ({ value: eggGroup.id, label: findEggGroupLabel(eggGroup) })),
        habitat: toSelectData(habitats),
        color: toSelectData(colors),
        evolutionStage: EVOLUTION_STAGE_DATA,
        baby: YES_NO_DATA,
        legendary: YES_NO_DATA,
        mythical: YES_NO_DATA,
        evolve: YES_NO_DATA,
        evolutionMethod: EVOLUTION_METHOD_DATA,
        // Typed in an input, but listed so that the draw can pick one.
        evolutionLevel: LEVEL_DATA,
    };
}
