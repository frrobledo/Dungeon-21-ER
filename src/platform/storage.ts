/** Minimal string store shared by Even App and the explicit browser preview. */
export interface Store {
  /** Return the string at key, or an empty string for a missing key. */
  getLocalStorage(key: string): Promise<string>;
  /** Persist value under key and report success. */
  setLocalStorage(key: string, value: string): Promise<boolean>;
}
/** A versioned snapshot of a single run, independent of the display. */
export interface SaveGame<T> {
  version: 1 | 2 | 3;
  revision: number;
  state: T;
  checksum: number;
}
const slots = ["dungeon21.save.a", "dungeon21.save.b"];
/** Hash a serialized snapshot to detect incomplete or corrupted writes. */
function hash(data: string) {
  let h = 2166136261;
  for (let i = 0; i < data.length; i++)
    h = Math.imul(h ^ data.charCodeAt(i), 16777619);
  return h >>> 0;
}
/** Decode a slot and return only intact saves of the supported version. */
function decode<T>(raw: string): SaveGame<T> | undefined {
  if (!raw) return;
  try {
    const { version, revision, state, checksum } = JSON.parse(raw);
    if (
      (version === 1 || version === 2 || version === 3) &&
      Number.isSafeInteger(revision) &&
      revision > 0 &&
      state &&
      checksum === hash(JSON.stringify({ version, revision, state }))
    )
      return { version, revision, state, checksum };
  } catch {
    /* A torn slot must not hide its valid sibling. */
  }
}
/** Alternate writes between two slots, retaining the last confirmed revision. */
export class Journal<T> {
  private revision = 0;
  private tail = Promise.resolve();
  /** Bind a phone store without writing any data. */
  constructor(private store: Store) {}
  /** Read both slots after pending writes and return the newest valid state. */
  async load() {
    await this.tail;
    const data = await Promise.all(
      slots.map((key) => this.store.getLocalStorage(key)),
    );
    const best = data
      .map(decode<T>)
      .filter((v) => v !== undefined)
      .sort((a, b) => b.revision - a.revision)[0];
    if (!best && data.some(Boolean)) throw Error("Unreadable save");
    this.revision = best?.revision ?? 0;
    return best?.state;
  }
  /** Queue a frozen copy of state and resolve only after read-back verification. */
  save(state: T) {
    const frozen = JSON.stringify(state);
    const task = this.tail.then(async () => {
      const revision = this.revision + 1;
      const body = { version: 3, revision, state: JSON.parse(frozen) };
      const value = JSON.stringify({
        ...body,
        checksum: hash(JSON.stringify(body)),
      });
      const key = slots[(revision - 1) % 2];
      if (
        !(await this.store.setLocalStorage(key, value)) ||
        (await this.store.getLocalStorage(key)) !== value
      )
        throw Error("Save failed");
      this.revision = revision;
    });
    this.tail = task.catch(() => {});
    return task;
  }
}
