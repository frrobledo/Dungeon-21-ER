# Table rules
src/engine/powers.ts reads the stable power key in src/content/monsters.ts. At the deal, `prepare(s, c, previous)` sets public intent, phase, die, parity and carried armor. Rendering calls `warning(s, c)` without advancing the random stream. src/engine/combat.ts calls modify for damage and drain for post-shield losses. A defeated foe cannot heal. The House changes phase on the next deal, beginning its middle phase at normal damage. A Dealer tie uses the losing side's multiplier without changing either total.
Run `npm test -- powers` for cycles and individual modifiers.

## Tactical counters

The player's hand controls Turtle, Blades, Shark and Queen. A third card bypasses the Turtle reduction and Blades bonus but empowers Shark. A valid Heart prevents Queen drain and the Widow bonus. Match the die rank to cancel Loaded Dice. A Club attack breaks five armor on Club Guard. Golden Leech gains three armor when item use finds it full, up to six. Against the Surgeon, use a drink with at least three valid cards to recover normally. Brass Knuckles adds two armor while guarding and a successful combo attack removes it. A combo protects against Black Knight's doubled 21. Jack has 50 HP and shows charged Smash. Ace Mark is cancelled by a valid combo and otherwise leads to Execute +12. The Collector adds two damage per 50 chips, capped at eight.

The House changes phase at two thirds and one third of its maximum. The corresponding Standard thresholds are 80 and 40. The guide reads actual thresholds for Quick and Endless. Test with `npm test -- powers overhaul`.
