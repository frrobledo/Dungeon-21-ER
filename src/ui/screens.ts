import { hallRules, eliteRules } from "../engine/routes";
import { risks } from "../content/review";
import { explain } from "../engine/receipt";
import { fightActions } from "../engine/actions";
import { soft } from "../engine/blackjack";
import { capacity } from "../engine/inventory";
import { guide, help, powerRules } from "./guide";
export { help };
import { card, hand } from "../engine/poker";
import { effects, has, relics, type Relic } from "../engine/relics";
import { power, warning } from "../engine/powers";
import { events } from "../content/events";
import { floors } from "../content/floors";
import { items } from "../content/items";
import { monsters } from "../content/monsters";
import { rank, score } from "../engine/blackjack";
import { usable, needsCard } from "../engine/combat";
import { affordable, allowed, price } from "../engine/economy";
import type { GameState } from "../engine/state";
/** Numeric art IDs identify portraits (-1 is the dealer). Relic keys identify item sprites. */
export type PageArt = number | Relic;
/** A fixed row layout shared by the glasses and phone. */
export interface Page {
  lines: string[];
  art?: PageArt;
  stats?: string;
  detail?: string;
  layout?: "encounter" | "combat";
}
export type Overlay = "home" | "pause" | "confirm" | "help" | "guide" | "play";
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
      return [
        "Resume",
        "How to Play",
        "Save & Home",
        "Save & Exit",
        "Rules & Relics",
      ];
    default:
      return [];
  }
}
/** Mark the active action, including the last Pause shortcut. */
function mark(label: string, index: number, cursor: number, enabled = true) {
  return (index === cursor ? "> " : "  ") + (enabled ? "" : "- ") + label;
}
/** Map the locked phase to its own art without changing the saved enemy. */
function artId(c: NonNullable<GameState["combat"]>) {
  return (c.phase ?? 1) > 1 ? 23 + c.phase! : c.id;
}
/** Present every gameplay choice in up to seven rows with no scrolling text. */
export function page(s: GameState): Page {
  const f = floors[s.floor - 1],
    c = s.combat,
    i = s.cursor;
  const header =
    f.mark + " " + (s.step > f.steps ? "BOSS" : s.step + "/" + f.steps);
  const stats = "HP " + s.hp + "  C " + s.gold;
  const list = (name: string, ...rows: string[]): Page => ({
    stats,
    lines: [header + "   " + name, ...rows],
  });
  const choice = (v: string, j: number) => mark(v, j, i);
  switch (s.screen) {
    case "intro":
      return {
        art: -1 - s.floor,
        lines: [
          f.mark + " " + f.name,
          ...(f.motto.match(/.{1,32}(?:\s|$)/g) ?? []).slice(0, 2),
          hallRules[s.floor - 1],
          choice("Enter", 0) + "  " + choice("Pause", 1),
        ],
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
    case "reward": {
      const relic = s.offers[i] ?? s.offers[0];
      return {
        stats,
        art: relic,
        detail: relics[relic]?.[1],
        lines: [
          "Pick a relic",
          ...s.offers.map((k, j) => choice(relics[k][0], j)),
          choice("Pause", s.offers.length),
        ],
      };
    }
    case "paths":
      return list(
        "Paths",
        s.paths[i]?.elite
          ? eliteRules[s.paths[i].elite!] + " + loot & bonus chips"
          : f.name,
        ...s.paths.map((r, j) => {
          const level = r.kind === "Combat" ? monsters[r.id].difficulty : 0;
          return choice(
            j +
              1 +
              "   " +
              (level
                ? monsters[r.id].name
                : r.kind === "Shop"
                  ? "Cashier"
                  : r.kind === "Chest"
                    ? "Jackpot"
                    : events[r.id].name) +
              (level
                ? "   /   " + (risks[r.id] + (r.elite ? " " + r.elite : ""))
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
    case "encounter":
      return {
        layout: "encounter",
        stats,
        art: artId(c!),
        detail:
          (c!.elite ? c!.elite + " " + eliteRules[c!.elite] + ". " : "") +
          powerRules[power(c!)].join(" ") +
          " Stands " +
          c!.stand +
          ".",
        lines: [
          monsters[c!.id].name + (c!.elite ? " *" : ""),
          s.screen === "ambush"
            ? s.message.join(". ")
            : c!.id === f.chief
              ? [
                  "Pay your dues.",
                  "I never fold.",
                  "Show me your heart.",
                  "One last mark.",
                  "Your soul is mine.",
                ][s.floor - 1]
              : "",
          choice("Fight", 0),
          choice("Pause", 1),
        ],
      };
    case "reveal": {
      const m = c!,
        a = hand(m).total,
        b = score(m.foe),
        draw = needsCard(m);
      const action = a > 21 ? "Counter" : m.attack ? "Attack" : "Defend";
      const status =
        b > 21
          ? "BUST"
          : draw
            ? "Draw again"
            : m.forged || m.used === "smoke"
              ? "Forged " + b + " - 5 = " + (b - 5)
              : "Stand on " + b;
      return {
        stats,
        art: artId(m),
        lines: [
          a > 21
            ? "BUST drew " + rank(m.hand.at(-1)!)
            : m.playerAttack
              ? "You attack"
              : "You defend",
          "You   " + m.hand.map(rank).join(" ") + " = " + a,
          action + "   " + m.foe.map(rank).join(" ") + " = " + b,
          (m.foe.length > 1 ? "Drew " + rank(m.foe.at(-1)!) + "   /   " : "") +
            status,
          draw ? "Drawing..." : "Settling...",
        ],
      };
    }
    case "shop":
      return list(
        "Cashier",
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
          (item === "feather" || usable(s, c!, item)
            ? ""
            : " Unavailable this round.")
        : "Return to play. Item limit " +
          (has(s, "sleeve") ? 2 : 1) +
          " per round.";
      return {
        stats,
        detail,
        lines: [
          "Bag " + s.bag.length + "/" + capacity + " " + warning(s, c!),
          ...s.bag.map((k, j) => mark(items[k].name, j, i, usable(s, c!, k))),
          choice("Back", s.bag.length),
        ],
      };
    }
    case "fight": {
      const m = c!,
        h = hand(m);
      const { bonus, block } = effects(s, m, h);
      const effect = [
        m.peek ? "Next " + card(m.deck.at(-1)!) : "",
        m.forged ? "-5" : "",
        s.shield ? "Ins" : "",
        s.net ? "Net" : "",
        m.bet === "open" ? "Bet" : "",
      ]
        .filter(Boolean)
        .join(" ");
      const bar = Math.ceil((m.hp / m.max) * 10);
      const value =
        " = " +
        h.total +
        (soft(m.hand) ? " soft" : " hard") +
        " " +
        h.combo +
        (bonus ? " Dmg+" + bonus : "") +
        (block ? " Blk" + block : "");
      const cards = m.hand.map((k, j) => card(k) + (j === m.wild ? "*" : ""));
      const face =
        cards.join(" ").length + value.length <= 39
          ? cards.join(" ")
          : cards.join("").length + value.length <= 40
            ? cards.join("")
            : ".." + cards.slice(-3).join("");
      return {
        stats,
        art: artId(m),
        layout: "combat",
        lines: [
          header + " " + effect,
          monsters[m.id].name + " " + m.hp + " HP",
          "━".repeat(bar) + "─".repeat(10) + "  Stands " + m.stand,
          (m.attack ? "Atk " : "Def ") + card(m.foe[0]) + " / " + warning(s, m),
          face + value,
          fightActions
            .map((v, j) => {
              const a =
                ((j === 0 && h.total === 21) ||
                (j === 3 && !s.bag.length) ||
                (j === 4 && (m.legacy || m.bet || s.gold < 10))
                  ? "-"
                  : "") + v;
              return i === j ? "[" + a + "]" : a;
            })
            .join("  "),
        ],
      };
    }
    case "round":
    case "result": {
      const receipt = c?.receipt;
      const details =
        receipt && s.message[0]?.includes(" vs ")
          ? [s.message[0], ...explain(receipt), ...s.message.slice(2)]
          : s.message;
      return list(
        s.screen === "round" ? "Round" : "Result",
        ...details.slice(0, 5),
        choice(s.screen === "round" ? "Next round" : "Continue", 0) +
          "   " +
          choice("Pause", 1),
      );
    }
    case "end":
      if (s.won)
        return {
          art: 27,
          lines: [
            "YOU BROKE THE HOUSE",
            "The vault falls. Your soul is free.",
            s.kills + " foes / " + s.rounds + " rounds",
            s.earned + " C earned",
            "> Main menu",
          ],
        };
      return list(
        "THE HOUSE WINS",
        s.message[0],
        s.message[1] ?? "",
        s.kills + " foes   /   " + s.rounds + " rounds",
        s.earned + " C earned   " + s.spent + " C spent",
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
  if (mode === "guide") {
    const pages = guide(s!);
    return {
      lines: [
        ...pages[index],
        index === pages.length - 1
          ? "> Back"
          : "> Next " + (index + 1) + "/" + pages.length,
      ],
    };
  }
  if (mode === "help")
    return {
      lines: [
        ...help[index],
        index === help.length - 1
          ? "> Back"
          : "> Next   " + (index + 1) + "/" + help.length,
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
    return {
      ...fight,
      lines: [
        "PAUSED",
        ...actions.slice(index === 4 ? 1 : 0, index === 4 ? 5 : 4),
        ...(fight.layout === "combat" ? [" "] : []),
      ],
    };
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
