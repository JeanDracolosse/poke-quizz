import { getAbilities, getColors, getEggGroups, getHabitats, getMoves, getShapes, getSpecies, getTypes } from "@/lib/PokemonDataList";
import GameTabs from "./components/GameTabs";
import { LANG_ID } from "./Constants";
import { Box, Container, Title } from "@mantine/core";

const abilities = getAbilities(LANG_ID)
const types = getTypes(LANG_ID)
const moves = getMoves(LANG_ID)
const shapes = getShapes(LANG_ID)
const eggGroups = getEggGroups(LANG_ID)
const habitats = getHabitats(LANG_ID)
const colors = getColors(LANG_ID)
const species = getSpecies(LANG_ID)

export default async function Home() {
  return (
    <Container strategy="grid" >
      <Box className="p-8" bg="var(--mantine-color-indigo-light)" >
        <Title className="pb-8" order={1}>Poké Quizz</Title>
        <GameTabs abilities={abilities} types={types} moves={moves} shapes={shapes} eggGroups={eggGroups} habitats={habitats} colors={colors} species={species} />
      </Box>
    </Container>
  )
}
