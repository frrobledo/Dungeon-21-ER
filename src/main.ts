import { waitForEvenAppBridge } from "@evenrealities/even_hub_sdk";
import { Display, listen } from "./platform/bridge";
import { Controller, type Gesture } from "./platform/input";
import { Journal, type Store } from "./platform/storage";
import { mirror } from "./ui/renderer";
import type { Page } from "./ui/screens";
const canvas = document.querySelector("canvas")!,
  status = document.querySelector("output")!;
const browser: Store = {
  async getLocalStorage(k) {
    return localStorage.getItem(k) ?? "";
  },
  async setLocalStorage(k, v) {
    localStorage.setItem(k, v);
    return true;
  },
};
/** Connect the phone and wearable, or opt into isolated browser preview storage. */
async function boot() {
  const preview = new URLSearchParams(location.search).has("preview");
  const bridge = preview ? undefined : await waitForEvenAppBridge();
  const display = bridge && new Display(bridge);
  let active = true,
    queue = Promise.resolve(),
    generation = 0,
    failed = false;
  const controller = new Controller(
    new Journal(bridge ?? browser),
    () => crypto.getRandomValues(new Uint32Array(1))[0],
    async () => {
      if (bridge) {
        await bridge.shutDownPageContainer(0);
        active = false;
      } else location.reload();
    },
  );
  /** Mirror a committed page and wait for sequential Bluetooth updates. */
  async function draw(page: Page, force = false) {
    mirror(canvas, page);
    await display?.render(page, force);
    status.value = preview ? "Browser preview" : "Even Hub connected";
  }
  /** Discard stale gestures on suspension. Recover before accepting more input. */
  function send(g?: Gesture) {
    const stamp = generation;
    queue = queue
      .then(async () => {
        if (!active || stamp !== generation) return;
        if (failed || !g) await controller.load();
        else await controller.input(g);
        if (active && generation === stamp)
          await draw(controller.view(), failed || !g);
        failed = false;
      })
      .catch(async (error) => {
        generation++;
        failed = true;
        const page = {
          lines: ["Connection or save error", "Tap to reload last checkpoint"],
        };
        mirror(canvas, page);
        status.value = String(error);
        try {
          await display?.render(page, true);
        } catch {
          /* Retry on next input or reconnect. */
        }
      });
  }
  if (bridge)
    listen(bridge, send, (on) => {
      generation++;
      active = on;
      if (on) send();
    });
  document
    .querySelectorAll<HTMLButtonElement>("button")
    .forEach(
      (button) => (button.onclick = () => send(button.value as Gesture)),
    );
  document.onkeydown = (e) => {
    const g: Record<string, Gesture> = {
      ArrowUp: "Up",
      ArrowDown: "Down",
      Enter: "Tap",
      Escape: "Double",
    };
    if (g[e.key]) {
      e.preventDefault();
      if (!e.repeat) send(g[e.key]);
    }
  };
  send();
}
void boot().catch((error) => {
  status.value = String(error);
});
