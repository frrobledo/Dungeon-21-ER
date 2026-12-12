export interface ItemDefinition {
  name: string;
  price: number;
  effect: string;
}
export const items = {
  small: { name: "Small Potion", price: 15, effect: "Restore up to 20 HP." },
  large: { name: "Large Potion", price: 30, effect: "Restore up to 45 HP." },
  smoke: {
    name: "Smoke Bomb",
    price: 20,
    effect: "Subtract 5 from a valid enemy hand, even on a counter.",
  },
  shield: {
    name: "Iron Shield",
    price: 20,
    effect: "Block up to 10 damage on the next hit.",
  },
  coin: {
    name: "Lucky Coin",
    price: 15,
    effect: "Replace the last card in your hand. You can still bust.",
  },
  ball: {
    name: "Crystal Ball",
    price: 10,
    effect: "See the next card before deciding to draw.",
  },
  feather: {
    name: "Phoenix Feather",
    price: 55,
    effect: "Used automatically on death. Revive with 25 HP.",
  },
} satisfies Record<string, ItemDefinition>;
export type Item = keyof typeof items;
export const catalog = Object.keys(items) as Item[];
