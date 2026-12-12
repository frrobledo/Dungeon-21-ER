/** Aggregate committed encounters in memory for npm run balance. */
import { hand as evaluate } from "../src/engine/poker";
import { monsters } from "../src/content/monsters";
import type { GameState } from "../src/engine/state";
/** Return a fresh per-cohort tracker. Observe after settlement, before recovery advances the screen. */
export function metrics() {
  const foes = monsters.map(({ name }) => ({
    name,
    fights: 0,
    deaths: 0,
    rounds: 0,
    loss: 0,
  }));
  let spikes = 0,
    hands = 0,
    mutual = 0,
    winningMutual = 0,
    duplicates = 0,
    emptyShop = 0;
  return {
    /** Check generated forks before consuming all three choices. */
    paths(s: GameState) {
      duplicates += Number(
        new Set(s.paths.map((p) => p.kind + p.id)).size !== 3,
      );
      emptyShop += Number(!s.gold && s.paths.some((p) => p.kind === "Shop"));
    },
    /** Record one settled hand with its actual damage before victory recovery. */
    hand(s: GameState, loss: number) {
      const c = s.combat!,
        f = foes[c.id];
      f.rounds++;
      hands++;
      f.loss += loss;
      spikes += Number(loss >= 30);
      if (!s.hp || !c.hp) {
        f.fights++;
        f.deaths += Number(!s.hp);
        mutual += Number(!s.hp && !c.hp);
        if (
          !s.hp &&
          !c.hp &&
          c.playerAttack &&
          (evaluate(c).total > c.final! || c.final! > 21)
        )
          winningMutual++;
      }
    },
    /** Produce serializable counters and per-rival totals. */
    report() {
      return {
        spikePct: (100 * spikes) / hands,
        mutual,
        winningMutual,
        duplicates,
        emptyShop,
        foes,
      };
    },
  };
}
