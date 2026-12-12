# Resume a run

The controller passes a complete state to `await journal.save(state)` before displaying a committed action. A new controller calls `await journal.load()`. The journal in `src/platform/storage.ts` needs only the two Even App string storage methods. Alternating slots carry a revision and a checksum for corruption detection. A failed write never advances the local revision. If both copies are unreadable the loader refuses to silently replace them.

Run `npm test -- storage` to simulate a process restart, an interrupted write and a retry. The saved deck uses integer card IDs and the random stream travels with it. Saves belong to this phone and may disappear when clearing app data.

## Casino migration
Journal writes version 2 envelopes and accepts checksummed version 1 or 2. In src/platform/migration.ts, `migrate(s)` initializes missing relics and offers, maps old events into the current hall, and keeps active encounters on their classic profiles. A previously won run remains complete. No new random draws occur on load. The next committed action writes the upgrade using the normal alternating slots. Test with `npm test -- storage casino`.

## The House Reborn

Version 3 writes accept checksummed envelopes 1, 2 and 3. In src/platform/migration.ts, `migrate(s)` preserves existing paths, offers and cards and initializes Standard with partial statistics. A saved fight keeps historical combat rules until the next opponent. The same envelope carries the Daily attempt date, pending order, reward queue, wager and reveal state. Only the Daily marker is copied into unrelated new runs. Test with `npm test -- storage modes casino overhaul`.
