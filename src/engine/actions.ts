import { events } from "../content/events";
import type { GameState } from "./state";
export const fightActions = ["Hit", "Atk", "Def", "Bag", "Bet"] as const;
export const bets = ["Raise", "Double Down", "Back"] as const;
export const services = [
  "Last Drink",
  "Read the Table",
  "Loaded Sleeve",
  "Protection",
  "Bribe the Dealer",
  "Walk away",
] as const;
export const refreshEnabled = false;
/** Ordered command identifiers for the reducer, display, gestures and bots. */
export function actions(s: GameState): readonly string[] {
  switch (s.screen) {
    case "fight":
      return fightActions;
    case "bet":
      return bets;
    case "pit":
      return services;
    case "retire":
      return ["Continue", "Retire"];
    case "reward":
      return s.offers;
    case "sell":
    case "bag":
      return [...s.bag, "Back"];
    case "replace":
      return [...s.bag, "Discard"];
    case "swap":
    case "exchange":
      return [...s.relics, "Back"];
    case "paths":
      return ["First", "Second", "Third"];
    case "shop":
      return [
        ...s.stock,
        "Heal",
        ...(refreshEnabled && !s.refreshed ? ["Refresh"] : []),
        "Leave",
      ];
    case "event":
      return events[s.event].choices.map((o) => o.label);
    case "end":
      return [];
    default:
      return ["Continue"];
  }
}
/** Count commands excluding any explicit pause shortcut. */
export function count(s: GameState) {
  return actions(s).length;
}
/** Count the visible positions in the wearable's circular selector. */
export function positions(s: GameState) {
  return (
    count(s) +
    Number(
      [
        "paths",
        "result",
        "round",
        "reward",
        "encounter",
        "ambush",
        "event",
        "intro",
      ].includes(s.screen),
    )
  );
}
