import { dailySeed, endless } from "../engine/modes";
import { contracts, type Mode } from "../engine/state";
import { summary, canContinue } from "../ui/summary";
import { positions } from "../engine/actions";
import { migrate } from "./migration";
import { guide } from "../ui/guide";
import { start } from "../engine/dungeon";
import { act, count } from "../engine/game";
import type { GameState } from "../engine/state";
import { menu, help, overlay, type Overlay } from "../ui/screens";
import type { Journal } from "./storage";
export type Gesture = "Up" | "Down" | "Tap" | "Double";
/** Keep transient menus separate from the durable run. */
export class Controller {
  mode: Overlay = "home";
  index = 0;
  run?: GameState;
  private selected: Mode = "Standard";
  private panel = 0;
  private origin: Overlay = "home";
  /** Bind storage, a seed generator and the explicit host close operation. */
  constructor(
    private journal: Journal<GameState>,
    private seed: () => number,
    private close: () => Promise<void>,
    private today = () => new Date().toISOString().slice(0, 10),
  ) {}
  /** Restore the latest checkpoint without replaying a selection. */
  async load() {
    this.run = await this.journal.load();
    if (this.run) migrate(this.run);
    if (!this.run) this.set("home");
  }
  /** Build the current display from durable and transient state. */
  view() {
    if (this.mode === "play" && this.run?.screen === "end")
      return summary(this.run)[this.panel];
    const page = overlay(this.mode, this.index, this.run);
    if (this.mode === "mode" && this.run?.daily === this.today()) {
      page.lines[3] = page.lines[3].replace("Daily", "Daily (played)");
      if (this.index === 2) page.lines[5] = "Next attempt at UTC midnight.";
    }
    return page;
  }
  /** Open a transient panel with its first option selected. */
  private set(mode: Overlay) {
    this.mode = mode;
    this.index = 0;
  }
  /** Publish changes only after the journal has confirmed the new copy. */
  private async commit(next: GameState) {
    await this.journal.save(next);
    this.run = next;
  }
  /** True while an automatic dealer step is due, excluding every overlay. */
  get revealing() {
    return this.mode === "play" && this.run?.screen === "reveal";
  }
  /** Persist one automatic reveal or settlement. Ignore stale callbacks after pause. */
  async tick() {
    if (!this.revealing) return;
    const next = structuredClone(this.run!);
    act(next, { type: "select", index: 0 });
    await this.commit(next);
  }
  /** Process one gesture. The caller serializes input and display operations. */
  async input(g: Gesture) {
    if (this.revealing && g !== "Double") return;
    const s = this.run,
      delta = g === "Up" ? -1 : g === "Down" ? 1 : 0;
    if (this.mode === "play" && s) {
      if (s.screen === "end") {
        const pages = summary(s);
        if (g === "Double") this.set("home");
        else if (delta)
          this.panel = (this.panel + delta + pages.length) % pages.length;
        else if (canContinue(s) && this.panel === 2) {
          const next = structuredClone(s);
          endless(next);
          await this.commit(next);
          this.panel = 0;
        } else if (++this.panel >= pages.length) {
          this.panel = 0;
          this.set("home");
        }
        return;
      }
      const n = count(s),
        size = positions(s);
      const next = structuredClone(s);
      if (delta) next.cursor = (s.cursor + size + delta) % size;
      else if (
        g === "Double" &&
        ["bag", "sell", "exchange", "bet", "swap"].includes(s.screen)
      )
        act(next, { type: "select", index: n - 1 });
      else if (g === "Double" || s.cursor === n) {
        // Each earlier action was saved before display. Pause only changes the overlay.
        this.set("pause");
        return;
      } else act(next, { type: "select", index: s.cursor });
      await this.commit(next);
      return;
    }
    if (this.mode === "guide") {
      const n = guide(s!).length;
      if (g === "Double" || (!delta && this.index === n - 1)) this.set("pause");
      else this.index = (this.index + (delta || 1) + n) % n;
      return;
    }
    if (this.mode === "help") {
      this.index += delta || 1;
      if (g === "Double" || this.index < 0 || this.index >= help.length)
        this.set(this.origin);
      return;
    }
    const actions = menu(this.mode, s);
    if (delta) {
      this.index = (this.index + actions.length + delta) % actions.length;
      return;
    }
    if (g === "Double") {
      this.set(this.mode === "pause" ? "play" : "home");
      return;
    }
    if (this.mode === "contract" || actions[this.index] === "Start Daily") {
      const daily = this.selected === "Daily",
        day = this.today();
      if (daily && s?.daily === day) {
        this.set("mode");
        return;
      }
      const run = start(
        daily ? dailySeed(day) : this.seed(),
        this.selected,
        daily ? "None" : contracts[this.index],
      );
      run.daily = daily ? day : s?.daily;
      await this.commit(run);
      this.panel = 0;
      this.set("play");
      return;
    }
    switch (actions[this.index]) {
      case "New Run":
        this.set(s && s.screen !== "end" ? "confirm" : "mode");
        return;
      case "Abandon Run":
        this.set("mode");
        return;
      case "Standard":
      case "Quick":
      case "Daily":
        this.selected = actions[this.index] as Mode;
        if (this.selected === "Daily" && s?.daily === this.today()) return;
        this.set(this.selected === "Daily" ? "daily" : "contract");
        return;
      case "Resume":
      case "Continue":
        this.set("play");
        return;
      case "Rules & Relics":
        this.set("guide");
        return;
      case "How to Play":
        this.origin = this.mode;
        this.set("help");
        return;
      case "Exit":
      case "Save & Exit":
        if (s) await this.commit(s);
        this.set("home");
        await this.close();
        return;
      default:
        this.set("home");
    }
  }
}
