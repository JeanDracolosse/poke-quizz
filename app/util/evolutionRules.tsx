import type { SelectData } from "./criteria";

/** Game-style category of an evolution. */
export type EvolutionMethod = "level" | "item" | "trade" | "happiness" | "move" | "location" | "other";

/** An evolution row of PokeAPI: how a species is obtained from the previous one. */
export type Evolution = {
    evolution_trigger_id: number;
    min_level: number | null;
    held_item_id: number | null;
    min_happiness: number | null;
    min_affection: number | null;
    min_beauty: number | null;
    known_move_id: number | null;
    known_move_type_id: number | null;
    location_id: number | null;
    party_species_id: number | null;
    party_type_id: number | null;
    needs_overworld_rain: boolean;
    turn_upside_down: boolean;
};

/** Columns of the evolution rows that `classifyEvolution` reads. */
export const EVOLUTION_FIELDS = `
              evolution_trigger_id
              min_level
              held_item_id
              min_happiness
              min_affection
              min_beauty
              known_move_id
              known_move_type_id
              location_id
              party_species_id
              party_type_id
              needs_overworld_rain
              turn_upside_down`;

/** PokeAPI ids of the evolution triggers that `classifyEvolution` tells apart. */
export const LEVEL_UP = 1;
export const TRADE = 2;
export const USE_ITEM = 3;

export const EVOLUTION_METHOD_DATA: SelectData = [
    { value: "level", label: "Niveau" },
    { value: "item", label: "Objet" },
    { value: "trade", label: "Échange" },
    { value: "happiness", label: "Bonheur" },
    { value: "move", label: "Attaque connue" },
    { value: "location", label: "Lieu" },
    { value: "other", label: "Autre" },
];

const IS_SET = { _is_null: false };

/**
 * Hasura filters on an evolution row that keep every row of the method, and a few others.
 * "other" has none: its rows have too many shapes.
 */
export const EVOLUTION_METHOD_FILTERS: Partial<Record<EvolutionMethod, object>> = {
    level: { evolution_trigger_id: { _eq: LEVEL_UP }, min_level: IS_SET },
    item: { _or: [{ evolution_trigger_id: { _eq: USE_ITEM } }, { held_item_id: IS_SET }] },
    trade: { evolution_trigger_id: { _eq: TRADE } },
    happiness: { _or: [{ min_happiness: IS_SET }, { min_affection: IS_SET }] },
    move: { _or: [{ known_move_id: IS_SET }, { known_move_type_id: IS_SET }] },
    location: { location_id: IS_SET },
};

/** Category of an evolution row. The first matching rule wins. */
export function classifyEvolution(evolution: Evolution): EvolutionMethod {
    const { evolution_trigger_id: trigger } = evolution;
    if (trigger === TRADE) {
        return "trade";
    }
    if (trigger === USE_ITEM) {
        return "item";
    }
    if (trigger !== LEVEL_UP) {
        return "other";
    }
    if (evolution.held_item_id !== null) {
        return "item";
    }
    if (evolution.known_move_id !== null || evolution.known_move_type_id !== null) {
        return "move";
    }
    if (evolution.min_happiness !== null || evolution.min_affection !== null) {
        return "happiness";
    }
    if (evolution.location_id !== null) {
        return "location";
    }
    const isSpecial = evolution.min_beauty !== null || evolution.needs_overworld_rain || evolution.turn_upside_down
        || evolution.party_species_id !== null || evolution.party_type_id !== null;
    return evolution.min_level !== null && !isSpecial ? "level" : "other";
}
