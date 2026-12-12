import { events } from "../content/events";
import { floors } from "../content/floors";
import { items } from "../content/items";
import { monsters } from "../content/monsters";
import { rank, score } from "../engine/blackjack";
import { usable } from "../engine/combat";
import { affordable, allowed } from "../engine/economy";
import type { GameState } from "../engine/state";
/** A fixed row layout shared by the glasses and phone. -1 denotes the castle. */
export interface Page {
  lines: string[];
  art?: number;
  stats?: string;
}
export type Overlay = "home" | "pause" | "confirm" | "help" | "play";
export const help = [
  [
    "HOW TO PLAY",
    "Swipe to move. Tap to choose.",
    "Clear 3 floors and their bosses.",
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
    case "paths":
      return list(
        "Paths",
        f.name,
        ...s.paths.map((r, j) =>
          choice(
            r.kind +
              "  /  " +
              (r.kind === "Combat"
                ? monsters[r.id].name
                : r.kind === "Event"
                  ? events[r.id].name
                  : r.kind === "Shop"
                    ? "Merchant"
                    : "Treasure"),
            j,
          ),
        ),
        choice("Pause", 3),
      );
    case "event": {
      const e = events[s.event];
      return list(
        "Event",
        e.name,
        e.line,
        ...e.choices.map((o, j) => mark(o.label, j, i, allowed(s, o))),
        choice("Pause", e.choices.length),
      );
    }
    case "shop":
      return list(
        "Shop",
        ...s.stock.map((k, j) =>
          mark(
            items[k].name + "   " + items[k].price + " G",
            j,
            i,
            affordable(s, j),
          ),
        ),
        mark(
          "Full heal   40 G",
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
    case "bag":
      return list(
        "Bag",
        c!.used
          ? "Item used this round"
          : s.bag[i]
            ? items[s.bag[i]].effect
            : "One item per round",
        ...s.bag.map((k, j) => mark(items[k].name, j, i, usable(s, c!, k))),
        choice("Back", s.bag.length),
      );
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
          (m.attack ? "Attack" : "Defend") + "   /   Card " + rank(m.foe[0]),
          m.hand.map(rank).join(" ") + "   = " + total,
          ["Hit", "Attack", "Defend", "Bag", "Pause"]
            .map((a, j) => (j === i ? ">" + a : a))
            .join("  "),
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
  if (mode === "home")
    return { art: -1, lines: ["D U N G E O N   2 1", ...actions] };
  return {
    lines:
      mode === "confirm"
        ? ["ABANDON RUN?", "All progress will be lost.", ...actions]
        : ["PAUSED", floors[s!.floor - 1].name, ...actions],
  };
}
