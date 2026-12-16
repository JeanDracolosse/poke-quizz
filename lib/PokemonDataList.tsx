import fs from "fs";
import path from "path";
import Papa from "papaparse";

// Stellar, unknown and shadow.
const TYPE_IDS_WITHOUT_POKEMON = ["19", "10001", "10002"];

const ENGLISH_ID = "9";

// Damage class ids of moves.csv.
const DAMAGE_CLASSES: Record<string, string> = { "1": "Statut", "2": "Physique", "3": "Spéciale" };

function readCsv(name: string): Record<string, string>[] {
  const file = fs.readFileSync(path.join(process.cwd(), "data", name), "utf8");
  return Papa.parse<Record<string, string>>(file, { header: true, skipEmptyLines: true }).data;
}

/** Joins the lines of an in-game text, which are cut for small screens, sometimes with a soft hyphen. */
function cleanText(text: string): string {
  return text.replace(/­\s*/g, "").replace(/\s+/g, " ").trim();
}

/**
 * Reads the in-game descriptions of a flavor text file, in the language or else in English.
 *
 * @param name - The CSV file, with the latest text only for each id and language.
 * @param idColumn - Column of the move or ability id.
 * @param language_id - Language to prefer.
 * @returns The description of each id.
 */
function readDescriptions(name: string, idColumn: string, language_id: number): Map<string, string> {
  const rows = readCsv(name);
  const pick = (languageId: string) => rows
    .filter(row => row.language_id === languageId)
    .map(row => [row[idColumn], cleanText(row.flavor_text)] as const);
  return new Map([...pick(ENGLISH_ID), ...pick(language_id.toString())]);
}

// Alphabetical, with accented letters among the plain ones (É with E).
const NAME_ORDER = new Intl.Collator("fr", { sensitivity: "base", numeric: true });

/** Name of each species, in the language or else in English, in alphabetical order. */
export function getSpecies(language_id: number): { id: string, name: string }[] {
  const rows = readCsv("pokemon_species_names.csv");
  const pick = (languageId: string) => rows
    .filter(row => row.local_language_id === languageId)
    .map(row => [row.pokemon_species_id, row.name] as const);
  const names = new Map([...pick(ENGLISH_ID), ...pick(language_id.toString())]);
  return [...names].map(([id, name]) => ({ id, name })).sort((a, b) => NAME_ORDER.compare(a.name, b.name));
}

export function getAbilities(language_id: number) {
  const descriptions = readDescriptions("ability_flavor_text.csv", "ability_id", language_id);

  return readCsv("ability_names.csv")
    .filter(row => row.local_language_id === language_id.toString())
    .map(row => ({
      id: row.ability_id,
      name: row.name,
      description: descriptions.get(row.ability_id),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** Type, category, power, accuracy and PP of each move, such as "Électrik · Spéciale · Puissance 90 · PP 15". */
function readMoveDetails(language_id: number): Map<string, string> {
  const typeNames = new Map(readCsv("type_names.csv")
    .filter(row => row.local_language_id === language_id.toString())
    .map(row => [row.type_id, row.name]));

  return new Map(readCsv("moves.csv").map(row => [row.id, [
    typeNames.get(row.type_id),
    DAMAGE_CLASSES[row.damage_class_id],
    row.power && `Puissance ${row.power}`,
    row.accuracy && `Précision ${row.accuracy} %`,
    row.pp && `PP ${row.pp}`,
  ].filter(Boolean).join(" · ")]));
}

export function getEggGroups(language_id: number) {
  const file = fs.readFileSync(path.join(process.cwd(), "data", "egg_group_prose.csv"), "utf8");

  const parsed = Papa.parse<any>(file, {
    header: true,
    skipEmptyLines: true
  });

  return parsed.data
    .filter(row => row.local_language_id === language_id.toString())
    .map(row => ({
      id: row.egg_group_id,
      name: row.name
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}


export function getMoves(language_id: number) {
  const details = readMoveDetails(language_id);
  const descriptions = readDescriptions("move_flavor_text.csv", "move_id", language_id);

  return readCsv("move_names.csv")
    .filter(row => row.local_language_id === language_id.toString())
    .map(row => ({
      id: row.move_id,
      name: row.name,
      details: details.get(row.move_id),
      description: descriptions.get(row.move_id),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function getColors(language_id: number) {
  const file = fs.readFileSync(path.join(process.cwd(), "data", "pokemon_color_names.csv"), "utf8");

  const parsed = Papa.parse<any>(file, {
    header: true,
    skipEmptyLines: true
  });

  return parsed.data
    .filter(row => row.local_language_id === language_id.toString())
    .map(row => ({
      id: row.pokemon_color_id,
      name: row.name
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function getHabitats(language_id: number) {
  const file = fs.readFileSync(path.join(process.cwd(), "data", "pokemon_habitat_names.csv"), "utf8");

  const parsed = Papa.parse<any>(file, {
    header: true,
    skipEmptyLines: true
  });

  return parsed.data
    .filter(row => row.local_language_id === language_id.toString())
    .map(row => ({
      id: row.pokemon_habitat_id,
      name: row.name.charAt(0).toUpperCase() + row.name.slice(1)
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function getTypes(language_id: number) {
  const file = fs.readFileSync(path.join(process.cwd(), "data", "type_names.csv"), "utf8");

  const parsed = Papa.parse<any>(file, {
    header: true,
    skipEmptyLines: true
  });

  return parsed.data
    .filter(row => row.local_language_id === language_id.toString())
    .filter(row => !TYPE_IDS_WITHOUT_POKEMON.includes(row.type_id))
    .map(row => ({
      id: row.type_id,
      name: row.name
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function getShapes(language_id: number) {
  const file = fs.readFileSync(path.join(process.cwd(), "data", "pokemon_shape_prose.csv"), "utf8");

  const parsed = Papa.parse<any>(file, {
    header: true,
    skipEmptyLines: true
  });

  return parsed.data
    .filter(row => row.local_language_id === language_id.toString())
    .map(row => ({
      id: row.pokemon_shape_id,
      name: row.name
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}