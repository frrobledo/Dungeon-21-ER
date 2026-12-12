# Combat and items

Call `deal(stream, id, hp)` to draw a fresh hand and one visible enemy card. The stream and remaining cards live in the run. In `src/engine/combat.ts`, `resolve(player, combat, attack)` finishes the hand and returns a two-line receipt. Compare both totals before applying damage. A player bust reveals the last rank immediately. Even a defending enemy then draws to its normal threshold and counters for the full valid total after smoke. A double bust deals no damage. A valid attack hits a busted foe for full value. Dual attacks use 1.5 and 0.5 or 1 each on ties. A superior attack against defense deals one quarter. Other blocks cost nothing.

Profiles in `src/content/monsters.ts` feed `enemy-ai.ts` without player information. Items in `src/content/items.ts` can be used once per round, with passive revival handled by `inventory.ts`. Run `npm test -- combat` for arithmetic and turn rules.
