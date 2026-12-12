# Route generation and bosses

`start(seed)` creates an independent expedition in `src/engine/dungeon.ts`. Each call to `routes(state)` rolls three independent encounters using the cumulative thresholds in `src/content/floors.ts`. Combat chances are 60%, 68% and 76%. Each finished node calls `advance(state)` once. The fourth, fifth and sixth choices on successive floors lead to bosses. Defeating one restores health and awards 30 gold per floor number. Death takes precedence over rewards.

Run `npm test -- dungeon` to check progression and reproducibility.
