"use client";

import { useState } from "react";
import { Alert, Badge, Button, Flex, Group, Stack, Text, TextInput, Title } from "@mantine/core";
import { LANG_ID } from "../Constants";
import { type Clue, revealClues } from "../util/criteria";
import { buildCriteriaData, type OptionProps } from "../util/criteriaData";
import { isRightGuess } from "../util/guess";
import type { Answer } from "../util/quiz";
import { drawCluesFromPokemon, RandomPokemonQueue } from "../util/randomPokemon";
import CriteriaSummary from "./CriteriaSummary";

/** A hidden Pokémon and its clues, in the order they are shown. */
type Game = { clues: Clue[], answer: Answer };

type Status = "playing" | "won" | "lost";

// Kept between games, so that most games need no request for the Pokémon.
const randomPokemon = new RandomPokemonQueue();

function formatClueCount(count: number): string {
    return `${count} critère${count > 1 ? "s" : ""}`;
}

/** Guessing game: a hidden Pokémon, one clue more after each wrong guess. */
export default function GuessGame(props: OptionProps) {
    const [game, setGame] = useState<Game | null>(null);
    const [shown, setShown] = useState(1);
    const [wrongGuesses, setWrongGuesses] = useState<string[]>([]);
    const [typed, setTyped] = useState("");
    const [status, setStatus] = useState<Status>("playing");
    const [isLoading, setIsLoading] = useState(false);
    const [loadFailed, setLoadFailed] = useState(false);

    const data = buildCriteriaData(props)
    const isPlaying = game !== null && status === "playing"
    const hasMoreClues = game !== null && shown < game.clues.length

    async function handleNewGame() {
        setLoadFailed(false)
        setIsLoading(true)
        try {
            const typeNames = Object.fromEntries(props.types.map(type => [type.id, type.name]))
            setGame(drawCluesFromPokemon(await randomPokemon.next(), Math.random, LANG_ID, typeNames))
            setShown(1)
            setWrongGuesses([])
            setTyped("")
            setStatus("playing")
        } catch (error) {
            console.error(error)
            setLoadFailed(true)
        } finally {
            setIsLoading(false)
        }
    }

    function handleGuess() {
        if (!game || typed.trim() === "") {
            return
        }
        if (isRightGuess(game.answer, typed)) {
            setStatus("won")
        } else {
            setWrongGuesses([...wrongGuesses, typed.trim()])
            setShown(Math.min(shown + 1, game.clues.length))
        }
        setTyped("")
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
                        <form onSubmit={event => {
                            event.preventDefault()
                            handleGuess()
                        }}>
                            <Flex gap="md" align="flex-end" wrap="wrap">
                                <TextInput
                                    label="Nom du Pokémon"
                                    placeholder="Tapez un nom"
                                    value={typed}
                                    onChange={event => setTyped(event.currentTarget.value)}
                                    autoComplete="off"
                                    spellCheck={false}
                                    autoFocus />
                                <Button type="submit" disabled={typed.trim() === ""}>Proposer</Button>
                            </Flex>
                        </form>
                    )}

                    {status === "won" && (
                        <Title order={3} role="status">
                            {`Bravo ! C'est bien ${game.answer.name}, trouvé avec ${formatClueCount(shown)}.`}
                        </Title>
                    )}
                    {status === "lost" && (
                        <Title order={3} role="status" c="red">{`C'était ${game.answer.name}.`}</Title>
                    )}

                    {wrongGuesses.length > 0 && (
                        <Group gap="xs">
                            <Text size="sm" c="dimmed">Propositions :</Text>
                            {wrongGuesses.map((guess, index) => (
                                <Badge key={index} color="red" variant="light" tt="none">{guess}</Badge>
                            ))}
                        </Group>
                    )}
                </>
            )}
        </Stack>
    );
}
