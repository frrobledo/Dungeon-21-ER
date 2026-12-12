import { floors } from "../content/floors";
import { roll } from "./random";
import { elites, type GameState, type DungeonNode } from "./state";
export const hallRules = [
  "Natural blackjack pays 5 C.",
  "Full defense: 3 block next.",
  "Win with a Heart combo: +2 HP.",
  "Win on 21: +4 damage.",
  "Raise pays and costs twice.",
];
export const eliteRules = {
  Armored: "8 armor",
  Wealthy: "+10 HP",
  Vampiric: "Drains 3",
  Enraged: "+4 below half",
};
export const regularBoost = 4;
/** Sample available categories by weight, removing only the selected identity. */
export function routes(s: GameState): DungeonNode[] {
  const f = floors[s.floor - 1],
    [c, e, j] = f.cut;
  const rivals = [...f.enemies],
    stories = f.stories.filter(
      (id) =>
        !s.visited.includes(id) &&
        !(s.contract === "Purist" && [9, 22, 23].includes(id)),
    );
  const out: DungeonNode[] = [],
    fights: DungeonNode[] = [];
  let shop = s.gold >= (s.relics.includes("purse") ? 8 : 10) ? 100 - j : 0,
    chest = j - e;
  while (out.length < 3) {
    const event = stories.length ? e - c : 0,
      n = roll(s, c + event + shop + chest);
    if (n < c) {
      const node: DungeonNode = {
        kind: "Combat",
        id: rivals.splice(roll(s, rivals.length), 1)[0],
      };
      out.push(node);
      fights.push(node);
    } else if (n < c + event)
      out.push({
        kind: "Event",
        id: stories.splice(roll(s, stories.length), 1)[0],
      });
    else if (n < c + event + chest) {
      out.push({ kind: "Chest", id: 0 });
      chest = 0;
    } else {
      out.push({ kind: "Shop", id: 0 });
      shop = 0;
    }
  }
  if (s.floor >= 2 && fights.length && roll(s, 100) < 15)
    fights[roll(s, fights.length)].elite = elites[roll(s, 4)];
  return out;
}
