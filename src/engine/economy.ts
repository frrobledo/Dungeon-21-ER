import { floors } from "../content/floors";
import { catalog, items, type Item } from "../content/items";
import type { Option } from "../content/events";
import { earn, encounter } from "./dungeon";
import { heal, harm, maxHP, capacity } from "./inventory";
import { roll } from "./random";
import { show, type GameState } from "./state";
/** Offer a pickup and stop for replacement if the bag is full. */
function reward(s: GameState, item: Item) {
  s.message.push("Found " + items[item].name);
  if (s.bag.length === capacity) {
    s.loot = item;
    show(s, "replace");
  } else s.bag.push(item);
}
/** Generate and immediately commit gold, a collectible, or both. */
export function chest(s: GameState) {
  const type = roll(s, 3);
  show(s, "result");
  s.message = ["Treasure chest"];
  if (type !== 1) {
    const g = 10 + roll(s, 16);
    earn(s, g);
    s.message.push("+" + g + " G");
  }
  if (type !== 0) reward(s, catalog[roll(s, catalog.length)]);
}
/** Draw three distinct products without replacement. */
export function shop(s: GameState) {
  const pool = [...catalog];
  s.stock = Array.from(
    { length: 3 },
    () => pool.splice(roll(s, pool.length), 1)[0],
  );
  show(s, "shop");
}
/** Return whether the player can afford and carry a product or full heal. */
export function affordable(s: GameState, i: number) {
  return i === s.stock.length
    ? s.hp < maxHP && s.gold >= 40
    : !!s.stock[i] &&
        s.bag.length < capacity &&
        s.gold >= items[s.stock[i]].price;
}
/** Debit a purchase once and remove purchased stock. */
export function buy(s: GameState, i: number) {
  if (!affordable(s, i)) return;
  const item = s.stock[i],
    cost = item ? items[item].price : 40;
  s.gold -= cost;
  s.spent += cost;
  if (item) s.bag.push(...s.stock.splice(i, 1));
  else heal(s, maxHP);
  s.cursor = s.stock.length + 1;
}
/** Check payment before consuming random numbers or allowing a sacrifice. */
export function allowed(s: GameState, o: Option) {
  return s.gold >= (o.cost ?? 0) && s.hp > (o.blood ?? 0);
}
/** Settle one story choice and route its result to a receipt, fight or defeat. */
export function choose(s: GameState, o: Option) {
  if (!allowed(s, o)) return;
  const cost = o.cost ?? 0,
    blood = o.blood ?? 0;
  s.spent += cost;
  s.gold -= cost;
  s.hp -= blood;
  const out = o.outcomes[roll(s, o.outcomes.length)];
  if (out.fight) {
    s.message = [
      o.label,
      o.label === "Light the lantern"
        ? "The light draws a hunter."
        : "Something blocks your path.",
    ];
    const pool = floors[s.floor - 1].enemies;
    encounter(s, pool[roll(s, pool.length)]);
    show(s, "ambush");
    return;
  }
  show(s, "result");
  s.message = [o.label];
  if (o.label === "Light the lantern")
    s.message.push("Warm light closes your wounds.");
  if (out.gold) earn(s, out.gold);
  if (cost || out.gold) s.message.push("Gold " + ((out.gold ?? 0) - cost));
  if (out.hp) {
    const before = s.hp,
      revived = out.hp < 0 ? harm(s, -out.hp) : false;
    if (out.hp > 0) heal(s, out.hp);
    s.message.push(
      revived
        ? "Revived by feather"
        : s.hp === before
          ? out.hp > 0
            ? "Already at full HP"
            : "Shield blocked the hit"
          : "HP " + (s.hp > before ? "+" : "") + (s.hp - before),
    );
  }
  if (!s.hp) {
    show(s, "end");
    return;
  }
  if (out.item) reward(s, out.item);
}
