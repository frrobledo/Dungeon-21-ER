/**
 * Simulate expeditions with the production engine.
 * npm run balance
 * RUNS=200 npm run balance
 * Results are per strategy. Minutes are estimates based on decisions, not a clock.
 */
import { metrics } from "./metrics";
import { decide, type Policy } from "./policies";
import { floors } from "../src/content/floors";
import { test, expect } from "vitest";
import { start } from "../src/engine/dungeon";
import { positions } from "../src/engine/actions";
import { act } from "../src/engine/game";
import { catalog } from "../src/content/items";
declare const process: {
  env: Record<string, string | undefined>;
  stderr: { write(text: string): void };
};
const runs = Number(process.env.RUNS ?? 10000);
/** Count decisions, per-floor deaths, purchases and realized item uses across seeded runs. */
function simulate(policy: Policy) {
  const tracker = metrics();
  const deaths = floors.map(() => 0),
    clears = floors.map(() => 0),
    uses = Object.fromEntries(catalog.map((k) => [k, 0]));
  let reveals = 0,
    winActions = 0,
    balances = 0,
    bets = 0,
    swipes = 0,
    combatSeconds = 0,
    decisions = 0,
    forced = 0,
    paths = 0,
    attacks = 0,
    defenses = 0,
    rounds = 0,
    fights = 0,
    earned = 0,
    spent = 0,
    winTime = 0,
    wins = 0,
    dual = 0;
  for (let run = 1; run <= runs; run++) {
    const s = start(Math.imul(run, 0x9e3779b1) >>> 0);
    const prior = swipes;
    let steps = 0,
      ticks = 0;
    while (s.screen !== "end") {
      if (++steps > 3000) throw Error("Stalled run " + s.seed);
      const i = decide(s, policy),
        phase = s.screen,
        c = s.combat,
        old = s.rounds;
      const options = positions(s);
      if (phase === "reveal") ticks++;
      const distance = Math.abs(i - s.cursor);
      const moves = Math.min(distance, options - distance);
      swipes += moves;
      if (
        phase === "fight" ||
        phase === "bag" ||
        phase === "round" ||
        phase === "reveal"
      )
        combatSeconds += (phase === "reveal" ? 0.35 : 4) + moves;
      if (phase === "paths") {
        tracker.paths(s);
        paths++;
        if (s.paths.every((p) => p.kind === "Combat")) forced++;
      }
      if (phase === "bag" && s.bag[i]) uses[s.bag[i]]++;
      if (phase === "fight" && i === 4) bets++;
      if (phase === "fight" && i === 1) attacks++;
      if (phase === "fight" && i === 2) {
        defenses++;
        if (!c!.attack) dual++;
      }
      const feather = s.bag.includes("feather");

      act(s, { type: "select", index: i });
      if (s.rounds !== old) tracker.hand(s, c!.receipt!.taken);
      if (feather && !s.bag.includes("feather")) uses.feather++;
      if (s.rounds !== old && (String(s.screen) === "result" || !s.hp || s.won))
        fights++;
      if (
        s.hp < 0 ||
        s.hp > 120 ||
        s.gold < 0 ||
        s.bag.length > 4 ||
        s.relics.length > 5 ||
        new Set(s.relics).size !== s.relics.length
      )
        throw Error("Invalid run " + s.seed);
    }
    for (let j = 0; j < s.floor - Number(!s.won); j++) clears[j]++;
    if (s.won) {
      wins++;
      winTime += (steps - ticks) * 4 + ticks * 0.35 + swipes - prior;
      winActions += steps - ticks;
    } else deaths[s.floor - 1]++;
    balances += s.gold;
    decisions += steps - ticks;
    reveals += ticks;
    rounds += s.rounds;
    earned += s.earned;
    spent += s.spent;
    if (run % Math.max(1, Math.floor(runs / 20)) === 0) {
      const n = Math.floor((20 * run) / runs);
      process.stderr.write(
        "\r" +
          policy +
          " [" +
          "=".repeat(n) +
          " ".repeat(20 - n) +
          "] " +
          run +
          "/" +
          runs +
          (run === runs ? "\n" : ""),
      );
    }
  }
  const avg = (n: number, d = runs) => +(n / d).toFixed(2);
  return {
    ...tracker.report(),
    policy,
    winningSelections: wins ? avg(winActions, wins) : null,
    winMinutes: wins ? avg(winTime, wins * 60) : null,
    runs,

    winPct: avg(wins * 100),
    clears,
    deaths,
    minutes: avg((decisions * 4 + swipes + reveals * 0.35) / 60),
    fightSeconds: avg(combatSeconds, fights),
    roundsPerFight: avg(rounds, fights),
    actions: avg(decisions),
    attacks: avg(attacks),
    defenses: avg(defenses),
    dual: avg(dual),
    earned: avg(earned),
    spent: avg(spent),
    bets: avg(bets),
    left: avg(balances),
    forcedPct: avg(forced * 100, paths),
    uses,
  };
}
test.skipIf(!process.env.BALANCE)(
  "balance report",
  () => {
    expect(Number.isInteger(runs) && runs > 0).toBe(true);
    for (const p of [
      "Careful",
      "Aggressive",
      "Conservative",
      "Adaptive",
      "Avoidance",
    ] as const) {
      if (!process.env.POLICY || process.env.POLICY === p) {
        const result = simulate(p);
        console.log(JSON.stringify(result));
        expect([
          result.duplicates,
          result.emptyShop,
          result.winningMutual,
        ]).toEqual([0, 0, 0]);
        if (p === "Adaptive" && runs >= 10000) {
          expect(result.winPct).toBeGreaterThanOrEqual(28);
          expect(result.winPct).toBeLessThanOrEqual(36);
          expect(result.spikePct).toBeLessThan(2.5);
          const ace = result.foes[19];
          expect(ace.deaths / ace.fights).toBeGreaterThanOrEqual(0.15);
          expect(ace.deaths / ace.fights).toBeLessThanOrEqual(0.22);
        }
      }
    }
  },
  300000,
);
