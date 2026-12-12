# Resume a run

The controller passes a complete state to `await journal.save(state)` before displaying a committed action. A new controller calls `await journal.load()`. The journal in `src/platform/storage.ts` needs only the two Even App string storage methods. Alternating slots carry a revision and a checksum for corruption detection. A failed write never advances the local revision. If both copies are unreadable the loader refuses to silently replace them.

Run `npm test -- storage` to simulate a process restart, an interrupted write and a retry. The saved deck uses integer card IDs and the random stream travels with it. Saves belong to this phone and may disappear when clearing app data.
