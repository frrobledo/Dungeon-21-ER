# Casino combat

`encounter(s,id)` in src/engine/dungeon.ts prepares the hand, public intent, stand threshold and chief phase. Confirm Fight to see the same deal. Hit draws, Attack and Defend commit. The controller saves the locked action and automatically reveals cards. Double tap pauses. A single confirmation advances the settled result.

In src/engine/combat.ts, `duel(a,b,attack,enemyAttack)` rounds attack clashes to 1.25 times the winner and 0.5 times the loser, or full totals on ties. Against an opposing action the higher hand alone deals a quarter of its total, including defensive ripostes. Two defenses do nothing. A player bust takes a full valid counter even from defense. A double bust deals nothing. The Dealer wins ties during the first House phase.

Double Down multiplies winning base damage before combo and relic additions. Forged Card subtracts five from a valid final opponent total. Powers and block precede Safety Net and Insurance. Last Stand preserves one HP before Second Chance only for a strictly winning lethal Attack that also kills the rival. Other lethal outcomes still consume a feather if available. Ordinary victories restore 12 HP before relic additions. Chiefs refill health.

The receipt records actual losses and pre-reward HP. Overkill is capped at remaining HP. See [poker](poker.md), [powers](powers.md), [economy](economy.md) and [display](display.md). Run `npm test -- combat reveal powers poker overhaul`.

![Example clash with the relative multipliers](images/receipt.png)
