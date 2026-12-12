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
import { act, count } from "../src/engine/game";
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
  let balances = 0,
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
    let steps = 0;
    while (s.screen !== "end") {
      if (++steps > 3000) throw Error("Stalled run " + s.seed);
      const i = decide(s, policy),
        phase = s.screen,
        c = s.combat,
        old = s.rounds;
      const options =
        count(s) +
        Number(phase !== "bag" && phase !== "replace" && phase !== "exchange");
      const distance = Math.abs(i - s.cursor);
      const moves = Math.min(distance, options - distance);
      swipes += moves;
      if (
        phase === "fight" ||
        phase === "bag" ||
        phase === "round" ||
        phase === "reveal"
      )
        combatSeconds += 4 + moves;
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
      const before = s.hp;
      act(s, { type: "select", index: i });
      if (s.rounds !== old) tracker.hand(s, Math.max(0, before - s.hp));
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
      winTime += steps * 4 + swipes - prior;
    } else deaths[s.floor - 1]++;
    balances += s.gold;
    decisions += steps;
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
    winMinutes: wins ? avg(winTime, wins * 60) : null,
    runs,

    winPct: avg(wins * 100),
    clears,
    deaths,
    minutes: avg((decisions * 4 + swipes) / 60),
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
      "Aggressive",
      "Conservative",
      "Adaptive",
      "Avoidance",
    ] as const) {
      console.log(JSON.stringify(simulate(p)));
    }
  },
  300000,
);
