import { type Answer, findMatches } from "./quiz";

/**
 * Whether a guess names the hidden Pokémon: its species name or its form name, as the quiz accepts them.
 *
 * @param answer - The hidden Pokémon.
 * @param typed - Text typed by the player.
 */
export function isRightGuess(answer: Answer, typed: string): boolean {
    return findMatches([answer], typed).length > 0;
}
