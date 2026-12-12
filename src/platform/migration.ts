import type { GameState } from "../engine/state";
import { floors } from "../content/floors";
/** Upgrade pre-casino fields in memory after checksum validation, without drawing cards. */
export function migrate(s: GameState) {
  if (s.relics) return s;
  s.relics = [];
  s.offers = [];
  s.visited = [];
  s.normalWin = false;
  const stories = floors[s.floor - 1].stories;
  for (const path of s.paths)
    if (path.kind === "Event") path.id = stories[path.id % stories.length];
  if (s.screen === "event") {
    s.event = stories[s.event % stories.length];
    s.visited = [s.event];
    s.cursor = 0;
  }
  if (s.combat) {
    Object.assign(s.combat, {
      legacy: true,
      turn: 1,
      value: 0,
      stolen: 0,
      armor: 0,
    });
    if (s.screen === "fight" && s.cursor === 4) s.cursor = 5;
  }
  return s;
}
