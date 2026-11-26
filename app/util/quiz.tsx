export type Answer = { name: string; speciesName: string; speciesId: number; };

/** Simplifies a name so that accents, capitals, spaces and punctuation don't matter. */
export function normalizeName(name: string): string {
    return name
        .toLowerCase()
        .replaceAll("œ", "oe")
        .normalize("NFD")
        .replace(/[^a-z0-9]/g, "");
}

/**
 * Shows the letters of a name as blanks, except its shortest start that no other name shares, such as "R a _ _ _ _".
 * The last letter always stays hidden. Spaces and punctuation are shown as they are.
 *
 * @param name - Name to hint.
 * @param otherNames - Names it must be told apart from.
 * @returns The letters, separated by spaces.
 */
export function formatLetterHint(name: string, otherNames: string[]): string {
    const chars = [...name];
    // A letter is a character that counts when names are compared.
    const keys = chars.map(normalizeName).filter(key => key !== "");
    const others = otherNames.map(normalizeName);
    let shown = 1;
    while (shown < keys.length && others.some(other => other.startsWith(keys.slice(0, shown).join("")))) {
        shown++;
    }
    shown = Math.min(shown, keys.length - 1);

    let letters = 0;
    return chars.map(char => {
        if (normalizeName(char) === "") {
            return char;
        }
        return letters++ < shown ? char : "_";
    }).join(" ");
}

/**
 * Finds the answers that a typed name gives. A species name gives all the forms of the species.
 *
 * @param answers - Answers of the quiz.
 * @param typed - Text typed by the player.
 * @returns The indexes of the matching answers.
 */
export function findMatches(answers: Answer[], typed: string): number[] {
    const normalized = normalizeName(typed);
    if (normalized === "") {
        return [];
    }
    return answers.flatMap(({ name, speciesName }, index) =>
        [name, speciesName].some(accepted => normalizeName(accepted) === normalized) ? [index] : []);
}
