"use client";

import { Tabs } from "@mantine/core";
import type { OptionProps } from "../util/criteriaData";
import CriteriaSelects from "./CriteriaSelects";
import GuessGame from "./GuessGame";

/** The two game modes. Each keeps its state when the other tab is open. */
export default function GameTabs(props: OptionProps) {
    return (
        <Tabs defaultValue="quiz">
            <Tabs.List className="mb-8">
                <Tabs.Tab value="quiz">Quiz</Tabs.Tab>
                <Tabs.Tab value="guess">Devine le Pokémon</Tabs.Tab>
            </Tabs.List>
            <Tabs.Panel value="quiz">
                <CriteriaSelects {...props} />
            </Tabs.Panel>
            <Tabs.Panel value="guess">
                <GuessGame {...props} />
            </Tabs.Panel>
        </Tabs>
    );
}
