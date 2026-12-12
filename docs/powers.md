# Table rules
src/engine/powers.ts reads the stable power key in src/content/monsters.ts. At the deal, `prepare(s, c, previous)` sets public intent, phase, die, parity and carried armor. Rendering calls `warning(s, c)` without advancing the random stream. src/engine/combat.ts calls modify for damage and drain for post-shield losses. A defeated foe cannot heal. The House changes phase on the next deal, beginning its middle phase at normal damage. A Dealer tie uses the losing side's multiplier without changing either total.
Run `npm test -- powers` for cycles and individual modifiers.
