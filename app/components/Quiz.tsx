"use client";

import { memo, useMemo, useState } from "react";
import { Box, Button, Flex, Stack, Text, TextInput, Title } from "@mantine/core";
import {
    type Answer, countHintLetters, findLetterKeys, findMatches, formatLetterHint, type LetterLevel,
} from "../util/quiz";

/** Hints shown in the cells of the answers not found yet. The number also shows next to the found names. */
type Hints = { numbers: boolean, letters: LetterLevel };

type TableProps = { answers: Answer[], found: Set<number>, revealed: boolean, hints?: Hints };

const NO_HINTS: Hints = { numbers: false, letters: 0 };

const LETTER_BUTTON_LABELS = ["Indice : longueur", "Indice : 1re lettre", "Indice : 1re lettre"];


/** Name the letter hint shows: the first one of a merged cell, so that its last letter stays hidden. */
function findHintName({ name, formNames }: Answer): string {
    return formNames?.[0] ?? name;
}

function formatNumber({ speciesId }: Answer): string {
    return `#${String(speciesId).padStart(3, "0")}`;
}

const CELL_STYLE ={ border: "1px solid var(--mantine-color-gray-6)", display: "flex", alignItems: "center" };

/**
 * Shows the found answers, and the missed ones in red once revealed: 2 columns on phones, more on wider screens.
 * Memoized because it can have over 1000 cells.
 */
export const AnswerTable = memo(function AnswerTable({ answers, found, revealed, hints = NO_HINTS }: TableProps) {
    // The letters of each name, prepared once per list rather than on each found answer.
    const letterKeys = useMemo(() => answers.map(answer => findLetterKeys(findHintName(answer))), [answers])
    const hintLetters = revealed ? [] : countHintLetters(letterKeys, found, hints.letters)

    function renderHint(answer: Answer, index: number) {
        const parts = [
            hints.numbers && formatNumber(answer),
            hints.letters > 0 && formatLetterHint(findHintName(answer), hintLetters[index]),
        ].filter(Boolean)
        return parts.length > 0 && (
            // Keeps the spaces of the letter hint.
            <Text span size="sm" c="dimmed" style={{ whiteSpace: "pre-wrap" }}>{parts.join("   ")}</Text>
        )
    }

    /** The name, followed by the number when the number hint is on. */
    function renderName(answer: Answer) {
        return hints.numbers ? (
            <Flex gap="xs" align="baseline">
                {answer.name}
                <Text span size="sm" c="dimmed">{formatNumber(answer)}</Text>
            </Flex>
        ) : answer.name
    }

    return (
        // Columns, not a grid: the alphabetical order reads from top to bottom, then left to right.
        <Box className="columns-2 sm:columns-3 gap-0">
            {answers.map((answer, index) => (
                <Box
                    key={index}
                    data-answer
                    className="break-inside-avoid"
                    mih={40}
                    px="xs"
                    c={found.has(index) ? undefined : "red"}
                    style={CELL_STYLE}>
                    {found.has(index) || revealed ? renderName(answer) : renderHint(answer, index)}
                </Box>
            ))}
        </Box>
    );
});

export default function Quiz({ answers }: { answers: Answer[] }) {
    const [typed, setTyped] = useState("");
    const [found, setFound] = useState<Set<number>>(new Set());
    const [gaveUp, setGaveUp] = useState(false);
    const [hints, setHints] = useState<Hints>(NO_HINTS);

    const hasWon = found.size === answers.length
    const isOver = hasWon || gaveUp

    function handleType(text: string) {
        const newMatches = findMatches(answers, text).filter(index => !found.has(index))
        if (newMatches.length === 0) {
            setTyped(text)
            return
        }
        setFound(new Set([...found, ...newMatches]))
        setTyped("")
    }

    if (answers.length === 0) {
        return <Text role="status">Aucun Pokémon ne correspond à ces critères.</Text>;
    }

    return (
        <Stack gap="md">
            <form onSubmit={event => {
                event.preventDefault()
                setTyped("")
            }}>
                <Flex gap="md" align="flex-end" wrap="wrap">
                    <TextInput
                        label="Nom du Pokémon"
                        placeholder="Tapez un nom"
                        value={typed}
                        onChange={event => handleType(event.currentTarget.value)}
                        disabled={isOver}
                        autoComplete="off"
                        spellCheck={false}
                        autoFocus />
                    <Title order={4} role="status">{`${found.size} / ${answers.length}${hasWon ? " Bravo !" : ""}`}</Title>
                    <Button
                        variant={hints.numbers ? "filled" : "light"}
                        aria-pressed={hints.numbers}
                        onClick={() => setHints({ ...hints, numbers: !hints.numbers })}
                        disabled={isOver}>
                        Indice : numéros
                    </Button>
                    <Button
                        variant={hints.letters > 0 ? "filled" : "light"}
                        onClick={() => setHints({ ...hints, letters: hints.letters === 0 ? 1 : 2 })}
                        disabled={isOver || hints.letters === 2}>
                        {LETTER_BUTTON_LABELS[hints.letters]}
                    </Button>
                    <Button variant="light" color="red" onClick={() => setGaveUp(true)} disabled={isOver}>
                        Abandonner
                    </Button>
                </Flex>
            </form>
            <AnswerTable answers={answers} found={found} revealed={gaveUp} hints={hints} />
        </Stack>
    );
}
