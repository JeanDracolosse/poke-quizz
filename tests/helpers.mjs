import fs from "node:fs";

export const FRENCH = 5;
export const ENGLISH = 9;

/** Returns the data of a recorded PokeAPI response. */
export function readFixture(name) {
  return JSON.parse(fs.readFileSync(new URL(`./fixtures/${name}.response.json`, import.meta.url), "utf8")).data;
}

export function aPokemon({
  id = 1,
  speciesId = id,
  generations = [1],
  versionGroup = 25,
  formNames = [],
  speciesNames = [{ language_id: FRENCH, name: `Espèce ${speciesId}` }],
  chain = [{ id: speciesId, evolves_from_species_id: null }],
} = {}) {
  return {
    id,
    pokemonforms: [{
      id,
      is_default: true,
      is_battle_only: false,
      is_mega: false,
      version_group_id: versionGroup,
      pokemonformgenerations: generations.map(generation_id => ({ generation_id })),
      pokemonformnames: formNames,
    }],
    pokemonspecy: {
      id: speciesId,
      evolutionchain: chain && { pokemonspecies: chain },
      pokemonspeciesnames: speciesNames,
    },
  };
}

/** An evolution row as PokeAPI returns it, with no condition by default. */
export function anEvolution(fields = {}) {
  return {
    evolution_trigger_id: 1,
    min_level: null,
    held_item_id: null,
    min_happiness: null,
    min_affection: null,
    min_beauty: null,
    known_move_id: null,
    known_move_type_id: null,
    location_id: null,
    party_species_id: null,
    party_type_id: null,
    needs_overworld_rain: false,
    turn_upside_down: false,
    ...fields,
  };
}

export function aResponse(...pokemon) {
  return { data: { pokemon } };
}

export function findNames(builder, response, languageId, typeNames) {
  return builder.formatReponse(response, languageId, typeNames).map(({ name }) => name);
}
