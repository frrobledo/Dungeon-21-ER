import { enqueue } from "./chains";
import { has, offer, relics } from "./relics";
import { floors } from "../content/floors";
import { catalog, items, type Item } from "../content/items";
import type { Option } from "../content/events";
import { earn, encounter } from "./dungeon";
import { heal, harm, maxHP, capacity } from "./inventory";
import { roll } from "./random";
import { show, type GameState } from "./state";
/** Offer a pickup and stop for replacement if the bag is full. */
export function reward(s: GameState, item: Item) {
  s.found = item;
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
  s.message = ["Jackpot"];
  if (type !== 1) {
    const g = 10 + roll(s, 16);
    earn(s, g);
    s.message.push("+" + g + " C");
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
/** Compute the final displayed and charged price for an item or full heal. */
export function price(s: GameState, item?: Item) {
  return Math.floor(
    (item ? items[item].price : 40) * (has(s, "purse") ? 0.8 : 1),
  );
}
/** Return whether the player can afford and carry a product or full heal. */
export function affordable(s: GameState, i: number) {
  return i === s.stock.length
    ? s.hp < maxHP && s.gold >= price(s)
    : !!s.stock[i] && s.bag.length < capacity && s.gold >= price(s, s.stock[i]);
}
/** Debit a purchase once and remove purchased stock. */
export function buy(s: GameState, i: number) {
  if (!affordable(s, i)) return;
  const item = s.stock[i],
    cost = price(s, item);
  s.gold -= cost;
  s.spent += cost;
  if (item) s.bag.push(...s.stock.splice(i, 1));
  else heal(s, maxHP);
  s.cursor = s.stock.length + 1;
}
/** Check payment before consuming random numbers or allowing a sacrifice. */
export function allowed(s: GameState, o: Option) {
  return (
    (o.trade !== "sell" || !!s.bag.length) &&
    (!["exchange", "altar"].includes(o.trade ?? "") ||
      (!!s.relics.length && s.contract !== "Purist")) &&
    s.gold >= (o.cost ?? 0) &&
    s.hp > (o.blood ?? 0)
  );
}
/** Settle one story choice and route its result to a receipt, fight or defeat. */
export function choose(s: GameState, o: Option) {
  if (!allowed(s, o)) return;
  if (o.trade) {
    if (o.trade === "altar") {
      s.exchangeKind = "altar";
      show(s, "exchange");
    } else show(s, o.trade);
    return;
  }
  const cost = o.cost ?? 0,
    blood = o.blood ?? 0;
  s.spent += cost;
  s.gold -= cost;
  s.hp -= blood;
  const out = o.outcomes[roll(s, o.outcomes.length)];
  if (out.fight) {
    if (out.gauntlet) s.gauntlet = 2;
    s.bonusLoot = out.bonus;
    s.message = [o.label, "The House calls your bluff."];
    const pool = floors[s.floor - 1].enemies;
    encounter(s, pool[roll(s, pool.length)]);
    show(s, "ambush");
    return;
  }
  show(s, "result");
  s.message = [
    o.label,
    o.label === "Walk away"
      ? "You slip into the shadows."
      : out.gold
        ? "Chips ring on the felt."
        : out.hp
          ? "The blood price is paid."
          : out.item || out.random
            ? "A trick changes hands."
            : "The table falls silent.",
  ];
  if (out.random) reward(s, catalog[roll(s, catalog.length)]);
  if (out.gold) earn(s, out.gold);
  if (cost || out.gold) s.message.push("Chips " + ((out.gold ?? 0) - cost));
  if (out.hp) {
    const before = s.hp,
      revived = out.hp < 0 ? harm(s, -out.hp) : false;
    if (out.hp > 0) heal(s, out.hp);
    s.message.push(
      revived
        ? "Second Chance"
        : s.hp === before
          ? out.hp > 0
            ? "Already at full HP"
            : "Insurance blocked the hit"
          : "HP " + (s.hp > before ? "+" : "") + (s.hp - before),
    );
  }
  if (!s.hp) {
    show(s, "end");
    return;
  }
  if (out.item) reward(s, out.item);
}

/** Settle the selected item sale or soul exchange. Back leaves resources intact. */
export function trade(s: GameState, i: number) {
  const sell = s.screen === "sell";
  if (i === (sell ? s.bag : s.relics).length) {
    if (s.exchangeKind === "free") {
      delete s.exchangeKind;
      s.message = ["Kept your relics"];
      show(s, "result");
    } else {
      delete s.exchangeKind;
      show(s, "event");
    }
    return;
  }
  if (sell) {
    const k = s.bag.splice(i, 1)[0],
      n = Math.floor(items[k].price / 2);
    earn(s, n);
    s.message = [items[k].name, "Sold for " + n + " C"];
  } else {
    if (s.exchangeKind === "altar") {
      s.relics.splice(i, 1);
      delete s.exchangeKind;
      s.message = ["The altar accepts."];
      enqueue(s);
      enqueue(s);
      show(s, "result");
      return;
    }
    const free = s.exchangeKind === "free";
    delete s.exchangeKind;
    if (!free && s.hp <= 10) return;
    const next = offer(s, 1)[0];
    if (!free) s.hp -= 10;
    s.relics[i] = next;
    s.message = [
      free ? "Free exchange" : "Soul exchanged -10 HP",
      relics[next][0],
    ];
  }
  show(s, "result");
}
