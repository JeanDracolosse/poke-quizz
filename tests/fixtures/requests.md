# Real PokeAPI requests

| # | Date | Purpose | HTTP status | File |
| --- | --- | --- | --- | --- |
| 1 | 2026-11-25T21:38:22.895Z | withGeneration(9) where, limit 50, order id asc | 200 | gen9.query.graphql, gen9.response.json |
| 2 | 2026-11-25T21:38:37.076Z | hand-picked species, no generation and no battle-only filter | 200 | forms.query.graphql, forms.response.json |
| 3 | 2026-11-25T21:39:16.463Z | forms with no generation row, exceptions, mega/gmax not battle-only (6 aliases, 50 rows in total) | 200 | reserve.query.graphql, reserve.response.json |
| 4 | 2026-11-25T21:54:19.961Z | alternate forms (id over 10000) with stats and types | 200 | alternates.query.graphql, alternates.response.json |
| 5 | 2026-11-25T21:54:43.017Z | base Pokemon of the alternate forms, with stats, types and form types | 200 | bases.query.graphql, bases.response.json |
| 6 | 2026-11-25T22:09:04.546Z | alternate forms without moves or abilities | 200 | learnsets.query.graphql, learnsets.response.json |
| 7 | 2026-11-26T17:38:57.234Z | evolution rows of evolved species, stat filter variable, empty _and | 200 | evolutions.query.graphql, evolutions.response.json |
| 8 | 2026-11-26T18:10:57.025Z | batched: stat_id filter, aggregate count and sum predicates | 200 | statfilters.query.json, statfilters.response.json |
| 9 | 2026-11-30T20:25:30.892Z | random draw batch of 10 ids (RandomPokemon query) | 200 | random.query.json, random.response.json |
| 10 | 2026-11-30T21:03:38.806Z | stats, height and weight of every counted Pokémon, for the range limits | 200 | stats.query.json, stats.response.json |
