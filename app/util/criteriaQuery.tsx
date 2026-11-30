import PokemonQueryBuilder from "./PokemonQueryBuilder";
import { type Criteria, RANGE_CRITERIA, STAT_IDS, toBound } from "./criteria";
import type { EvolutionMethod } from "./evolutionRules";

const YES = "1";

/** Builder holding the criteria. Ids are parsed to integers here. */
export function toQueryBuilder(criteria: Criteria): PokemonQueryBuilder {
    const queryBuilder = new PokemonQueryBuilder()
    criteria.generation.forEach(id => queryBuilder.withGeneration(parseInt(id)))
    criteria.ability.forEach(id => queryBuilder.withAbility(parseInt(id)))
    criteria.type.forEach(id => queryBuilder.withType(parseInt(id)))
    criteria.move.forEach(id => queryBuilder.withMove(parseInt(id)))
    criteria.shape.forEach(id => queryBuilder.withShape(parseInt(id)))
    criteria.eggGroup.forEach(id => queryBuilder.withEggGroup(parseInt(id)))
    criteria.habitat.forEach(id => queryBuilder.withHabitat(parseInt(id)))
    criteria.color.forEach(id => queryBuilder.withColor(parseInt(id)))
    criteria.evolutionStage.forEach(stage => queryBuilder.withEvolutionStage(parseInt(stage)))
    criteria.baby.forEach(answer => queryBuilder.withBaby(answer === YES))
    criteria.legendary.forEach(answer => queryBuilder.withLegendary(answer === YES))
    criteria.mythical.forEach(answer => queryBuilder.withMythical(answer === YES))
    // "Stade final" Oui means that it doesn't evolve.
    criteria.evolve.forEach(answer => queryBuilder.withEvolve(answer !== YES))
    criteria.evolutionMethod.forEach(method => queryBuilder.withEvolutionMethod(method as EvolutionMethod))
    criteria.evolutionLevel.forEach(level => queryBuilder.withEvolutionLevel(parseInt(level)))
    for (const criterion of RANGE_CRITERIA) {
        const [min, max] = criteria[criterion].map(toBound)
        if (criterion === "total") {
            queryBuilder.withTotal(min, max)
        } else if (criterion === "height") {
            queryBuilder.withHeight(min, max)
        } else if (criterion === "weight") {
            queryBuilder.withWeight(min, max)
        } else {
            queryBuilder.withStat(STAT_IDS[criterion], min, max)
        }
    }
    return queryBuilder
}
