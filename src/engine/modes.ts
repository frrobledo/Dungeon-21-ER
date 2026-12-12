import { floors } from "../content/floors";
import { routes } from "./routes";
import { show, type GameState } from "./state";
import { has } from "./relics";
/** Derive a stable offline seed for this ruleset and UTC day. */
export function dailySeed(day: string) {
  let h = 2166136261;
  for (const x of "D21-v3-" + day) h = Math.imul(h ^ x.charCodeAt(0), 16777619);
  return h >>> 0;
}
/** Return whether the shortened route is still active. */
export function quick(s: GameState) {
  return s.mode === "Quick" && !s.cycle;
}
/** Get this hall's fork limit, including Quick's skipped halls. */
export function steps(s: GameState) {
  return quick(s) ? 3 : floors[s.floor - 1].steps;
}
/** Reset hall-local resources and pay recurring debt on entry. */
export function enterHall(s: GameState, floor: number) {
  s.floor = floor;
  s.step = 1;
  s.visited = [];
  s.stock = [];
  s.message = [];
  delete s.combat;
  delete s.found;
  if (has(s, "debt")) {
    s.gold += 40;
    s.earned += 40;
    s.hp = Math.max(1, s.hp - 5);
  }
  s.paths = routes(s);
  show(s, "intro");
}
/** Carry a winning build into the next endless circuit. */
export function endless(s: GameState) {
  if (s.mode === "Daily" || s.retired || (!s.won && !s.cycle)) return;
  s.cycle++;
  s.won = false;
  s.hp = 120;
  s.normalWin = true;
  s.offers = [];
  enterHall(s, 1);
}
/** Score one run without consulting any previous results. */
export function points(s: GameState) {
  return (
    s.stats.chiefs * 1000 +
    (s.kills - s.stats.chiefs) * 100 +
    s.stats.naturals * 25 +
    s.gold +
    s.hp
  );
}
