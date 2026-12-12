# The House Reborn balance study

Run `npm run balance` on Node 26 for 10,000 starts per strategy, or `POLICY=Adaptive RUNS=200 npm run balance` for a smoke test. Each cohort uses the same unsigned `Math.imul(run, 0x9e3779b1)` seed sequence. Changes to path generation or decisions change subsequent draws. These are deterministic policy comparisons, not human estimates of difficulty.

## Standard, version 3.0.0

| Strategy | Won | Rounds losing 30+ HP | Mean selections on a win | Estimated winning minutes | Mean chips left |
|---|---:|---:|---:|---:|---:|
| Adaptive | 33.45% | 1.88% | 345.97 | 26.89 | 277.83 |
| Careful | 39.04% | 1.27% | 377.22 | 29.41 | 299.37 |
| Aggressive | 0.00% | 0.54% | — | — | 83.04 |
| Conservative | 0.53% | 2.39% | 407.75 | 31.09 | 166.51 |
| Avoidance | 15.33% | 3.01% | 318.90 | 24.00 | 193.41 |

Across 50,000 expeditions the study found zero duplicate forks, Cashiers offered at zero chips, stalled runs, invalid resource states or strictly winning attack double deaths. Adaptive lost 1,140 of 6,554 encounters with the Ace (17.39%) and 868 of 4,213 encounters with The House (20.60%). The spike gate applies to Adaptive. Avoidance exceeded 2.5% and Aggressive never won. A combat-heavy strategy drawing to 19 without defending remains punishing.

The model counts four seconds per choice, one second per shortest circular swipe and 350 ms per dealer step. It excludes Bluetooth, reading delays and setup. No reveal selections are required. Compared with 478 selections in the previous 2,000-start playtest, a successful Adaptive run used about 28% fewer. This falls slightly short of 30%. The original policies predate the new shop, route and wager choices. The two averages reflect different game rules.

Adaptive prioritizes useful shops, treasure and events, chooses lower-risk rivals, uses consumables, raises at 19+ and defends exposed hands. Careful also guards uncombined 17–19 against a high attacking card. Conservative takes the first path and draws toward 15. Avoidance prioritizes peaceful routes. See scripts/policies.ts. The tracker measures actual damage before recovery. The historical baseline in the overhaul ledger measured net HP changes.

## Controlled variants

Run the following separately from the fast tests.

```sh
STUDY=1 RUNS=1000 npm test -- scripts/experiments.test.ts --disableConsoleIntercept
STUDY=1 FILTER=core RUNS=10000 npm test -- scripts/experiments.test.ts --disableConsoleIntercept
STUDY=1 FILTER=outliers RUNS=10000 npm test -- scripts/experiments.test.ts --disableConsoleIntercept
```

The core 10,000-seed cohorts used identical starting seeds. Skipping late recovery reduced wins to 31.34%. Refreshing unhelpful stock raised wins to 34.37% (+0.92 points), below the two-point disable threshold. Doubling down on eligible hands at 11 or below produced 35.99%. Quick Run won 69.78% with 9.18 estimated minutes per win.

The wider sweep covers all 26 starting relics, four paired builds, all 25 enemies and four elites. Each forced encounter starts with a House Drink, no relics and fixed hall-specific HP and chips. Ratings rank regular opponents by mean damage within the hall, with the two middle ranks grouped together. Very close results are treated as approximate. Production reward coefficients stay independent. The Collector is avoided by Adaptive on ordinary distinct forks. In isolated testing it killed 34.3% before the cap adjustment and 31.3% afterward with 366 chips and 84 HP. This is a stress case without a normal late build. Its bonus now caps at 8, gaining 2 per 50 chips. Regular enemies gain 4 HP from II onward after calibrating the initial +3 trial.

### Relic outliers

The larger follow-up forced a relic from the very first hand, including before any regular victory. The five-slot limit still applies. These builds change future draft options and random consumption. They measure early access and synergy as well as direct power.

| Starter | Win rate | Change vs Adaptive |
|---|---:|---:|
| The Cheat | 48.19% | +14.74 pp |
| Glass Heart | 43.66% | +10.21 pp |
| Broken Roulette | 43.54% | +10.09 pp |
| Royal Seal | 39.35% | +5.90 pp |

The Cheat and Roulette eliminate bust exposure repeatedly. Combined rescue counts rose from 1.03 per baseline run to 6.63 with The Cheat and 2.91 with Roulette. Glass Heart is active again after every chief recovery and shortened winning runs to 24.92 modeled minutes. The requested effects are retained for this release. Track early draft preference and the frequency of these effects in human play. No persistent telemetry is collected.
