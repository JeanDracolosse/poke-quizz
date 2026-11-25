/** Background colors of types, by id. */
export const TYPE_COLORS: Record<string, string> = {
    1: "#a8a77a", // Normal
    2: "#c22e28", // Fighting
    3: "#a98ff3", // Flying
    4: "#a33ea1", // Poison
    5: "#e2bf65", // Ground
    6: "#b6a136", // Rock
    7: "#a6b91a", // Bug
    8: "#735797", // Ghost
    9: "#b7b7ce", // Steel
    10: "#ee8130", // Fire
    11: "#6390f0", // Water
    12: "#7ac74c", // Grass
    13: "#f7d02c", // Electric
    14: "#f95587", // Psychic
    15: "#96d9d6", // Ice
    16: "#6f35fc", // Dragon
    17: "#705746", // Dark
    18: "#d685ad", // Fairy
};

/** Pokédex colors, by id. */
export const POKEDEX_COLORS: Record<string, string> = {
    1: "#303030", // Black
    2: "#3f7fe0", // Blue
    3: "#8d5a33", // Brown
    4: "#8e8e93", // Gray
    5: "#3fa35b", // Green
    6: "#f29ac0", // Pink
    7: "#8e4fb8", // Purple
    8: "#d9383a", // Red
    9: "#ffffff", // White
    10: "#f5cf3a", // Yellow
};

/** Notes on the egg groups whose names don't say enough, by id. */
const EGG_GROUP_NOTES: Record<string, string> = {
    2: "amphibies",
    9: "invertébrés",
    12: "poissons, céphalopodes",
};

export function findEggGroupLabel({ id, name }: { id: string, name: string }): string {
    return EGG_GROUP_NOTES[id] ? `${name} (${EGG_GROUP_NOTES[id]})` : name;
}

/** Path of the icon of a body shape, in the public folder. */
export function findShapeImage(shapeId: string): string {
    return `/shapes/${shapeId}.png`;
}
