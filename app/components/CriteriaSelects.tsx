"use client";

import { useState } from "react";
import fetchAnswers from "../util/fetchAnswers";
import { type Criteria, NO_CRITERIA } from "../util/criteria";
import { buildCriteriaData, type OptionProps } from "../util/criteriaData";
import { toQueryBuilder } from "../util/criteriaQuery";
import { drawFromPokemon, RandomPokemonQueue } from "../util/randomPokemon";
import CriteriaForm from "./CriteriaForm";
import CriteriaSummary from "./CriteriaSummary";
import Quiz from "./Quiz";
import type { Answer } from "../util/quiz";
import { Alert, Button, Flex, Grid, Group, NumberInput, Paper } from '@mantine/core';

const MAX_RANDOM_CRITERIA = Object.keys(NO_CRITERIA).length;
// Kept between draws, so that most draws need no request for the Pokémon.
const randomPokemon = new RandomPokemonQueue();

export default function CriteriaSelects(props: OptionProps) {
    const { types } = props
    const [criteria, setCriteria] = useState<Criteria>(NO_CRITERIA);
    const [randomCount, setRandomCount] = useState<number | string>(2);
    // The criteria inputs show only in custom mode.
    const [isCustom, setIsCustom] = useState(false);
    const [results, setResults] = useState<Answer[] | null>(null);
    const [searchFailed, setSearchFailed] = useState(false);
    const [isSearching, setIsSearching] = useState(false);

    const hasCriteria = Object.values(criteria).some(values => values.length > 0)

    const data = buildCriteriaData(props)

    function changeCriteria(newCriteria: Criteria) {
        setCriteria(newCriteria)
        setResults(null)
        setSearchFailed(false)
    }

    /** Draws criteria from a random Pokémon, then searches, so that the Pokémon is always found. */
    async function handleRandomSearch() {
        setResults(null)
        setSearchFailed(false)
        setIsSearching(true)
        try {
            const drawn = drawFromPokemon(Number(randomCount), await randomPokemon.next())
            setCriteria(drawn)
            await search(drawn)
        } catch (error) {
            console.error(error)
            setSearchFailed(true)
        } finally {
            setIsSearching(false)
        }
    }

    async function handleSearch() {
        setResults(null)
        setSearchFailed(false)
        setIsSearching(true)
        try {
            await search(criteria)
        } catch (error) {
            console.error(error)
            setSearchFailed(true)
        } finally {
            setIsSearching(false)
        }
    }

    /** Fetches the Pokémon matching the criteria and starts their quiz. */
    async function search(criteria: Criteria) {
        setResults(await fetchAnswers(toQueryBuilder(criteria), types))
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
                            onClick={handleRandomSearch}
                            // In custom mode, the search button shows the loading instead.
                            loading={isSearching && !isCustom}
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
                        {isCustom && (
                            <Button onClick={handleSearch} disabled={!hasCriteria} loading={isSearching}>
                                C&apos;est parti !
                            </Button>
                        )}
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
                    <CriteriaSummary
                        criteria={criteria}
                        data={data}
                        onRemove={criterion => changeCriteria({ ...criteria, [criterion]: [] })}
                        disabled={isSearching} />
                </Grid.Col>
            )}

            <Grid.Col span={12}>
                {results && <Quiz answers={results} />}
            </Grid.Col>
        </Grid>
    );
}
