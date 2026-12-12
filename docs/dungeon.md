# Choosing an expedition

Use New Run to choose Standard (five halls, 4 + 5 + 6 + 7 + 8 forks), Quick (I, III, V at three forks each) or Daily (Standard rules with a shared date seed). All start at 120 HP. Quick scales enemy HP to 75%, including the House thresholds. It drafts at entry and after the first two chiefs. Standard drafts after the first regular win and the first four chiefs.

In src/engine/modes.ts, `dailySeed(day)` uses the UTC date and ruleset version. Starting Daily records its one attempt with the first checkpoint. Abandonment consumes it. A saved Daily remains playable across midnight. This offline limit uses the phone clock and storage. Clearing data removes it.

Standard and Quick can take one contract. Clean Hands prohibits bets, High Roller automatically raises on eligible openings, Empty Pockets removes the starting drink, Purist suppresses relics and exchanges, and The Collector requires 500 chips at successful exit.

Every fork samples three distinct identities with hall-specific weights. Cashiers require at least the minimum discounted price. From II a combat fork has a 15% chance of one elite. Read its modifier and bonus before committing. A fifth story in each hall expands the original list. The Red Altar converts a chosen relic to two items. The Gauntlet queues a second fight and then offers a free exchange. Queued rewards are persisted before further navigation.

Swipe the end summary to see the score, counts, build and contract. The score is 1,000 per chief, 100 per regular foe, 25 per natural plus remaining chips and HP. Winning Standard or Quick offers Endless. It carries the build into repeated five-hall circuits, grants optional swaps at capacity and allows retirement after each chief. Every completed Endless circuit adds 15% of base HP and one flat damage up to +10. A new run has no inherited bonuses or record history.

Test with `npm test -- modes dungeon overhaul controller`.
