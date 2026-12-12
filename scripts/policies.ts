/** Visible-information strategies for npm run balance and gesture replay tests. */
import { actions } from "../src/engine/actions";
import { betReason } from "../src/engine/wager";
import { risks } from "../src/content/review";
import { hand } from "../src/engine/poker";
import { power } from "../src/engine/powers";
import { score } from "../src/engine/blackjack";
import { usable } from "../src/engine/combat";
import { affordable, allowed } from "../src/engine/economy";
import { events } from "../src/content/events";
import type { Item } from "../src/content/items";
import type { GameState } from "../src/engine/state";
export type Policy =
  "Careful" | "Aggressive" | "Conservative" | "Adaptive" | "Avoidance";
/** Choose from visible choices and known story outcomes. The adaptive policy ranks shops by current need. */
export function decide(s: GameState, policy: Policy): number {
  const c = s.combat!;
  const careful = policy === "Careful";
  if (careful) policy = "Adaptive";
  switch (s.screen) {
    case "swap":
      return s.relics.length;
    case "exchange":
    case "sell":
      return 0;
    case "pit":
      return s.hp <= 110 && s.gold >= 80 ? 0 : 5;
    case "bet":
      return 0;
    case "reward": {
      if (policy !== "Adaptive") return 0;
      const order = [
        "roulette",
        "club",
        "mirror",
        "spade",
        "deck",
        "heart",
        "seven",
        "seal",
        "contract",
        "snake",
        "sleeve",
      ];
      for (const k of order) {
        const i = s.offers.findIndex((x) => x === k);
        if (i >= 0) return i;
      }
      return 0;
    }
    case "paths": {
      if (policy === "Aggressive")
        return Math.max(
          0,
          s.paths.findIndex((p) => p.kind === "Combat"),
        );
      if (policy === "Conservative") return 0;
      const weights: number[] = s.paths.map((p) =>
        policy === "Adaptive" &&
        p.kind === "Shop" &&
        s.gold >= 40 &&
        (s.hp < 95 || s.bag.length < 2)
          ? 7
          : p.kind === "Chest"
            ? 6
            : p.kind === "Shop"
              ? s.gold >= 30
                ? 5
                : policy === "Avoidance"
                  ? 2
                  : 0
              : p.kind === "Event"
                ? 3
                : policy === "Adaptive"
                  ? (risks[p.id] === "Easy"
                      ? 1
                      : risks[p.id] === "Medium"
                        ? 0.8
                        : 0.5) - (p.elite ? 0.15 : 0)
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
          !o.trade &&
          o.outcomes.every((v) => !v.fight && (v.hp ?? 0) >= 0),
      );
      return safe < 0 ? choices.length - 1 : safe;
    }
    case "shop": {
      if (s.hp < 80 && affordable(s, s.stock.length)) return s.stock.length;
      if (s.bag.length === 4) return actions(s).length - 1;
      for (const item of [
        "large",
        "elixir",
        "net",
        "sand",
        "dice",
        "fake",
        "feather",
        "small",
        "shield",
        "smoke",
        "coin",
        "ball",
        "ace",
        "wild",
        "cut",
      ] as Item[]) {
        const index = s.stock.indexOf(item);
        if (index >= 0 && affordable(s, index)) return index;
      }
      return actions(s).length - 1;
    }
    case "replace":
      return s.bag.length;
    case "bag":
    case "fight": {
      const { total, combo } = hand(c);
      if (
        s.screen === "fight" &&
        policy === "Adaptive" &&
        !betReason(s, c) &&
        s.gold >= 10 &&
        total >= 19 &&
        power(c) !== "collector"
      )
        return 4;
      const item = s.bag.findIndex(
        (k) =>
          usable(s, c, k) &&
          (k !== "elixir" || s.hp <= 90) &&
          (k !== "dice" || (total >= 12 && total <= 15)) &&
          (k !== "fake" || total >= 18) &&
          (k !== "queen" ||
            (total < 17 && score([...c.hand.slice(0, -1), 11]) <= 21)) &&
          (k !== "switch" ||
            (score([...c.hand.slice(0, -1), c.foe[0]]) > total &&
              score([...c.hand.slice(0, -1), c.foe[0]]) <= 21)) &&
          (policy === "Adaptive" && k === "ace"
            ? total >= 12 && total <= 16
            : policy === "Adaptive" && k === "cut"
              ? !!c.peek && score([...c.hand, c.deck.at(-1)!]) > 21
              : policy === "Adaptive" && k === "wild"
                ? total >= 16
                : k === "small"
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
      if (total === 21) return 1;
      if (policy === "Adaptive") {
        if (power(c) === "ace" && c.value === 1 && combo) return 2;
        if (power(c) === "ace" && c.value === 2 && !c.cancelled && total >= 16)
          return 2;
        if (power(c) === "jack" && !c.attack) return 2;
        if (
          careful &&
          c.attack &&
          !combo &&
          total >= 17 &&
          total <= 19 &&
          (c.foe[0] % 13 === 0 || c.foe[0] % 13 >= 8)
        )
          return 2;
        if (combo && total >= 16 && c.attack) return 1;
        if (total >= 17) return 1;
        if (c.attack && total >= 15 && total <= 16 && !c.peek && !c.forged)
          return 2;
        if (c.forged && total >= 14) return 1;
      }
      const threshold =
        policy === "Aggressive"
          ? 19
          : policy === "Conservative"
            ? 15
            : c.attack
              ? 17
              : 18;
      if (c.peek && score([...c.hand, c.deck.at(-1)!]) <= 21 && total < 20)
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
