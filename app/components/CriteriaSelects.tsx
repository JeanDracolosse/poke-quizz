"use client";

import { useState } from "react";
import PokemonQueryBuilder from "../util/PokemonQueryBuilder";
import fetchAnswers from "../util/fetchAnswers";
import { findEggGroupLabel } from "../util/appearance";
import {
    type Criteria, type Criterion, drawCriteria, isLearnable, MAX_LEVEL, NO_CRITERIA, RANGE_CRITERIA, type SelectData, STAT_IDS,
    summarizeCriteria, toBound,
} from "../util/criteria";
import { EVOLUTION_METHOD_DATA, type EvolutionMethod } from "../util/evolutionRules";
import CriteriaForm from "./CriteriaForm";
import { ColorIcon, CriterionChip, OptionDetails, ShapeIcon } from "./CriteriaOptions";
import Quiz from "./Quiz";
import type { Answer } from "../util/quiz";
import { Alert, Button, Flex, Grid, Group, NumberInput, Paper, Stack, Text, Tooltip } from '@mantine/core';

type Option = { id: string, name: string, details?: string, description?: string };

export type Props = {
    abilities: Option[];
    types: Option[];
    moves: Option[];
    shapes: Option[];
    eggGroups: Option[];
    habitats: Option[];
    colors: Option[];
};

const YES = "1";
const YES_NO_DATA: SelectData = [{ value: YES, label: "Oui" }, { value: "2", label: "Non" }];
const EVOLUTION_STAGE_DATA = toNumberData(3);
const GENERATION_DATA = toNumberData(9);
const LEVEL_DATA = toNumberData(MAX_LEVEL);
// Their chips show the details of each chosen value on hover.
const DETAILED_CRITERIA: Criterion[] = ["move", "ability"];
const MAX_RANDOM_CRITERIA = Object.keys(NO_CRITERIA).length;

function toSelectData(options: Option[]): SelectData {
    return options.map(({ id, name, details, description }) => ({ value: id, label: name, details, description }));
}

function toNumberData(max: number): SelectData {
    return Array.from({ length: max }, (_, n) => (n + 1).toString()).map(value => ({ value, label: value }));
}

function findDrawableValues(data: Record<Criterion, SelectData>): Criteria {
    const values = Object.fromEntries(
        Object.entries(data).map(([criterion, options]) => [criterion, options.map(({ value }) => value)])
    ) as Criteria;
    return { ...values, move: values.move.filter(isLearnable) };
}

