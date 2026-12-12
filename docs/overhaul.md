# The House Reborn implementation ledger

Run `npm run balance` for the seeded study. The baseline uses 4,000 starts per strategy and the same multiplicative seed sequence as the release study. In scripts/metrics.ts, `tracker.paths(s)` records duplicate forks and cashiers offered at zero chips. `tracker.hand(s, loss)` records each rival, net health lost, double knockouts and 30+ HP swings. These are policy estimates, not human playtest results.
- Aggressive won 0%, with 718 mutual deaths and 129.1 mean selections.
- Conservative won 0.35%, with 1162 mutual deaths and 208.99 mean selections.
- Adaptive won 30.77%, with 695 mutual deaths and 357.25 mean selections.
- Avoidance won 14.15%, with 786 mutual deaths and 271.77 mean selections.

## Saves and commands

The v3 journal still reads both historical checksums. Migration initializes partial run statistics and marks active encounters for compatibility. No random values are consumed by migration. In src/engine/actions.ts, `actions(s)` lists commands, `positions(s)` includes explicit pause entries. Double tap pauses or backs out of submenus. Test with `npm test -- storage controller recovery`.

## Reading a hand

The compact combat panel in src/ui/screens.ts uses a 180×72 portrait with seven text rows including stats. A soft ace can lose ten points on drawing. `focusHand(s)` prefers Attack at hard 17 or soft 18 and on a public bust preview. Brackets select actions and minus signs mark unavailable ones. Check all rivals with `npm test -- casino`.

## Automatic reveal and receipts

After Attack, Defend or a bust, src/main.ts schedules one `controller.tick()` 350 ms after the previous display update. Each step is saved before rendering. Pause and suspension cancel the timer. src/engine/receipt.ts formats applied bonuses, HP changes and exceptional tags. Test with `npm test -- reveal recovery controller`.

## Clashes

In src/engine/combat.ts, `duel(a,b,attack,enemyAttack)` rounds winning attacks at 1.25, losers at 0.5 and opposing higher defenses at 0.25. Last Stand applies after mitigation and before Second Chance on strictly winning lethal attacks only. Old encounters keep their original multipliers. Test with `npm test -- combat dungeon powers`.
