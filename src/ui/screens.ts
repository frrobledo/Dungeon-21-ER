import { relics } from "../engine/relics";
import { warning } from "../engine/powers";
import { events } from "../content/events";
import { floors } from "../content/floors";
import { items } from "../content/items";
import { monsters } from "../content/monsters";
import { rank, score } from "../engine/blackjack";
import { usable, needsCard } from "../engine/combat";
import { affordable, allowed, price } from "../engine/economy";
import type { GameState } from "../engine/state";
/** A fixed row layout shared by the glasses and phone. -1 denotes the castle. */
export interface Page {
  lines: string[];
  art?: number;
  stats?: string;
  detail?: string;
}
export type Overlay = "home" | "pause" | "confirm" | "help" | "play";
export const help = [
  [
    "HOW TO PLAY",
    "Swipe to move. Tap to choose.",
    `Clear ${floors.length} halls and their bosses.`,
    "Pick paths for fights or supplies.",
    "Death ends the run.",
  ],
  [
    "BLACKJACK",
    "Hit to draw. Aim for 21.",
    "Aces count as 1 or 11.",
    "Go over and take a counter.",
    "Foe intent and first card show.",
  ],
  [
    "COMBAT",
    "Two attacks deal x1.5 and x0.5.",
    "Ties deal full damage to both.",
    "Defense blocks equal or lower.",
    "Higher attacks deal a quarter.",
  ],
  [
    "SURVIVAL",
    "Use one item per round.",
    "Win fights to heal and earn gold.",
    "Double tap for pause or back.",
    "Each choice saves on this phone.",
  ],
];
/** Return menu commands for the current overlay, hiding unavailable saves. */
export function menu(mode: Overlay, s?: GameState) {
  switch (mode) {
    case "home":
      return [
        ...(s && s.screen !== "end" ? ["Continue"] : []),
        "New Run",
        "How to Play",
        "Exit",
      ];
    case "confirm":
      return ["Cancel", "Abandon Run"];
    case "pause":
      return ["Resume", "How to Play", "Save & Home", "Save & Exit"];
    default:
      return [];
  }
}
/** Mark the active action, including the last Pause shortcut. */
function mark(label: string, index: number, cursor: number, enabled = true) {
  return (index === cursor ? "> " : "  ") + (enabled ? "" : "- ") + label;
}
/** Present every gameplay choice in up to seven rows with no scrolling text. */
export function page(s: GameState): Page {
  const f = floors[s.floor - 1],
    c = s.combat,
    i = s.cursor;
  const header =
    "F" +
    s.floor +
    "   " +
    (s.step > f.steps ? "BOSS" : s.step + "/" + f.steps);
  const stats = "HP " + s.hp + "/120   G " + s.gold;
  const list = (name: string, ...rows: string[]): Page => ({
    stats,
    lines: [header + "   " + name, ...rows],
  });
  const choice = (v: string, j: number) => mark(v, j, i);
  switch (s.screen) {
    case "intro":
      return {
        art: -1,
        lines: [f.name, f.motto, choice("Enter", 0), choice("Pause", 1)],
      };
    case "sell":
      return list(
        "Sell",
        ...s.bag.map((k, j) =>
          choice(
            items[k].name + " " + Math.floor(items[k].price / 2) + " C",
            j,
          ),
        ),
        choice("Back", s.bag.length),
        choice("Pause", s.bag.length + 1),
      );
    case "exchange":
      return list(
        "Exchange",
        ...s.relics.map((k, j) => choice(relics[k][0], j)),
        choice("Back", s.relics.length),
      );
    case "reward":
      return {
        stats,
        detail: relics[s.offers[i] ?? s.offers[0]][1],
        lines: [
          "Pick a relic",
          ...s.offers.map((k, j) => choice(relics[k][0], j)),
          choice("Pause", s.offers.length),
        ],
      };
    case "paths":
      return list(
        "Paths",
        f.name,
        ...s.paths.map((r, j) => {
          const level = r.kind === "Combat" ? monsters[r.id].difficulty : 0;
          return choice(
            j +
              1 +
              "   " +
              r.kind +
              (level
                ? "   /   " +
                  (level <= 1.1 ? "Easy" : level <= 1.3 ? "Medium" : "Hard")
                : ""),
            j,
          );
        }),
        choice("Pause", 3),
      );
    case "event": {
      const e = events[s.event];
      return {
        stats,
        detail: e.line,
        lines: [
          e.name,
          ...e.choices.map((o, j) => mark(o.label, j, i, allowed(s, o))),
          choice("Pause", e.choices.length),
        ],
      };
    }
    case "ambush":
      return list(
        "Ambush",
        ...s.message,
        monsters[c!.id].name + " approaches!",
        choice("Fight", 0),
        choice("Pause", 1),
      );
    case "reveal": {
      const m = c!,
        a = score(m.hand),
        b = score(m.foe),
        draw = needsCard(m);
      const action = a > 21 ? "Counter" : m.attack ? "Attack" : "Defend";
      const status =
        b > 21
          ? "BUST"
          : draw
            ? "Draw again"
            : m.used === "smoke"
              ? "Smoke: " + b + " - 5 = " + (b - 5)
              : "Stand on " + b;
      return {
        stats,
        art: m.id,
        lines: [
          a > 21
            ? "BUST  +" + rank(m.hand.at(-1)!)
            : m.playerAttack
              ? "You attack"
              : "You defend",
          "You   " + m.hand.map(rank).join(" ") + " = " + a,
          action + "   " + m.foe.map(rank).join(" ") + " = " + b,
          (m.foe.length > 1 ? "Drew " + rank(m.foe.at(-1)!) + "   /   " : "") +
            status,
          choice(draw ? "Draw card" : "Resolve", 0) +
            "    " +
            choice("Pause", 1),
        ],
      };
    }
    case "shop":
      return list(
        "Shop",
        ...s.stock.map((k, j) =>
          mark(
            items[k].name + "   " + price(s, k) + " C",
            j,
            i,
            affordable(s, j),
          ),
        ),
        mark(
          "Full heal " + price(s) + " C",
          s.stock.length,
          i,
          affordable(s, s.stock.length),
        ),
        choice("Leave", s.stock.length + 1),
        choice("Pause", s.stock.length + 2),
      );
    case "replace":
      return list(
        "Loot",
        "Take " + items[s.loot!].name + "?",
        ...s.bag.map((k, j) => choice("Swap " + items[k].name, j)),
        choice("Discard new item", s.bag.length),
      );
    case "bag": {
      const item = s.bag[i];
      const detail = item
        ? items[item].effect +
          (item === "feather"
            ? ""
            : c!.used
              ? " Item already used this round."
              : usable(s, c!, item)
                ? ""
                : " Already at capacity.")
        : "Return to the fight. You can use one active item per round.";
      return {
        stats,
        detail,
        lines: [
          "Bag   " + s.bag.length + "/4",
          ...s.bag.map((k, j) => mark(items[k].name, j, i, usable(s, c!, k))),
          choice("Back", s.bag.length),
        ],
      };
    }
    case "fight": {
      const m = c!,
        total = score(m.hand);
      const effect = m.peek
        ? "Next " + m.peek
        : m.used === "smoke"
          ? "Smoke -5"
          : s.shield
            ? "Shield"
            : "";
      return {
        stats,
        art: m.id,
        lines: [
          header + "   " + effect,
          monsters[m.id].name + "   " + m.hp + " HP",
          (m.attack ? "Attack" : "Defend") +
            "   /   Card " +
            rank(m.foe[0]) +
            " " +
            warning(s, m),
          m.hand.map(rank).join(" ") + "   = " + total,
          [
            "Hit",
            "Atk",
            "Def",
            "Bag",
            m.bet || s.gold < 10 ? "-Bet" : "Raise",
            "Pause",
          ]
            .map((a, j) => (j === i ? ">" + a : a))
            .join(" "),
        ],
      };
    }
    case "round":
      return {
        stats,
        art: c!.id,
        lines: [
          header,
          ...s.message,
          choice("Next round", 0),
          choice("Pause", 1),
        ],
      };
    case "end":
      return list(
        s.won ? "Victory" : "Defeat",
        s.message[0],
        s.message[1] ?? "",
        s.kills + " foes   /   " + s.rounds + " rounds",
        s.earned + " G earned   " + s.spent + " G spent",
        "> Main menu",
      );
    default:
      return list(
        "Result",
        ...s.message,
        choice("Continue", 0),
        choice("Pause", 1),
      );
  }
}
/** Compose transient menus without losing the underlying run cursor. */
export function overlay(mode: Overlay, index: number, s?: GameState): Page {
  if (mode === "play") return page(s!);
  if (mode === "help")
    return {
      lines: [
        ...help[index],
        index === help.length - 1 ? "> Back" : "> Next   " + (index + 1) + "/4",
      ],
    };
  const actions = menu(mode, s).map((a, i) => mark(a, i, index));
  // Keep the combat containers and the input target alive through pause and resume.
  if (
    mode === "pause" &&
    s?.combat &&
    ["fight", "reveal", "round"].includes(s.screen)
  ) {
    const fight = page(s);
    return { ...fight, lines: ["PAUSED", ...actions] };
  }
  if (mode === "home")
    return {
      art: -1,
      lines: ["DUNGEON 21 · THE HOUSE ALWAYS WINS", ...actions],
    };
  return {
    lines:
      mode === "confirm"
        ? ["ABANDON RUN?", "All progress will be lost.", ...actions]
        : ["PAUSED", floors[s!.floor - 1].name, ...actions],
  };
}
