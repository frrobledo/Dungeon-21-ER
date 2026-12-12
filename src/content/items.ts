export interface ItemDefinition {
  name: string;
  price: number;
  effect: string;
}
export const items = {
  small: { name: "House Drink", price: 15, effect: "Restore up to 20 HP." },
  large: { name: "Royal Reserve", price: 30, effect: "Restore up to 45 HP." },
  smoke: {
    name: "Forged Card",
    price: 20,
    effect: "Subtract 5 from a valid enemy hand, even on a counter.",
  },
  shield: {
    name: "Insurance",
    price: 20,
    effect: "Block up to 10 damage on the next hit.",
  },
  coin: {
    name: "Mulligan",
    price: 15,
    effect: "Replace the last card in your hand. You can still bust.",
  },
  ball: {
    name: "Marked Lens",
    price: 10,
    effect: "See the next card before deciding to draw.",
  },
  feather: {
    name: "Second Chance",
    price: 55,
    effect: "Used automatically on death. Revive with 25 HP.",
  },
  ace: {
    name: "Ace Up Your Sleeve",
    price: 35,
    effect: "Turn the last card into an ace of its suit.",
  },
  cut: {
    name: "Cut the Deck",
    price: 15,
    effect: "Discard the next card without drawing.",
  },
  wild: {
    name: "Wild Joker",
    price: 30,
    effect: "Wild last card for combos only. Total stays the same.",
  },
} satisfies Record<string, ItemDefinition>;
export type Item = keyof typeof items;
export const catalog = Object.keys(items) as Item[];
