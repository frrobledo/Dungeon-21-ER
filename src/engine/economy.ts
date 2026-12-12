import { pay } from "./services";
import { actions } from "./actions";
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
/** Draw from two curated groups and an unrestricted remaining pool. */
export function shop(s: GameState, refresh = false) {
  const pool = catalog.filter(
    (k) =>
      !(refresh && ["feather", "large"].includes(k)) &&
      !(s.contract === "Clean Hands" && k === "fake"),
  );
  const groups = [
    ["small", "large", "feather", "net", "shield", "elixir"],
    ["dice", "switch", "wild", "ace", "cut", "queen", "ball", "coin"],
    pool,
  ];
  s.stock = [];
  for (const group of groups) {
    const available = pool.filter(
      (k) => group.includes(k) && !s.stock.includes(k),
    );
    s.stock.push(available[roll(s, available.length)]);
  }
  if (!refresh && !s.stock.some((k) => price(s, k) <= s.gold))
    s.stock[1] = "ball";
  s.refreshed = refresh;
  show(s, "shop");
}
/** Compute the final displayed and charged price for an item or full heal. */
export function price(s: GameState, item?: Item) {
  return Math.floor(
    (item ? items[item].price : 40) * (has(s, "purse") ? 0.8 : 1),
  );
}
/** Return a precise disabled reason for the selected command. */
export function shopReason(s: GameState, i: number) {
  const command = actions(s)[i];
  if (command === "Leave") return "";
  if (command === "Heal" && s.hp === maxHP) return "Full HP";
  const need = (command === "Refresh" ? 40 : price(s, s.stock[i])) - s.gold;
  return need > 0 ? "Need " + need + " more C" : "";
}
/** Check purchase funds without excluding possible replacements. */
export function affordable(s: GameState, i: number) {
  return i >= 0 && i < actions(s).length - 1 && !shopReason(s, i);
}
/** Hold full-bag orders until confirmation and charge exactly once. */
export function buy(s: GameState, i: number, swap?: number) {
  if (!affordable(s, i)) return;
  if (actions(s)[i] === "Refresh") {
    pay(s, 40);
    shop(s, true);
    return;
  }
  const item = s.stock[i];
  if (item && s.bag.length === capacity && swap === undefined) {
    s.purchase = i;
    s.loot = item;
    show(s, "replace");
    return;
  }
  pay(s, price(s, item));
  if (item) {
    s.stock.splice(i, 1);
    if (swap === undefined) s.bag.push(item);
    else s.bag[swap] = item;
  } else heal(s, maxHP);
  show(s, "shop");
  s.cursor = actions(s).length - 1;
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
/** Paid guaranteed items or recovery count as purchases. Wagers and tolls do not. */
function outcomePurchase(o: Option) {
  return (
    !!o.cost && o.outcomes.every((x) => x.item || x.random || (x.hp ?? 0) > 0)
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
  if (outcomePurchase(o)) pay(s, cost);
  else {
    s.spent += cost;
    s.gold -= cost;
  }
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
