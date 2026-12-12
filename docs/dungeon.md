# The five halls
A seeded expedition starts with 120 HP. In src/content/floors.ts each hall supplies enemy IDs, a chief, story IDs, route cutoffs and health ranges. In src/engine/dungeon.ts, `encounter(s, floors[s.floor-1].chief)` follows the last choice. Only the final chief ends the expedition. The five halls require 4 + 5 + 6 + 7 + 8 choices. Each chief pays 30 chips per hall number and restores health. Death takes precedence.
Run `npm test -- dungeon recovery` to verify route frequencies, progression and boss pause recovery.