export default function CriteriaSelects({ abilities, types, moves, shapes, eggGroups, habitats, colors }: Props) {
    const [criteria, setCriteria] = useState<Criteria>(NO_CRITERIA);
    const [randomCount, setRandomCount] = useState<number | string>(2);
    // The criteria inputs show only in custom mode.
    const [isCustom, setIsCustom] = useState(false);
    const [results, setResults] = useState<Answer[] | null>(null);
    const [searchFailed, setSearchFailed] = useState(false);
    const [isSearching, setIsSearching] = useState(false);

    const hasCriteria = Object.values(criteria).some(values => values.length > 0)

    // Stats have no options: the draw makes up their bounds.
    const data: Record<Criterion, SelectData> = {
        ...NO_CRITERIA,
        generation: GENERATION_DATA,
        ability: toSelectData(abilities),
        type: toSelectData(types),
        move: toSelectData(moves),
        shape: toSelectData(shapes),
        eggGroup: eggGroups.map(eggGroup => ({ value: eggGroup.id, label: findEggGroupLabel(eggGroup) })),
        habitat: toSelectData(habitats),
        color: toSelectData(colors),
        evolutionStage: EVOLUTION_STAGE_DATA,
        baby: YES_NO_DATA,
        legendary: YES_NO_DATA,
        mythical: YES_NO_DATA,
        evolve: YES_NO_DATA,
        evolutionMethod: EVOLUTION_METHOD_DATA,
        // Typed in an input, but listed so that the draw can pick one.
        evolutionLevel: LEVEL_DATA,
    }

    function renderChipIcon(criterion: Criterion) {
        const [id] = criteria[criterion]
        if (criterion === "shape") {
            return <ShapeIcon id={id} size={20} />
        }
        return criterion === "color" ? <ColorIcon id={id} size={14} /> : undefined
    }

    function changeCriteria(newCriteria: Criteria) {
        setCriteria(newCriteria)
        setResults(null)
        setSearchFailed(false)
    }

    async function handleSearch() {
        // Removes the previous quiz, so that the next one starts from zero.
        setResults(null)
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

        setSearchFailed(false)
        setIsSearching(true)
        try {
            setResults(await fetchAnswers(queryBuilder, types))
        } catch (error) {
            console.error(error)
            setSearchFailed(true)
        } finally {
            setIsSearching(false)
        }
    }

    return (
        <Grid gap="md" rowGap="xl" columnGap="sm">
            <Grid.Col span={12}>
                <Flex data-actions gap="md" align="flex-end" justify="space-between" wrap="wrap">
                    <Group gap="md" align="flex-end">
                        <NumberInput
                            label="Nombre de critères"
                            value={randomCount}
                            onChange={setRandomCount}
                            min={1}
                            max={MAX_RANDOM_CRITERIA}
                            allowDecimal={false}
                            allowNegative={false}
                            w={160}
                            disabled={isSearching} />
                        <Button
                            variant="light"
                            onClick={() => changeCriteria(drawCriteria(Number(randomCount), findDrawableValues(data)))}
                            disabled={isSearching || Number(randomCount) < 1}>
                            Au hasard
                        </Button>
                        <Button
                            variant={isCustom ? "filled" : "light"}
                            aria-pressed={isCustom}
                            onClick={() => setIsCustom(!isCustom)}
                            disabled={isSearching}>
                            Personnalisé
                        </Button>
                    </Group>
                    <Group gap="md">
                        <Button
                            variant="subtle"
                            onClick={() => changeCriteria(NO_CRITERIA)}
                            disabled={isSearching || !hasCriteria}>
                            Tout effacer
                        </Button>
                        <Button onClick={handleSearch} disabled={!hasCriteria} loading={isSearching}>
                            C&apos;est parti !
                        </Button>
                    </Group>
                </Flex>
            </Grid.Col>

            {isCustom && (
                <Grid.Col span={12}>
                    <Paper withBorder p="md">
                        <CriteriaForm criteria={criteria} data={data} onChange={changeCriteria} disabled={isSearching} />
                    </Paper>
                </Grid.Col>
            )}

            <Grid.Col span={12}>
                <Flex gap="xl"
                    justify="flex-start"
                    align="center">
                    {searchFailed && (
                        <Alert color="red">La recherche a échoué. Réessayez plus tard.</Alert>
                    )}
                </Flex>
            </Grid.Col>

            {hasCriteria && (
                <Grid.Col span={12}>
                    <Group data-summary gap="xs">
                        {summarizeCriteria(criteria, data).map(({ criterion, label, value }) => {
                            const chip = (
                                <CriterionChip
                                    key={criterion}
                                    label={label}
                                    value={value}
                                    icon={renderChipIcon(criterion)}
                                    onRemove={() => changeCriteria({ ...criteria, [criterion]: [] })}
                                    disabled={isSearching} />
                            )
                            const options = DETAILED_CRITERIA.includes(criterion)
                                ? data[criterion].filter(option => criteria[criterion].includes(option.value))
                                : []
                            return options.length === 0 ? chip : (
                                <Tooltip key={criterion} multiline w={320} withArrow label={
                                    <Stack gap="xs">
                                        {options.map(option => (
                                            <div key={option.value}>
                                                <Text size="sm" fw={700}>{option.label}</Text>
                                                <OptionDetails details={option.details} description={option.description} />
                                            </div>
                                        ))}
                                    </Stack>
                                }>
                                    {chip}
                                </Tooltip>
                            )
                        })}
                    </Group>
                </Grid.Col>
            )}

            <Grid.Col span={12}>
                {results && <Quiz answers={results} />}
            </Grid.Col>
        </Grid>
    );
}
