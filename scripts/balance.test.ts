/**
 * Simulate expeditions with the production engine.
 * npm run balance
 * RUNS=200 npm run balance
 * Results are per strategy. Minutes are estimates based on decisions, not a clock.
 */
import { floors } from "../src/content/floors";
import { test, expect } from "vitest";
import { start } from "../src/engine/dungeon";
import { act, count } from "../src/engine/game";
import { score } from "../src/engine/blackjack";
import { usable } from "../src/engine/combat";
import { affordable, allowed } from "../src/engine/economy";
import { events } from "../src/content/events";
import { catalog, type Item } from "../src/content/items";
import type { GameState } from "../src/engine/state";
declare const process: {
  env: Record<string, string | undefined>;
  stderr: { write(text: string): void };
};
const runs = Number(process.env.RUNS ?? 10000);
type Policy = "Aggressive" | "Conservative" | "Adaptive" | "Avoidance";
/** Choose from visible choices and known story outcomes. The adaptive policy ranks shops by current need. */
function decide(s: GameState, policy: Policy): number {
  const c = s.combat!;
  switch (s.screen) {
    case "paths": {
      if (policy === "Aggressive")
        return Math.max(
          0,
          s.paths.findIndex((p) => p.kind === "Combat"),
        );
      if (policy === "Conservative") return 0;
      const weights: number[] = s.paths.map((p) =>
        p.kind === "Chest"
          ? 6
          : p.kind === "Shop"
            ? s.gold >= 30
              ? 5
              : policy === "Avoidance"
                ? 2
                : 0
            : p.kind === "Event"
              ? 3
              : 1,
      );
      return weights.indexOf(Math.max(...weights));
    }
    case "event": {
      const choices = events[s.event].choices;
      if (policy === "Avoidance") {
        const quiet = choices.findIndex(
          (o) => allowed(s, o) && !o.outcomes.some((v) => v.fight),
        );
        return quiet >= 0 ? quiet : choices.findIndex((o) => allowed(s, o));
      }
      if (policy === "Conservative") return choices.length - 1;
      const safe = choices.findIndex(
        (o) =>
          allowed(s, o) &&
          !o.blood &&
          o.outcomes.every((v) => !v.fight && (v.hp ?? 0) >= 0),
      );
      return safe < 0 ? choices.length - 1 : safe;
    }
    case "shop": {
      if (s.hp < 80 && affordable(s, s.stock.length)) return s.stock.length;
      for (const item of [
        "large",
        "feather",
        "small",
        "shield",
        "smoke",
        "coin",
        "ball",
      ] as Item[]) {
        const index = s.stock.indexOf(item);
        if (index >= 0 && affordable(s, index)) return index;
      }
      return s.stock.length + 1;
    }
    case "replace":
      return s.bag.length;
    case "bag":
    case "fight": {
      const total = score(c.hand);
      const item = s.bag.findIndex(
        (k) =>
          usable(s, c, k) &&
          (k === "small"
            ? s.hp <= 100
            : k === "large"
              ? s.hp <= 75
              : k === "coin"
                ? total >= 12 && total <= 15
                : k === "ball"
                  ? total >= 12 && total <= 17
                  : true),
      );
      if (s.screen === "bag") return item < 0 ? s.bag.length : item;
      if (item >= 0) return 3;
      const threshold =
        policy === "Aggressive"
          ? 19
          : policy === "Conservative"
            ? 15
            : c.attack
              ? 17
              : 18;
      if (
        c.peek &&
        total >= 12 &&
        score([
          ...c.hand,
          [
            "A",
            "2",
            "3",
            "4",
            "5",
            "6",
            "7",
            "8",
            "9",
            "10",
            "J",
            "Q",
            "K",
          ].indexOf(c.peek),
        ]) <= 21
      )
        return 0;
      if (total < threshold && !c.peek) return 0;
      if (
        c.attack &&
        total <
          (policy === "Conservative" ? 17 : policy === "Aggressive" ? 0 : 18) &&
        s.rounds % 3 !== 2
      )
        return 2;
      if (!c.attack && total < 18 && policy !== "Aggressive") return 2;
      return 1;
    }
    default:
      return 0;
  }
}
/** Count decisions, per-floor deaths, purchases and realized item uses across seeded runs. */
function simulate(policy: Policy, rest = 0, discard?: Item) {
  const deaths = floors.map(() => 0),
    clears = floors.map(() => 0),
    uses = Object.fromEntries(catalog.map((k) => [k, 0]));
  let swipes = 0,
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
    wins = 0,
    dual = 0;
  for (let run = 1; run <= runs; run++) {
    const s = start(Math.imul(run, 0x9e3779b1) >>> 0);
    let steps = 0;
    while (s.screen !== "end") {
      if (discard) s.bag = s.bag.filter((k) => k !== discard);
      if (++steps > 3000) throw Error("Stalled run " + s.seed);
      const i = decide(s, policy),
        phase = s.screen,
        c = s.combat,
        old = s.rounds;
      const options = count(s) + Number(phase !== "bag" && phase !== "replace");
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
        paths++;
        if (s.paths.every((p) => p.kind === "Combat")) forced++;
      }
      if (phase === "bag" && s.bag[i]) uses[s.bag[i]]++;
      if (phase === "fight" && i === 1) attacks++;
      if (phase === "fight" && i === 2) {
        defenses++;
        if (!c!.attack) dual++;
      }
      const feather = s.bag.includes("feather");
      act(s, { type: "select", index: i }, rest);
      if (feather && !s.bag.includes("feather")) uses.feather++;
      if (s.rounds !== old && (String(s.screen) === "result" || !s.hp || s.won))
        fights++;
      if (s.hp < 0 || s.hp > 120 || s.gold < 0 || s.bag.length > 4)
        throw Error("Invalid run " + s.seed);
    }
    for (let j = 0; j < s.floor - Number(!s.won); j++) clears[j]++;
    if (s.won) wins++;
    else deaths[s.floor - 1]++;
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
    policy,
    rest,
    runs,
    discard,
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
    left: avg(earned - spent),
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
    console.log(JSON.stringify(simulate("Adaptive", 3)));
    for (const k of catalog)
      console.log(JSON.stringify(simulate("Adaptive", 0, k)));
  },
  300000,
);
