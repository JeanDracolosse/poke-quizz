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

export function aResponse(...pokemon) {
  return { data: { pokemon } };
}
