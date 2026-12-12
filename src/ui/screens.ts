import { summary } from "./summary";
import { steps } from "../engine/modes";
import { contracts } from "../engine/state";
import { actions, services, bets, fightActions } from "../engine/actions";
import { betReason, terms } from "../engine/wager";
import { prices, pitReason, descriptions } from "../engine/services";
import { shopReason } from "../engine/economy";
import { reason } from "../engine/consumables";
import { hallRules, eliteRules } from "../engine/routes";
import { risks } from "../content/review";
import { explain } from "../engine/receipt";

import { soft } from "../engine/blackjack";
import { capacity } from "../engine/inventory";
import { guide, help, instructions } from "./guide";
export { help };
import { card, hand } from "../engine/poker";
import {
  suits,
  matching,
  synergy,
  effects,
  has,
  relics,
  type Relic,
} from "../engine/relics";
import { warning } from "../engine/powers";
import { events } from "../content/events";
import { floors } from "../content/floors";
import { items } from "../content/items";
import { monsters } from "../content/monsters";
import { rank, score } from "../engine/blackjack";
import { usable, needsCard } from "../engine/combat";
import { allowed, price } from "../engine/economy";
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
export type Overlay =
  | "mode"
  | "contract"
  | "daily"
  | "home"
  | "pause"
  | "confirm"
  | "help"
  | "guide"
  | "play";
