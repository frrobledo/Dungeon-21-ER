import type { Relic } from "./relics";
import type { Item } from "../content/items";
export const maxHP = 120,
  capacity = 4;
export interface Player {
  relics?: Relic[];
  contract?: import("./state").Contract;
  spent?: number;
  floor?: number;
  cycle?: number;
  hp: number;
  gold: number;
  bag: Item[];
  shield: boolean;
  net?: boolean;
  ledger?: number;
}
/** Apply healing and return actual HP recovered after capping. */
export function heal(p: Player, amount: number) {
  const before = p.hp;
  p.hp = Math.min(maxHP, p.hp + amount);
  return p.hp - before;
}
/** Apply damage once, consuming a pending shield and then a feather if lethal. */
export function harm(p: Player, amount: number) {
  if (amount > 0 && p.shield) {
    amount = Math.max(0, amount - 10);
    p.shield = false;
  }
  p.hp = Math.max(0, p.hp - amount);
  const index = p.bag.indexOf("feather");
  if (!p.hp && index >= 0) {
    p.bag.splice(index, 1);
    p.hp = 25;
    return true;
  }
  return false;
}
