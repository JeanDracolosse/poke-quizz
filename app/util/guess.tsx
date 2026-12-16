import type { Answer } from "./quiz";

/**
 * Whether a guess names the hidden Pokémon. Only the species counts: any of its forms is right.
 *
 * @param answer - The hidden Pokémon.
 * @param speciesId - Species chosen by the player.
 */
export function isRightGuess(answer: Answer, speciesId: string): boolean {
    return String(answer.speciesId) === speciesId;
}
