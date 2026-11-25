"use client";

import { useState } from "react";
import PokemonQueryBuilder from "../util/PokemonQueryBuilder";
import fetchPokemonNames from "../util/fetchPokemonNames";
import { CHUNK_SIZE } from "../Constants";
import { Alert, Select, Table, Button, Spoiler, Container, Box, Grid, Text, Title, Flex, Center } from '@mantine/core';


export type Props = {
    abilities: { id: string, name: string }[];
    types: { id: string, name: string }[];
    moves: { id: string, name: string }[];
    shapes: { id: string, name: string }[];
    eggGroups: { id: string, name: string }[];
    habitats: { id: string, name: string }[];
    colors: { id: string, name: string }[];
};

export default function CriteriaSelects({ abilities, types, moves, shapes, eggGroups, habitats, colors }: Props) {
    const [expanded, setExpanded] = useState(false);
    const [numberOfPokemon, setNumberOfPokemon] = useState<number | null>(null);

    const [selectedGeneration, setSelectedGeneration] = useState<string | null>(null);
    const [selectedAbility, setSelectedAbility] = useState<string | null>(null);
    const [selectedType, setSelectedType] = useState<string | null>(null);
    const [selectedMove, setSelectedMove] = useState<string | null>(null);
    const [selectedShape, setSelectedShape] = useState<string | null>(null);
    const [selectedEggGroup, setSelectedEggGroup] = useState<string | null>(null);
    const [selectedHabitat, setSelectedHabitat] = useState<string | null>(null);
    const [selectedColor, setSelectedColor] = useState<string | null>(null);
    const [selectedEvolutionStage, setSelectedEvolutionStage] = useState<string | null>(null);
    const [selectedBaby, setSelectedBaby] = useState<string | null>(null);
    const [selectedLegendary, setSelectedLegendary] = useState<string | null>(null);
    const [selectedMythical, setSelectedMythical] = useState<string | null>(null);
    const [selectedEvolve, setSelectedEvolve] = useState<string | null>(null);

    const [pokemonList, setPokemonList] = useState<string[][]>([]);
    const [searchFailed, setSearchFailed] = useState(false);
    const [isSearching, setIsSearching] = useState(false);

    const hasCriteria = [
        selectedGeneration, selectedAbility, selectedType, selectedMove, selectedShape, selectedEggGroup, selectedHabitat,
        selectedColor, selectedEvolutionStage, selectedBaby, selectedLegendary, selectedMythical, selectedEvolve,
    ].some(criterion => criterion !== null)

    function clearResults() {
        setNumberOfPokemon(null)
        setPokemonList([])
        setSearchFailed(false)
    }

    function changeCriterion(setCriterion: (value: string | null) => void) {
        return (value: string | null) => {
            setCriterion(value)
            clearResults()
        }
    }

    async function handleSearch() {
        setExpanded(false)
        let graphqlQueryBuilder: PokemonQueryBuilder = new PokemonQueryBuilder()
        if (selectedGeneration) {
            graphqlQueryBuilder = graphqlQueryBuilder.withGeneration(parseInt(selectedGeneration))
        }
        if (selectedAbility) {
            graphqlQueryBuilder = graphqlQueryBuilder.withAbility(parseInt(selectedAbility))
        }
        if (selectedType) {
            graphqlQueryBuilder = graphqlQueryBuilder.withType(parseInt(selectedType))
        }
        if (selectedMove) {
            graphqlQueryBuilder = graphqlQueryBuilder.withMove(parseInt(selectedMove))
        }
        if (selectedShape) {
            graphqlQueryBuilder = graphqlQueryBuilder.withShape(parseInt(selectedShape))
        }
        if (selectedEggGroup) {
            graphqlQueryBuilder = graphqlQueryBuilder.withEggGroup(parseInt(selectedEggGroup))
        }
        if (selectedHabitat) {
            graphqlQueryBuilder = graphqlQueryBuilder.withHabitat(parseInt(selectedHabitat))
        }
        if (selectedColor) {
            graphqlQueryBuilder = graphqlQueryBuilder.withColor(parseInt(selectedColor))
        }
        if (selectedEvolutionStage) {
            graphqlQueryBuilder = graphqlQueryBuilder.withEvolutionStage(parseInt(selectedEvolutionStage))
        }
        if (selectedBaby) {
            graphqlQueryBuilder = graphqlQueryBuilder.withBaby(selectedBaby === "1")
        }
        if (selectedLegendary) {
            graphqlQueryBuilder = graphqlQueryBuilder.withLegendary(selectedLegendary === "1")
        }
        if (selectedMythical) {
            graphqlQueryBuilder = graphqlQueryBuilder.withMythical(selectedMythical === "1")
        }
        if (selectedEvolve) {
            graphqlQueryBuilder = graphqlQueryBuilder.withEvolve(selectedEvolve !== "1")
        }

        let pokemonFullList: string[]
        setIsSearching(true)
        try {
            pokemonFullList = await fetchPokemonNames(graphqlQueryBuilder, types)
        } catch (error) {
            console.error(error)
            clearResults()
            setSearchFailed(true)
            return
        } finally {
            setIsSearching(false)
        }

        setSearchFailed(false)
        setNumberOfPokemon(pokemonFullList.length)
        const columns = [];
        for (let i = 0; i < pokemonFullList.length; i += CHUNK_SIZE) {
            columns.push(pokemonFullList.slice(i, i + CHUNK_SIZE));
        }
        setPokemonList(columns)
    }

    return (
        <Grid gap="md" rowGap="xl" columnGap="sm">
            <Grid.Col span={12}>
                <Title order={3}>Critères stratégiques</Title>

                <Select
                    label="Type"
                    placeholder="Sélectionner une valeur"
                    data={types.map(a => ({
                        value: a.id,
                        label: a.name
                    }))}
                    value={selectedType}
                    disabled={isSearching}
                    onChange={changeCriterion(setSelectedType)}
                    allowDeselect
                />
                <Select
                    label="Talent"
                    placeholder="Sélectionner une valeur"
                    data={abilities.map(a => ({
                        value: a.id,
                        label: a.name
                    }))}
                    value={selectedAbility}
                    disabled={isSearching}
                    onChange={changeCriterion(setSelectedAbility)}
                    allowDeselect
                />
                <Select
                    label="Attaque"
                    placeholder="Sélectionner une valeur"
                    data={moves.map(a => ({
                        value: a.id,
                        label: a.name
                    }))}
                    value={selectedMove}
                    disabled={isSearching}
                    onChange={changeCriterion(setSelectedMove)}
                    allowDeselect
                />
            </Grid.Col>

            <Grid.Col span={12}>
                <Title order={3}>Évolutions</Title>

                <Select
                    label="Stade d'évolution"
                    placeholder="Sélectionner une valeur"
                    data={Array.from({ length: 3 }, (_, n) => n + 1).map(evolutionStage => ({
                        value: evolutionStage.toString(),
                        label: evolutionStage.toString()
                    }))}
                    value={selectedEvolutionStage}
                    disabled={isSearching}
                    onChange={changeCriterion(setSelectedEvolutionStage)}
                    allowDeselect
                />
                <Select
                    label="Stade final"
                    placeholder="Sélectionner une valeur"
                    data={Array.from({ length: 2 }, (_, n) => n + 1).map(evolve => ({
                        value: evolve.toString(),
                        label: evolve === 1 ? "Oui" : "Non"
                    }))}
                    value={selectedEvolve}
                    disabled={isSearching}
                    onChange={changeCriterion(setSelectedEvolve)}
                    allowDeselect
                />
            </Grid.Col>


            <Grid.Col span={12}>
                <Title order={3}>Génération</Title>

                <Select
                    label="Génération"
                    placeholder="Sélectionner une valeur"
                    data={Array.from({ length: 9 }, (_, n) => n + 1).map(generation => ({
                        value: generation.toString(),
                        label: generation.toString()
                    }))}
                    value={selectedGeneration}
                    disabled={isSearching}
                    onChange={changeCriterion(setSelectedGeneration)}
                    allowDeselect
                />
            </Grid.Col>
            <Grid.Col span={12}>
                <Title order={3}>Pokémons particuliers</Title>

                <Select
                    label="Bébé"
                    placeholder="Sélectionner une valeur"
                    data={Array.from({ length: 2 }, (_, n) => n + 1).map(baby => ({
                        value: baby.toString(),
                        label: baby === 1 ? "Oui" : "Non"
                    }))}
                    value={selectedBaby}
                    disabled={isSearching}
                    onChange={changeCriterion(setSelectedBaby)}
                    allowDeselect
                />
                <Select
                    label="Fabuleux"
                    placeholder="Sélectionner une valeur"
                    data={Array.from({ length: 2 }, (_, n) => n + 1).map(mythical => ({
                        value: mythical.toString(),
                        label: mythical === 1 ? "Oui" : "Non"
                    }))}
                    value={selectedMythical}
                    disabled={isSearching}
                    onChange={changeCriterion(setSelectedMythical)}
                    allowDeselect
                />
                <Select
                    label="Légendaire"
                    placeholder="Sélectionner une valeur"
                    data={Array.from({ length: 2 }, (_, n) => n + 1).map(legendary => ({
                        value: legendary.toString(),
                        label: legendary === 1 ? "Oui" : "Non"
                    }))}
                    value={selectedLegendary}
                    disabled={isSearching}
                    onChange={changeCriterion(setSelectedLegendary)}
                    allowDeselect
                />
            </Grid.Col>
            <Grid.Col span={12}>
                <Title order={3}>Critères du Pokédex</Title>
                <Select
                    label="Forme"
                    placeholder="Sélectionner une valeur"
                    data={shapes.map(a => ({
                        value: a.id,
                        label: a.name
                    }))}
                    value={selectedShape}
                    disabled={isSearching}
                    onChange={changeCriterion(setSelectedShape)}
                    allowDeselect
                />
                <Select
                    label="Groupe d'oeuf"
                    placeholder="Sélectionner une valeur"
                    data={eggGroups.map(a => ({
                        value: a.id,
                        label: a.name
                    }))}
                    value={selectedEggGroup}
                    disabled={isSearching}
                    onChange={changeCriterion(setSelectedEggGroup)}
                    allowDeselect
                />
                <Select
                    label="Habitat"
                    placeholder="Sélectionner une valeur"
                    data={habitats.map(a => ({
                        value: a.id,
                        label: a.name
                    }))}
                    value={selectedHabitat}
                    disabled={isSearching}
                    onChange={changeCriterion(setSelectedHabitat)}
                    allowDeselect
                />
                <Select
                    label="Couleur"
                    placeholder="Sélectionner une valeur"
                    data={colors.map(a => ({
                        value: a.id,
                        label: a.name
                    }))}
                    value={selectedColor}
                    disabled={isSearching}
                    onChange={changeCriterion(setSelectedColor)}
                    allowDeselect
                />
            </Grid.Col>
            <Grid.Col span={12}>
                <Flex gap="xl"
                    justify="flex-start"
                    align="center">
                    <Button onClick={handleSearch} disabled={!hasCriteria} loading={isSearching}>
                        C'est parti !
                    </Button>
                    {!hasCriteria && <Text>Choisissez au moins un critère.</Text>}
                    <Title order={4} className={numberOfPokemon === null ? "hidden" : "block"}>
                        {"Nombre total: " + numberOfPokemon}
                    </Title>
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
                    {pokemonList.length > 0 && <Spoiler
                        maxHeight={0}
                        showLabel="Dévoiler la liste"
                        hideLabel="Cacher la liste"
                        expanded={expanded}
                        onExpandedChange={setExpanded}>
                        <div>
                            <Table.ScrollContainer minWidth={500}>
                                <Table>
                                    <Table.Tbody>
                                        {pokemonList.map((pokemon, i) => (
                                            <Table.Tr key={i}>
                                                {pokemon.map((cell, j) => (
                                                    <Table.Td key={j}>{cell}</Table.Td>
                                                ))}
                                            </Table.Tr>
                                        ))}
                                    </Table.Tbody>
                                </Table>
                            </Table.ScrollContainer>
                        </div>
                    </Spoiler>}
                </Flex>
            </Grid.Col>
        </Grid >

    );
}