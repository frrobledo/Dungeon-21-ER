export interface ItemDefinition {
  name: string;
  price: number;
  effect: string;
}
export const items = {
  small: { name: "Small Potion", price: 15, effect: "+20 HP" },
  large: { name: "Large Potion", price: 30, effect: "+45 HP" },
  smoke: { name: "Smoke Bomb", price: 20, effect: "Foe total -5" },
  shield: { name: "Iron Shield", price: 20, effect: "Block next 10 dmg" },
  coin: { name: "Lucky Coin", price: 15, effect: "Replace last card" },
  ball: { name: "Crystal Ball", price: 10, effect: "Peek next card" },
  feather: { name: "Phoenix Feather", price: 55, effect: "Auto revive 25 HP" },
} satisfies Record<string, ItemDefinition>;
export type Item = keyof typeof items;
export const catalog = Object.keys(items) as Item[];
