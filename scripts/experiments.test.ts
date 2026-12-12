/**
 * Controlled comparisons with fixed cohorts and the production reducer.
 * STUDY=1 RUNS=1000 npm test -- scripts/experiments.test.ts --disableConsoleIntercept
 * STUDY=1 FILTER=core RUNS=10000 npm test -- scripts/experiments.test.ts --disableConsoleIntercept
 */
import { test, expect } from "vitest";
import { decide } from "./policies";
import { start, encounter } from "../src/engine/dungeon";
import { act } from "../src/engine/game";
import { actions, positions } from "../src/engine/actions";
import { hand } from "../src/engine/poker";
import { betReason } from "../src/engine/wager";
import { relics, type Relic } from "../src/engine/relics";
import { elites, type Elite } from "../src/engine/state";
import { monsters } from "../src/content/monsters";
declare const process: {
  env: Record<string, string | undefined>;
  stderr: { write(text: string): void };
};
const runs = Number(process.env.RUNS ?? 1000);
/** Count wins, model time and measure forced table losses under one variant. */
function study(
  label: string,
  build: Relic[] = [],
  foe?: number,
  elite?: Elite,
) {
  let wins = 0,
    loss = 0,
    seconds = 0,
    uses = 0,
    rounds = 0,
    protect = 0;
  for (let run = 1; run <= runs; run++) {
    const s = start(
      Math.imul(run, 0x9e3779b1) >>> 0,
      label === "quick" ? "Quick" : "Standard",
    );
    s.relics = build.slice();
    if (foe !== undefined) {
      s.floor = Math.floor(foe / 5) + 1;
      s.gold = [25, 54, 110, 220, 366][s.floor - 1];
      s.hp = [111, 105, 105, 95, 84][s.floor - 1];
      encounter(s, foe, elite);
    }
    let duration = 0;
    for (let step = 0; s.screen !== "end"; step++) {
      if (step > 3000) throw Error(label + " stalled " + run);
      let i = decide(s, "Adaptive");
      const c = s.combat;
      if (
        s.screen === "shop" &&
        label === "refresh" &&
        s.bag.length < 4 &&
        s.gold >= 40 &&
        !s.refreshed &&
        !s.stock.some((k) => ["small", "large", "feather"].includes(k)) &&
        actions(s).includes("Refresh")
      ) {
        i = actions(s).indexOf("Refresh");
        uses++;
      }
      if (s.screen === "pit" && label === "skipPit") i = 5;
      if (
        s.screen === "fight" &&
        label === "double" &&
        hand(c!).total <= 11 &&
        !betReason(s, c!, true)
      )
        i = 4;
      if (s.screen === "bet" && label === "double" && hand(c!).total <= 11) {
        i = 1;
        uses++;
      }
      const dist = Math.abs(s.cursor - i);
      duration +=
        s.screen === "reveal" ? 0.35 : 4 + Math.min(dist, positions(s) - dist);
      const old = s.rounds;
      act(s, { type: "select", index: i });
      if (s.rounds !== old) {
        if (c!.cheatNow || c!.saved22) protect++;
        loss += c!.receipt!.taken;
        rounds++;
      }
      if (foe !== undefined && String(s.screen) === "result") {
        s.won = true;
        break;
      }
    }
    if (s.won) {
      wins++;
      seconds += duration;
    }
  }
  console.log(
    JSON.stringify({
      label,
      runs,
      wins,
      uses,
      minutes: seconds / wins / 60,
      damage: loss / runs,
      protect: protect / runs,
      rounds: rounds / runs,
    }),
  );
}
test.skipIf(!process.env.STUDY)(
  "variant study",
  () => {
    expect(runs).toBeGreaterThan(0);
    const core = ["baseline", "quick", "refresh", "skipPit", "double"];
    const labels =
      process.env.FILTER === "outliers"
        ? ["baseline", "cheat", "roulette", "glass", "seal"]
        : process.env.FILTER === "core"
          ? core
          : [
              ...core,
              ...Object.keys(relics),
              "heart+seven",
              "club+mirror",
              "spade+seal",
              "diamond+purse",
              ...monsters.map((m) => m.name),
              ...elites,
            ];
    for (const [j, key] of labels.entries()) {
      process.stderr.write(
        "\r[" +
          "=".repeat(Math.floor((30 * (j + 1)) / labels.length)).padEnd(30) +
          "] " +
          (j + 1) +
          "/" +
          labels.length +
          "\n",
      );
      const foe = monsters.findIndex((m) => m.name === key);
      if (foe >= 0) study(key, [], foe);
      else if (elites.some((e) => e === key)) study(key, [], 15, key as Elite);
      else study(key, core.includes(key) ? [] : (key.split("+") as Relic[]));
    }
  },
  300000,
);