/** Return menu commands for the current overlay, hiding unavailable saves. */
export function menu(mode: Overlay, s?: GameState) {
  switch (mode) {
    case "mode":
      return ["Standard", "Quick", "Daily", "Back"];
    case "contract":
      return [...contracts];
    case "daily":
      return ["Cancel", "Start Daily"];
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
    f.mark + " " + (s.step > steps(s) ? "BOSS" : s.step + "/" + steps(s));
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
    case "sell": {
      const k = s.bag[i];
      return {
        stats,
        detail: k ? items[k].effect : "Return to the pawn shop.",
        lines: [
          "Sell " + s.bag.length + "/4",
          ...s.bag.map((k, j) =>
            choice(
              items[k].name + " " + Math.floor(items[k].price / 2) + " C",
              j,
            ),
          ),
          choice("Back", s.bag.length),
        ],
      };
    }
    case "exchange":
    case "swap": {
      const k = s.relics[i];
      return {
        stats,
        detail: k ? relics[k][1] : "Keep your current relics.",
        lines: [
          s.exchangeKind === "altar"
            ? "Sacrifice"
            : s.screen === "swap"
              ? "Take " + relics[s.candidate ?? "heart"][0] + "?"
              : "Exchange",
          ...[
            ...s.relics.map((k, j) => choice(suits[k] + " " + relics[k][0], j)),
            choice("Back", s.relics.length),
          ].slice(Math.max(0, i - 4), Math.max(0, i - 4) + 5),
        ],
      };
    }
    case "reward": {
      const relic = s.offers[i] ?? s.offers[0];
      return {
        stats,
        art: relic,
        detail: relics[relic]?.[1],
        lines: [
          "Pick a relic   " +
            suits[relic] +
            " " +
            matching(s, suits[relic]) +
            "/2",
          ...s.offers.map((k, j) => choice(suits[k] + " " + relics[k][0], j)),
          choice("Pause", s.offers.length),
          synergy[suits[relic]],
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
        detail:
          e.choices[i]?.label === "Walk away"
            ? "Leave without trading."
            : e.line,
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
          instructions(c!).join(" ") +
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
    case "pit": {
      const pit = s.screen === "pit",
        cmd = actions(s),
        k = s.stock[i],
        off = Math.max(0, i - 4);
      const disabled = pit ? pitReason(s, i) : shopReason(s, i);
      const info = pit
        ? descriptions[i]
        : k
          ? items[k].effect + (s.bag.length === 4 ? " Choose a swap." : "")
          : cmd[i] === "Heal"
            ? "Restore all HP."
            : cmd[i] === "Refresh"
              ? "Three new items. No revive or Royal Reserve. Once per visit."
              : "Leave the table.";
      return {
        stats,
        detail: info + " " + disabled,
        lines: [
          (pit ? "Pit Stop" : "Cashier") +
            " " +
            s.bag.length +
            "/4 " +
            (i + 1) +
            "/" +
            cmd.length,
          ...cmd
            .map((label, j) => {
              const it = s.stock[j],
                n = pit
                  ? prices[j]
                  : label === "Refresh"
                    ? 40
                    : label === "Leave"
                      ? 0
                      : price(s, it);
              return mark(
                (pit
                  ? services[j]
                  : it
                    ? items[it].name
                    : label === "Heal"
                      ? "Full Heal"
                      : label) + (n ? " " + n + " C" : ""),
                j,
                i,
                !(pit ? pitReason(s, j) : shopReason(s, j)),
              );
            })
            .slice(off, off + 5),
        ],
      };
    }
    case "bet": {
      const t = terms(s, c!, i === 1);
      return {
        stats,
        detail:
          i === 2
            ? "Return to your hand."
            : "Stake " +
              t.stake +
              " C. Win pays " +
              t.prize +
              " C. " +
              (i
                ? "Draw one and attack. Double base on win."
                : "Keep playing.") +
              " " +
              betReason(s, c!, i === 1),
        lines: [
          "Opening bet",
          ...bets.map((v, j) =>
            mark(v, j, i, j === 2 || !betReason(s, c!, j === 1)),
          ),
        ],
      };
    }
    case "replace": {
      const k = s.bag[i],
        it = items[s.loot!];
      return {
        stats,
        detail:
          it.effect +
          (k
            ? " Replace " + items[k].name + ": " + items[k].effect
            : " Keep your bag."),
        lines: [
          it.name +
            (s.purchase !== undefined ? " " + price(s, s.loot) + " C" : ""),
          ...s.bag.map((x, j) => choice(items[x].name, j)),
          choice(
            s.purchase !== undefined ? "Cancel" : "Discard new item",
            s.bag.length,
          ),
        ],
      };
    }
    case "bag": {
      const item = s.bag[i];
      const detail = item
        ? items[item].effect + " " + reason(s, c!, item)
        : "Return to play. Item limit " +
          (has(s, "sleeve") || c!.sleeve ? 2 : 1) +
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
        m.peek ? "N " + card(m.deck.at(-1)!) : "",
        m.forged ? "-5" : "",
        s.shield ? "Ins" : "",
        s.net ? "Net" : "",
        m.bet === "open" ? "Bet" : "",
        m.extraBlock ? "B" + m.extraBlock : "",
        m.sand ? "Sand" : "",
        m.elite ? m.elite.slice(0, 3) : "",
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
          "━".repeat(bar) + "─".repeat(10 - bar) + "  Stands " + m.stand,
          (m.attack ? "Atk " : "Def ") + card(m.foe[0]) + " / " + warning(s, m),
          face + value,
          fightActions
            .map((v, j) => {
              const a =
                ((j === 0 && h.total === 21) ||
                (j === 3 && !s.bag.length) ||
                (j === 4 && betReason(s, m) && betReason(s, m, true))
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
        ...details.slice(0, s.found ? 4 : 5),
        ...(s.found ? [items[s.found].effect] : []),
        choice(s.screen === "round" ? "Next round" : "Continue", 0) +
          "   " +
          choice("Pause", 1),
      );
    }
    case "end":
      return summary(s)[0];
    case "retire":
      return list(
        "Endless " + s.cycle,
        choice("Continue", 0),
        choice("Retire", 1),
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
  if (mode === "mode")
    return {
      lines: [
        "CHOOSE YOUR RUN",
        ...actions,
        [
          "Five halls. Thirty forks.",
          "Three halls. Nine forks.",
          "One attempt per UTC day.",
          "Return home.",
        ][index],
      ],
    };
  if (mode === "contract")
    return {
      lines: [
        "CONTRACT",
        ...actions.slice(Math.max(0, index - 4), Math.max(0, index - 4) + 5),
        [
          "No special rules.",
          "No wagers.",
          "Auto Raise when affordable.",
          "No starting drink.",
          "No relics or exchanges.",
          "Finish with 500 chips.",
        ][index],
      ],
    };
  if (mode === "daily")
    return {
      lines: [
        "DAILY DUNGEON",
        "One attempt per UTC day.",
        "Abandoning consumes your attempt.",
        ...actions,
      ],
    };
  if (mode === "home")
    return {
      art: -1,
      lines: ["DUNGEON 21 · THE HOUSE REBORN", ...actions],
    };
  return {
    lines:
      mode === "confirm"
        ? [
            "ABANDON RUN?",
            s?.mode === "Daily"
              ? "Daily attempt will be lost."
              : "All progress will be lost.",
            ...actions,
          ]
        : ["PAUSED", floors[s!.floor - 1].name, ...actions],
  };
}
