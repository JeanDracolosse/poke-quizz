import { GRAPHQL_URL, LANG_ID } from "../Constants";
import type PokemonQueryBuilder from "./PokemonQueryBuilder";

/**
 * Runs the search on PokeAPI.
 *
 * @param queryBuilder - Builder holding the selected criteria.
 * @param types - Types, to name the forms that PokeAPI doesn't name.
 * @returns The names of the matching Pokémon.
 * @throws Error when the HTTP request or the GraphQL query fails.
 */
export default async function fetchPokemonNames(
    queryBuilder: PokemonQueryBuilder,
    types: { id: string, name: string }[] = [],
): Promise<string[]> {
    const response = await fetch(GRAPHQL_URL, {
        method: 'POST',
        body: JSON.stringify({
            query: queryBuilder.build(),
        })
    })

    if (!response.ok) {
        throw new Error(`PokeAPI responded with status ${response.status}`)
    }

    const body = await response.json()

    if (body.errors) {
        throw new Error(body.errors[0]?.message ?? "PokeAPI returned an error")
    }

    const typeNames = Object.fromEntries(types.map(type => [type.id, type.name]))

    return queryBuilder.formatReponse(body, LANG_ID, typeNames)
}
