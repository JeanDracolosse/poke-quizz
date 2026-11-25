"use client";

import { useState } from "react";
import PokemonQueryBuilder from "../util/PokemonQueryBuilder";
import fetchPokemonNames from "../util/fetchPokemonNames";
import { CHUNK_SIZE } from "../Constants";
import { Alert, Select, Table, Button, Spoiler, Grid, Text, Title, Flex } from '@mantine/core';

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

const NO_CRITERIA = {
    generation: null,
    ability: null,
    type: null,
    move: null,
    shape: null,
    eggGroup: null,
    habitat: null,
    color: null,
    evolutionStage: null,
    baby: null,
    legendary: null,
    mythical: null,
    evolve: null,
};

type Criterion = keyof typeof NO_CRITERIA;

const YES = "1";
const YES_NO_DATA = [{ value: YES, label: "Oui" }, { value: "2", label: "Non" }];
const EVOLUTION_STAGE_DATA = ["1", "2", "3"];
const GENERATION_DATA = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

function toSelectData(options: Option[]) {
    return options.map(({ id, name }) => ({ value: id, label: name }));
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
    const [criteria, setCriteria] = useState<Record<Criterion, string | null>>(NO_CRITERIA);
    const [results, setResults] = useState<string[] | null>(null);
    const [searchFailed, setSearchFailed] = useState(false);
    const [isSearching, setIsSearching] = useState(false);

    const hasCriteria = Object.values(criteria).some(value => value !== null)

    function criterionProps(criterion: Criterion) {
        return {
            placeholder: "Sélectionner une valeur",
            value: criteria[criterion],
            disabled: isSearching,
            onChange: (value: string | null) => {
                setCriteria(previous => ({ ...previous, [criterion]: value }))
                setResults(null)
                setSearchFailed(false)
            },
            allowDeselect: true,
        }
    }

    async function handleSearch() {
        setExpanded(false)
        const queryBuilder = new PokemonQueryBuilder()
        if (criteria.generation) {
            queryBuilder.withGeneration(parseInt(criteria.generation))
        }
        if (criteria.ability) {
            queryBuilder.withAbility(parseInt(criteria.ability))
        }
        if (criteria.type) {
            queryBuilder.withType(parseInt(criteria.type))
        }
        if (criteria.move) {
            queryBuilder.withMove(parseInt(criteria.move))
        }
        if (criteria.shape) {
            queryBuilder.withShape(parseInt(criteria.shape))
        }
        if (criteria.eggGroup) {
            queryBuilder.withEggGroup(parseInt(criteria.eggGroup))
        }
        if (criteria.habitat) {
            queryBuilder.withHabitat(parseInt(criteria.habitat))
        }
        if (criteria.color) {
            queryBuilder.withColor(parseInt(criteria.color))
        }
        if (criteria.evolutionStage) {
            queryBuilder.withEvolutionStage(parseInt(criteria.evolutionStage))
        }
        if (criteria.baby) {
            queryBuilder.withBaby(criteria.baby === YES)
        }
        if (criteria.legendary) {
            queryBuilder.withLegendary(criteria.legendary === YES)
        }
        if (criteria.mythical) {
            queryBuilder.withMythical(criteria.mythical === YES)
        }
        if (criteria.evolve) {
            queryBuilder.withEvolve(criteria.evolve !== YES)
        }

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
                <Title order={3}>Critères stratégiques</Title>

                <Select label="Type" data={toSelectData(types)} {...criterionProps("type")} />
                <Select label="Talent" data={toSelectData(abilities)} {...criterionProps("ability")} />
                <Select label="Attaque" data={toSelectData(moves)} {...criterionProps("move")} />
            </Grid.Col>

            <Grid.Col span={12}>
                <Title order={3}>Évolutions</Title>

                <Select label="Stade d'évolution" data={EVOLUTION_STAGE_DATA} {...criterionProps("evolutionStage")} />
                <Select label="Stade final" data={YES_NO_DATA} {...criterionProps("evolve")} />
            </Grid.Col>

            <Grid.Col span={12}>
                <Title order={3}>Génération</Title>

                <Select label="Génération" data={GENERATION_DATA} {...criterionProps("generation")} />
            </Grid.Col>

            <Grid.Col span={12}>
                <Title order={3}>Pokémons particuliers</Title>

                <Select label="Bébé" data={YES_NO_DATA} {...criterionProps("baby")} />
                <Select label="Fabuleux" data={YES_NO_DATA} {...criterionProps("mythical")} />
                <Select label="Légendaire" data={YES_NO_DATA} {...criterionProps("legendary")} />
            </Grid.Col>

            <Grid.Col span={12}>
                <Title order={3}>Critères du Pokédex</Title>

                <Select label="Forme" data={toSelectData(shapes)} {...criterionProps("shape")} />
                <Select label="Groupe d'oeuf" data={toSelectData(eggGroups)} {...criterionProps("eggGroup")} />
                <Select label="Habitat" data={toSelectData(habitats)} {...criterionProps("habitat")} />
                <Select label="Couleur" data={toSelectData(colors)} {...criterionProps("color")} />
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
