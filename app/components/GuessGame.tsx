"use client";

import { useState } from "react";
import { Alert, Badge, Button, Flex, Group, Select, Stack, Text, Title } from "@mantine/core";
import { LANG_ID } from "../Constants";
import { type Clue, revealClues } from "../util/criteria";
import { buildCriteriaData, type Option, type OptionProps } from "../util/criteriaData";
import { isRightGuess } from "../util/guess";
import type { Answer } from "../util/quiz";
import { drawCluesFromPokemon, RandomPokemonQueue } from "../util/randomPokemon";
import { filterOptions } from "./CriteriaOptions";
import CriteriaSummary from "./CriteriaSummary";

export type GuessProps = OptionProps & {
    /** Every species the player can choose from. */
    species: Option[];
};

// Options shown at once in the species list, so that it stays smooth.
const SPECIES_LIMIT = 50;

/** A hidden Pokémon and its clues, in the order they are shown. */
type Game = { clues: Clue[], answer: Answer };

type Status = "playing" | "won" | "lost";

// Kept between games, so that most games need no request for the Pokémon.
const randomPokemon = new RandomPokemonQueue();

function formatClueCount(count: number): string {
    return `${count} critère${count > 1 ? "s" : ""}`;
}

/** The species name, followed by the form name when it differs, such as "Raichu (Raichu d'Alola)". */
function formatAnswer({ name, speciesName }: Answer): string {
    return name === speciesName ? name : `${speciesName} (${name})`;
}

/** Guessing game: a hidden Pokémon, one clue more after each wrong guess. Guesses are species. */
export default function GuessGame({ species, ...props }: GuessProps) {
    const [game, setGame] = useState<Game | null>(null);
    const [shown, setShown] = useState(1);
    // Species ids, in the order they were guessed.
    const [wrongGuesses, setWrongGuesses] = useState<string[]>([]);
    const [search, setSearch] = useState("");
    const [status, setStatus] = useState<Status>("playing");
    const [isLoading, setIsLoading] = useState(false);
    const [loadFailed, setLoadFailed] = useState(false);

    const data = buildCriteriaData(props)
    const isPlaying = game !== null && status === "playing"
    const hasMoreClues = game !== null && shown < game.clues.length
    const speciesNames = new Map(species.map(({ id, name }) => [id, name]))
    const speciesData = species
        .filter(({ id }) => !wrongGuesses.includes(id))
        .map(({ id, name }) => ({ value: id, label: name }))

    async function handleNewGame() {
        setLoadFailed(false)
        setIsLoading(true)
        try {
            const typeNames = Object.fromEntries(props.types.map(type => [type.id, type.name]))
            setGame(drawCluesFromPokemon(await randomPokemon.next(), Math.random, LANG_ID, typeNames))
            setShown(1)
            setWrongGuesses([])
            setSearch("")
            setStatus("playing")
        } catch (error) {
            console.error(error)
            setLoadFailed(true)
        } finally {
            setIsLoading(false)
        }
    }

    function handleGuess(speciesId: string | null) {
        if (!game || speciesId === null) {
            return
        }
        if (isRightGuess(game.answer, speciesId)) {
            setStatus("won")
        } else {
            setWrongGuesses([...wrongGuesses, speciesId])
            setShown(Math.min(shown + 1, game.clues.length))
        }
        setSearch("")
    }

    return (
        <Stack gap="xl">
            <Flex gap="md" align="flex-end" justify="space-between" wrap="wrap">
                <Button variant={isPlaying ? "light" : "filled"} onClick={handleNewGame} loading={isLoading}>
                    Nouvelle partie
                </Button>
                {isPlaying && (
                    <Button variant="light" color="red" onClick={() => setStatus("lost")}>
                        Abandonner
                    </Button>
                )}
            </Flex>

            {loadFailed && <Alert color="red">Le tirage a échoué. Réessayez plus tard.</Alert>}

            {game && (
                <>
                    <Stack gap="xs">
                        <Title order={4} role="status">{formatClueCount(shown)}</Title>
                        <CriteriaSummary criteria={revealClues(game.clues, shown)} data={data} />
                        {isPlaying && !hasMoreClues && <Text size="sm" c="dimmed">Plus aucun critère.</Text>}
                    </Stack>

                    {isPlaying && (
                        // Choosing a species guesses it at once.
                        <Select
                            label="Nom du Pokémon"
                            placeholder="Choisissez un Pokémon"
                            data={speciesData}
                            value={null}
                            onChange={handleGuess}
                            searchable
                            searchValue={search}
                            onSearchChange={setSearch}
                            filter={filterOptions}
                            limit={SPECIES_LIMIT}
                            nothingFoundMessage="Aucun résultat"
                            maw={320}
                            // Focused to type at once, but the list opens only on a click or when typing.
                            autoFocus
                            openOnFocus={false} />
                    )}

                    {status === "won" && (
                        <Title order={3} role="status">
                            {`Bravo ! C'est bien ${formatAnswer(game.answer)}, trouvé avec ${formatClueCount(shown)}.`}
                        </Title>
                    )}
                    {status === "lost" && (
                        <Title order={3} role="status" c="red">{`C'était ${formatAnswer(game.answer)}.`}</Title>
                    )}

                    {wrongGuesses.length > 0 && (
                        <Group gap="xs">
                            <Text size="sm" c="dimmed">Propositions :</Text>
                            {wrongGuesses.map(id => (
                                <Badge key={id} color="red" variant="light" tt="none">{speciesNames.get(id) ?? id}</Badge>
                            ))}
                        </Group>
                    )}
                </>
            )}
        </Stack>
    );
}
