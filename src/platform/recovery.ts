import type { Gesture } from "./input";
/** Discard queued input at suspension and safely recover if the host misses resume. */
export class InputGate {
  generation = 0;
  private suspended = false;
  private closed = false;
  /** Invalidate pending gestures and request a full refresh on re-entry. */
  lifecycle(on: boolean) {
    this.generation++;
    this.suspended = !on;
    return on && !this.closed;
  }
  /** Prevent gestures queued during an explicit exit from reopening the plugin. */
  close() {
    this.closed = true;
    this.generation++;
  }
  /** Consume the first post-suspension gesture as refresh, never as a game action. */
  accept(g?: Gesture) {
    if (this.closed) return;
    if (this.suspended) {
      this.lifecycle(true);
      g = undefined;
    }
    return { stamp: this.generation, gesture: g };
  }
}
/** Bound each native request so a missing bridge response cannot block later gestures. */
export async function nativeCall<T>(request: Promise<T>) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      request,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(Error("Even Hub timed out")), 8000);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}
