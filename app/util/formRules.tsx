/**
 * Pokémon with the same species, stats and types as another one, listed by the id of the one to count.
 * Checked against the recorded PokeAPI data in tests/formRules.test.mjs.
 */
export const DUPLICATE_FORMS: Record<number, number[]> = {
    3: [10195],
    6: [10196],
    9: [10197],
    12: [10198],
    25: [
        10080, 10081, 10082, 10083, 10084, 10085, 10094, 10095, 10096, 10097, 10098, 10099, 10148, 10160, 10199,
    ],
    52: [10200],
    68: [10201],
    94: [10202],
    99: [10203],
    131: [10204],
    133: [10205],
    143: [10206],
    550: [10016, 10247],
    569: [10207],
    647: [10024],
    658: [10116],
    678: [10025],
    718: [10119],
    735: [10121],
    738: [10122],
    743: [10150],
    744: [10151],
    752: [10153],
    754: [10128],
    758: [10129],
    774: [10130, 10131, 10132, 10133, 10134, 10135],
    777: [10154],
    778: [10143, 10144, 10145],
    784: [10146],
    801: [10147],
    809: [10208],
    812: [10209],
    815: [10210],
    818: [10211],
    823: [10212],
    826: [10213],
    834: [10214],
    839: [10215],
    841: [10216],
    842: [10217],
    844: [10218],
    845: [10182, 10183],
    849: [10184, 10219, 10228],
    851: [10220],
    858: [10221],
    861: [10222],
    869: [10223],
    877: [10187],
    879: [10224],
    884: [10225],
    892: [10226],
    893: [10192],
    925: [10257],
    931: [10260, 10261, 10262],
    978: [10258, 10259],
    982: [10255],
    1007: [10264, 10265, 10266, 10267],
    1008: [10268, 10269, 10270, 10271],
    10092: [10093],
    10115: [10149],
    10118: [10181],
    10136: [10137, 10138, 10139, 10140, 10141, 10142],
    10191: [10227],
    10314: [10326],
    10317: [10318],
    10322: [10323, 10324],
};

/** Duplicates that appeared in a later generation than their main form: caps, cosplays, Gigantamax... */
export const DUPLICATES_OF_OLDER_FORMS = [
    10080, 10081, 10082, 10083, 10084, 10085, 10094, 10095, 10096, 10097, 10098, 10099, 10116, 10119, 10148, 10160,
    10195, 10196, 10197, 10198, 10199, 10200, 10201, 10202, 10203, 10204, 10205, 10206, 10207, 10208, 10209, 10210,
    10211, 10212, 10213, 10214, 10215, 10216, 10217, 10218, 10219, 10220, 10221, 10222, 10223, 10224, 10225, 10226,
    10227, 10228, 10247,
];

/**
 * Forms that don't evolve although another form of their species does: Kanto Farfetch'd and Mr. Mime, Johto Qwilfish
 * and Corsola, Hoenn Linoone, red- and blue-striped Basculin, Eternal Floette.
 */
export const NOT_EVOLVING_POKEMON_IDS = [83, 122, 211, 222, 264, 550, 10016, 10061];

/** Let's Go Pikachu and Eevee, Eternamax Eternatus and roaming Gimmighoul. */
export const EXCLUDED_POKEMON_IDS = [10158, 10159, 10190, 10263];

/** Arceus and Silvally: their types are stored on the forms of a single Pokémon. */
export const TYPED_FORM_POKEMON_IDS = [493, 773];
