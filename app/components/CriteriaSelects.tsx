"use client";

import { useState } from "react";
import PokemonQueryBuilder from "../util/PokemonQueryBuilder";
import fetchPokemonNames from "../util/fetchPokemonNames";
import { findEggGroupLabel } from "../util/appearance";
import { type Criteria, type Criterion, drawCriteria, isLearnable, MAX_VALUES, NO_CRITERIA } from "../util/criteria";
import {
    ColorIcon, renderColorOption, renderShapeOption, renderTypeOption, renderTypePill, ShapeIcon,
} from "./CriteriaOptions";
import { CHUNK_SIZE } from "../Constants";
import { Alert, MultiSelect, NumberInput, Select, Table, Button, Spoiler, Grid, Text, Title, Flex } from '@mantine/core';

type Option = { id: string, name: string };

export type Props = {
    abilities: Option[];
    types: Option[];
    moves: Option[];
    shapes: Option[];
    eggGroups: Option[];
    habitats: Option[];
    colors: Option[];
};

type SelectData = { value: string, label: string }[];

const YES = "1";
const YES_NO_DATA: SelectData = [{ value: YES, label: "Oui" }, { value: "2", label: "Non" }];
const EVOLUTION_STAGE_DATA = toNumberData(3);
const GENERATION_DATA = toNumberData(9);
const MAX_RANDOM_CRITERIA = 13;

function toSelectData(options: Option[]): SelectData {
    return options.map(({ id, name }) => ({ value: id, label: name }));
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

function toRows(names: string[]): string[][] {
    const rows = [];
    for (let i = 0; i < names.length; i += CHUNK_SIZE) {
        rows.push(names.slice(i, i + CHUNK_SIZE));
    }
    return rows;
}

export default function CriteriaSelects({ abilities, types, moves, shapes, eggGroups, habitats, colors }: Props) {
    const [expanded, setExpanded] = useState(false);
    const [criteria, setCriteria] = useState<Criteria>(NO_CRITERIA);
    const [randomCount, setRandomCount] = useState<number | string>(2);
    const [results, setResults] = useState<string[] | null>(null);
    const [searchFailed, setSearchFailed] = useState(false);
    const [isSearching, setIsSearching] = useState(false);

    const hasCriteria = Object.values(criteria).some(values => values.length > 0)

    const data: Record<Criterion, SelectData> = {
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
    }

    function changeCriteria(newCriteria: Criteria) {
        setCriteria(newCriteria)
        setResults(null)
        setSearchFailed(false)
    }

    function selectProps(criterion: Criterion) {
        return {
            placeholder: "Sélectionner une valeur",
            data: data[criterion],
            value: criteria[criterion][0] ?? null,
            disabled: isSearching,
            onChange: (value: string | null) =>
                changeCriteria({ ...criteria, [criterion]: value === null ? [] : [value] }),
            allowDeselect: true,
        }
    }

    function multiSelectProps(criterion: Criterion) {
        return {
            placeholder: "Sélectionner des valeurs",
            data: data[criterion],
            value: criteria[criterion],
            maxValues: MAX_VALUES[criterion],
            disabled: isSearching,
            onChange: (values: string[]) => changeCriteria({ ...criteria, [criterion]: values }),
        }
    }

    async function handleSearch() {
        setExpanded(false)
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

        setIsSearching(true)
        try {
            setResults(await fetchPokemonNames(queryBuilder, types))
            setSearchFailed(false)
        } catch (error) {
            console.error(error)
            setResults(null)
            setSearchFailed(true)
        } finally {
            setIsSearching(false)
        }
    }

    return (
        <Grid gap="md" rowGap="xl" columnGap="sm">
            <Grid.Col span={12}>
                <Flex gap="md" align="flex-end">
                    <NumberInput
                        label="Nombre de critères aléatoires"
                        value={randomCount}
                        onChange={setRandomCount}
                        min={1}
                        max={MAX_RANDOM_CRITERIA}
                        allowDecimal={false}
                        disabled={isSearching} />
                    <Button
                        variant="light"
                        onClick={() => changeCriteria(drawCriteria(Number(randomCount), findDrawableValues(data)))}
                        disabled={isSearching || Number(randomCount) < 1}>
                        Au hasard
                    </Button>
                </Flex>
            </Grid.Col>

            <Grid.Col span={12}>
                <Title order={3}>Critères stratégiques</Title>

                <MultiSelect
                    label="Type"
                    {...multiSelectProps("type")}
                    renderOption={renderTypeOption}
                    renderPill={renderTypePill} />
                <MultiSelect label="Talent" {...multiSelectProps("ability")} />
                <MultiSelect label="Attaque" {...multiSelectProps("move")} />
            </Grid.Col>

            <Grid.Col span={12}>
                <Title order={3}>Évolutions</Title>

                <Select label="Stade d'évolution" {...selectProps("evolutionStage")} />
                <Select label="Stade final" {...selectProps("evolve")} />
            </Grid.Col>

            <Grid.Col span={12}>
                <Title order={3}>Génération</Title>

                <Select label="Génération" {...selectProps("generation")} />
            </Grid.Col>

            <Grid.Col span={12}>
                <Title order={3}>Pokémons particuliers</Title>

                <Select label="Bébé" {...selectProps("baby")} />
                <Select label="Fabuleux" {...selectProps("mythical")} />
                <Select label="Légendaire" {...selectProps("legendary")} />
            </Grid.Col>

            <Grid.Col span={12}>
                <Title order={3}>Critères du Pokédex</Title>

                <Select
                    label="Forme"
                    {...selectProps("shape")}
                    renderOption={renderShapeOption}
                    leftSection={criteria.shape[0] && <ShapeIcon id={criteria.shape[0]} />} />
                <MultiSelect label="Groupe d'oeuf" {...multiSelectProps("eggGroup")} />
                <Select label="Habitat" {...selectProps("habitat")} />
                <Select
                    label="Couleur"
                    {...selectProps("color")}
                    renderOption={renderColorOption}
                    leftSection={criteria.color[0] && <ColorIcon id={criteria.color[0]} />} />
            </Grid.Col>

            <Grid.Col span={12}>
                <Flex gap="xl"
                    justify="flex-start"
                    align="center">
                    <Button onClick={handleSearch} disabled={!hasCriteria} loading={isSearching}>
                        C&apos;est parti !
                    </Button>
                    {!hasCriteria && <Text>Choisissez au moins un critère.</Text>}
                    {results && <Title order={4}>{"Nombre total: " + results.length}</Title>}
                    {searchFailed && (
                        <Alert color="red">La recherche a échoué. Réessayez plus tard.</Alert>
                    )}
                </Flex>
            </Grid.Col>

            <Grid.Col span={12}>
                <Flex
                    justify="center"
                    align="center"
                    direction="column"
                    gap="xl">
                    {results && results.length > 0 && (
                        <Spoiler
                            maxHeight={0}
                            showLabel="Dévoiler la liste"
                            hideLabel="Cacher la liste"
                            expanded={expanded}
                            onExpandedChange={setExpanded}>
                            <div>
                                <Table.ScrollContainer minWidth={500}>
                                    <Table>
                                        <Table.Tbody>
                                            {toRows(results).map((row, i) => (
                                                <Table.Tr key={i}>
                                                    {row.map((name, j) => (
                                                        <Table.Td key={j}>{name}</Table.Td>
                                                    ))}
                                                </Table.Tr>
                                            ))}
                                        </Table.Tbody>
                                    </Table>
                                </Table.ScrollContainer>
                            </div>
                        </Spoiler>
                    )}
                </Flex>
            </Grid.Col>
        </Grid>
    );
}
