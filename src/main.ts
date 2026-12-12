import { InputGate, nativeCall } from "./platform/recovery";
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
  const gate = new InputGate();
  const storage: Store = bridge
    ? {
        getLocalStorage: (key) => nativeCall(bridge.getLocalStorage(key)),
        setLocalStorage: (key, value) =>
          nativeCall(bridge.setLocalStorage(key, value)),
      }
    : browser;
  let queue = Promise.resolve(),
    failed = false;
  const controller = new Controller(
    new Journal(storage),
    () => crypto.getRandomValues(new Uint32Array(1))[0],
    async () => {
      if (bridge) {
        await nativeCall(bridge.shutDownPageContainer(0));
        gate.close();
      } else location.reload();
    },
  );
  /** Mirror a committed page and wait for sequential Bluetooth updates. */
  async function draw(page: Page, force = false) {
    mirror(canvas, page);
    await display?.render(page, force);
    status.value = preview ? "Browser preview" : "Even Hub connected";
  }
  let timer: ReturnType<typeof setTimeout> | undefined,
    frame = 0,
    rendering = false;
  /** Discard stale gestures on suspension. Recover before accepting more input. */
  function send(g?: Gesture, automatic = false) {
    const seen = frame;
    const accepted = gate.accept(g);
    if (!accepted) return;
    const { stamp, gesture } = accepted;
    if (
      gesture &&
      gesture !== "Double" &&
      !failed &&
      (rendering || controller.revealing)
    )
      return;
    queue = queue
      .then(async () => {
        if (stamp !== gate.generation) return;
        if (gesture && gesture !== "Double" && seen !== frame) return;
        clearTimeout(timer);
        rendering = true;
        if (automatic) await controller.tick();
        else if (failed || !gesture) await controller.load();
        else await controller.input(gesture);
        if (gate.generation === stamp)
          await draw(controller.view(), failed || !gesture);
        rendering = false;
        frame++;
        failed = false;
        if (stamp === gate.generation && controller.revealing)
          timer = setTimeout(() => send(undefined, true), 350);
      })
      .catch(async (error) => {
        if (stamp !== gate.generation) return;
        rendering = false;
        gate.generation++;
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
      clearTimeout(timer);
      rendering = false;
      if (gate.lifecycle(on)) send();
    });
  document.querySelectorAll<HTMLButtonElement>("button").forEach(
    (button) =>
      (button.onclick = () => {
        button.blur();
        send(button.value as Gesture);
      }),
  );
  document.onkeydown = (e) => {
    const g: Record<string, Gesture> = {
      ArrowUp: "Up",
      ArrowLeft: "Up",
      ArrowRight: "Down",
      " ": "Tap",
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
