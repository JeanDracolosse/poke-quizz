/**
 * A cell of the quiz. Forms merged into one cell (same stats and types) list their names in `formNames`,
 * and `name` shows them all.
 */
export type Answer = { name: string; speciesName: string; speciesId: number; formNames?: string[]; };

/** Simplifies a name so that accents, capitals, spaces and punctuation don't matter. */
export function normalizeName(name: string): string {
    return name
        .toLowerCase()
        .replaceAll("œ", "oe")
        .normalize("NFD")
        .replace(/[^a-z0-9]/g, "");
}

/** Letters of a name, simplified as in `normalizeName`. Spaces and punctuation are not letters. */
export function findLetterKeys(name: string): string[] {
    return [...name].map(normalizeName).filter(key => key !== "");
}

/** Letter hint levels: 0 none, 1 blanks only, 2 the first letter and those shared with surrounding found answers. */
export type LetterLevel = 0 | 1 | 2;

function countSharedKeys(keys: string[], otherKeys: string[]): number {
    let count = 0;
    while (count < keys.length && keys[count] === otherKeys[count]) {
        count++;
    }
    return count;
}

/**
 * Counts the letters the letter hint shows in each cell. At level 2, a missing answer shows its first letter, or,
 * when found answers surround it in the list, the letters it shares with the closer of the two.
 *
 * @param keys - Letters of each answer, from `findLetterKeys`, in the order of the list.
 * @param found - Indexes of the found answers, which show no hint.
 * @param level - Letter hint level.
 * @returns The number of letters to show for each answer.
 */
export function countHintLetters(keys: string[][], found: Set<number>, level: LetterLevel): number[] {
    if (level < 2) {
        return keys.map(() => 0);
    }
    const before: (number | undefined)[] = [];
    const after: (number | undefined)[] = [];
    for (let index = 0, last: number | undefined; index < keys.length; index++) {
        before[index] = last;
        last = found.has(index) ? index : last;
    }
    for (let index = keys.length - 1, last: number | undefined; index >= 0; index--) {
        after[index] = last;
        last = found.has(index) ? index : last;
    }

    return keys.map((letters, index) => {
        const [previous, next] = [before[index], after[index]];
        if (found.has(index)) {
            return 0;
        }
        if (previous === undefined || next === undefined) {
            return 1;
        }
        return Math.max(1, countSharedKeys(letters, keys[previous]), countSharedKeys(letters, keys[next]));
    });
}

/**
 * Shows the letters of a name as blanks, except the first ones, such as "R a _ _ _ _".
 * The last letter always stays hidden. Spaces and punctuation are shown as they are.
 *
 * @param name - Name to hint.
 * @param shown - Number of letters to show.
 * @returns The letters, separated by spaces.
 */
export function formatLetterHint(name: string, shown: number): string {
    const chars = [...name].map(char => ({ char, isLetter: normalizeName(char) !== "" }));
    const visible = Math.min(shown, chars.filter(({ isLetter }) => isLetter).length - 1);
    let letters = 0;
    return chars.map(({ char, isLetter }) => !isLetter || letters++ < visible ? char : "_").join(" ");
}

/**
 * Finds the answers that a typed name gives. A species name gives all the forms of the species,
 * and any name of a merged cell gives that cell.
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
    return answers.flatMap(({ name, speciesName, formNames = [name] }, index) =>
        [speciesName, ...formNames].some(accepted => normalizeName(accepted) === normalized) ? [index] : []);
}
