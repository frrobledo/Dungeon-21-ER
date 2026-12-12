/** Visual regression gallery. Run npm run dev and open /scripts/gallery.html?preview or point the simulator to /scripts/gallery.html. */
import { start, encounter } from "../src/engine/dungeon";
import { page, overlay, type Page } from "../src/ui/screens";
import { summary } from "../src/ui/summary";
import { mirror } from "../src/ui/renderer";
import { Display, listen } from "../src/platform/bridge";
import { waitForEvenAppBridge } from "@evenrealities/even_hub_sdk";
import { relics, type Relic } from "../src/engine/relics";
import { actions } from "../src/engine/actions";
/** Create independent pages without writing any run to storage. */
export function gallery(): Page[] {
  const s = start(47),
    candidates = Object.keys(relics) as Relic[],
    pages: Page[] = [];
  s.floor = 5;
  s.gold = 1120;
  s.hp = 109;
  s.shield = true;
  s.net = true;
  s.bag = ["queen", "ace", "fake", "feather"];
  s.relics = ["sleeve", "deck", "high", "seal", "club"];
  s.stock = ["large", "switch", "fake"];
  s.loot = "elixir";
  s.candidate = "debt";
  s.message = ["Atk 20 vs Atk 19", "You -10 Foe -25"];
  s.event = 23;
  s.offers = ["casualty", "debt", "undertaker"];
  encounter(s, 23, "Vampiric");
  const c = s.combat!;
  s.screen = "fight";
  c.hand = [26, 27, 28, 29, 30];
  c.wild = 4;
  c.forged = true;
  c.bet = "open";
  s.cursor = 1;
  pages.push(page(s), {
    lines: ["G2 glyphs", "10♥ J♠ A♦ 9♣", "10H JS AD 9C", "━━━━────"],
  });
  for (const screen of [
    "shop",
    "replace",
    "bag",
    "sell",
    "reward",
    "exchange",
    "swap",
    "bet",
    "pit",
    "event",
    "encounter",
    "ambush",
    "reveal",
    "round",
    "result",
    "retire",
  ] as const) {
    s.screen = screen;
    s.cursor = 0;
    pages.push(page(s));
  }
  s.screen = "paths";
  s.paths = [
    { kind: "Combat", id: 23, elite: "Vampiric" },
    { kind: "Event", id: 24 },
    { kind: "Shop", id: 0 },
  ];
  pages.push(page(s));
  for (const key of candidates) {
    s.screen = "reward";
    s.offers = [key, "debt", "glass"];
    pages.push(page(s));
  }
  for (let i = 1; i <= 5; i++) {
    s.floor = i;
    s.screen = "intro";
    pages.push(page(s));
    for (let id = i * 5 - 5; id < i * 5; id++) {
      encounter(s, id);
      pages.push(page(s));
      s.screen = "fight";
      pages.push(page(s));
    }
  }
  for (const mode of [
    "home",
    "mode",
    "daily",
    "contract",
    "guide",
    "help",
    "confirm",
    "pause",
  ] as const)
    pages.push(overlay(mode, 0, s));
  s.won = true;
  pages.push(...summary(s));
  s.screen = "shop";
  s.cursor = actions(s).length - 1;
  pages.push(page(s));
  return pages;
}
/** Render the whole browser gallery or step through one framebuffer per gesture. */
async function run() {
  const pages = gallery(),
    status = document.querySelector("p")!;
  if (location.search.includes("preview")) {
    for (const p of pages) {
      const canvas = document.createElement("canvas");
      canvas.width = 576;
      canvas.height = 288;
      document.body.append(canvas);
      mirror(canvas, p);
    }
    status.textContent = pages.length + " pages";
    return;
  }
  const bridge = await waitForEvenAppBridge(),
    d = new Display(bridge);
  let index = 0,
    queue = Promise.resolve();
  await d.render(pages[0]);
  listen(
    bridge,
    (g) => {
      queue = queue.then(async () => {
        index = (index + (g === "Up" ? -1 : 1) + pages.length) % pages.length;
        await d.render(pages[index]);
      });
    },
    () => {},
  );
  if (location.search.includes("sweep")) {
    for (const [j, p] of pages.entries()) {
      await d.render(p);
      console.log("Gallery", j);
    }
  }
}
void run();
