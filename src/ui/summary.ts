import { explain } from "../engine/receipt";
import { points } from "../engine/modes";
import { monsters } from "../content/monsters";
import { suits, matching, relics } from "../engine/relics";
import type { GameState } from "../engine/state";
import type { Page } from "./screens";
/** Offer continuation only on the first Standard or Quick victory. */
export function canContinue(s: GameState) {
  return s.won && !s.retired && s.mode !== "Daily" && !s.cycle;
}
/** Build swipeable summary panels. Tap on the last page returns home. */
export function summary(s: GameState): Page[] {
  const r = s.stats,
    win = s.won || s.retired,
    ok = win && (s.contract !== "The Collector" || s.gold >= 500);
  const result = s.retired
    ? "CASHED OUT"
    : s.won
      ? "YOU BROKE THE HOUSE"
      : "THE HOUSE WINS";
  const panels: Page[] = [
    {
      lines: [
        result,
        s.mode + "  Seed " + s.seed + (s.cycle ? "  Loop " + s.cycle : ""),
        s.contract === "None"
          ? "No contract"
          : s.contract + (ok ? " complete" : " failed"),
        win
          ? "Your soul is free."
          : "Fell to " + (s.combat ? monsters[s.combat.id].name : "the table"),
        s.message[0] ?? "",
        s.combat?.receipt
          ? s.combat.receipt.tags.includes("Last Stand: 1 HP")
            ? "Last Stand: 1 HP"
            : s.message[1] || explain(s.combat.receipt)[2]
          : s.message[1] || "",
        "Score " + points(s) + "   Swipe for stats",
      ],
    },
    {
      lines: [
        "TABLE RECORD" + (r.partial ? " (partial)" : ""),
        r.chiefs + " halls   " + s.kills + " foes   " + s.rounds + " rounds",
        "Best hit " + r.best + "   Ripostes " + r.ripostes,
        r.naturals +
          " naturals   " +
          r.combos +
          " combos   " +
          r.busts +
          " busts",
        "Bets " + r.wins + " won / " + r.losses + " lost",
        s.earned + " earned   " + s.spent + " spent",
        s.gold + " chips left   " + s.hp + " HP",
      ],
    },
    {
      lines: [
        "RELICS   " +
          [..."HCSD"].filter((k) => matching(s, k) >= 2).join(" ") +
          " active",
        ...s.relics.map((k) => suits[k] + "  " + relics[k][0]),
        "> Main menu",
      ],
    },
  ];
  if (canContinue(s))
    panels.splice(2, 0, {
      art: 27,
      lines: [
        "ENDLESS CASINO",
        "Keep your build. Risk it again.",
        "Retire after any chief.",
        "> Continue into Endless",
        "Swipe for relics or double tap home",
      ],
    });
  return panels;
}
