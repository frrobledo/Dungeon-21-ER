# Casino combat

In src/engine/dungeon.ts, `encounter(s, id)` starts a seeded duel. Each deal exposes intent, one enemy card, the player's cards and a power warning. Hit draws another card. Attack and Defend lock the action. Reveal draws the remaining enemy cards one at a time until Resolve applies the outcome once.

In src/engine/combat.ts, `duel(a, b, attack, enemyAttack)` computes simultaneous base damage. Two attacks deal 1.5 and 0.5 times their totals for winner and loser or full damage on ties. A superior attack against defense deals a quarter. A bust allows a full counter even against defense. Double busts deal nothing. Forged Card reduces only valid enemy totals. Bonuses apply to hits before enemy modifiers and player protection. Insurance absorbs up to 10 on the next hit and Second Chance revives at 25 HP.

See [poker](poker.md), [enemy powers](powers.md), [relics](economy.md) and [display](display.md). Run `npm test -- combat reveal powers poker relics`.
