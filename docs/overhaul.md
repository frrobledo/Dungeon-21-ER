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

## The five halls

src/engine/routes.ts consumes weighted categories without repeating identities. `routes(s)` also advertises one potential elite from hall II onward. Armored absorbs eight, Wealthy gains ten HP and double chips, Vampiric heals three on injury and Enraged adds four below half. Each pays a queued item. src/engine/chains.ts resumes pending payouts and the two-table Gauntlet before advancing. Each hall gains a fifth story and one rule shown at entry.

The internal review in src/content/review.ts flags Widow, Surgeon and Leech for rework, plus Dice, Guard, Brass and Knight for review. Keep IDs stable. Future one-for-one candidates only include Magician (switch), Accountant (draw fee), Doppelgänger (copy combo), Undertaker (bust growth), Smuggler (speed reward), Silent Dealer (two open cards), Usurer (loan), Locksmith (21 breaks armor), Suspicious Dealer (item reaction) and Clockmaker (time pressure).

Run `npm test -- powers relics dungeon economy` for routes, events, public counters and chained loot.

## Transactions

src/engine/services.ts limits the pre-chief Pit Stop to one service on IV and V. src/engine/economy.ts holds a full-bag order until a slot is chosen. A refresh costs 40 and excludes Second Chance and Royal Reserve. src/engine/consumables.ts explains eligibility and applies a selected item. `terms(s,c,double)` in src/engine/wager.ts gives the displayed and settled stake and prize. Raise uses 10/25 or 20/50 in V. Double Down costs 25 and locks a one-card Attack for a gross 50 and twice base on a win. Test with `npm test -- commerce economy poker`.

## Suit builds

src/engine/relics.ts maps all 26 passives to four suits. `offer(s)` prefers a second matching relic after a three-suit opening draft. Two Hearts heal on naturals, Clubs reward full defense, Spades finish low-health foes and Diamonds protect wager winners. Active counts follow the current inventory, including exchanges. Inspect each preview with `npm test -- relics casino`. The masks in src/assets/relics/sprites.ts are original monochrome grids.

## Run setup and results

Select New Run, mode and one optional contract. src/engine/modes.ts contains the UTC daily seed, fork counts, Endless reset and score calculation. Daily confirms before overwriting the journal. Only one attempt date travels into the next run. Quick uses I, III and V with an opening draft. Standard and Quick winners can select Endless in the summary, then retire after a chief. Swipe through the run-only records in src/ui/summary.ts. `npm test -- modes controller` checks setup and transitions.

## Release checks

Read [balance and outlier results](balance.md), [controls and gallery](display.md), [mode rules](dungeon.md), [economy](economy.md), [powers](powers.md), [save migration](storage.md) and [manual validation](release.md). The release keeps stable monster IDs and the local package identifier. Rebuild with `npm run bundle`. No distribution step is included.
