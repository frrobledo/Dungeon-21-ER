# Five-hall balance study

Run `npm run balance` on Node 26 for 10,000 expeditions per policy or `RUNS=200 npm run balance` for a quick check. scripts/balance.test.ts replays the same starting seeds through the production reducer. The terminal prints progress and a JSON summary per policy. Checks reject stalled runs, negative resources, excess HP, inventory overflow and duplicate relics.

| Policy | Cleared I / II / III / IV / V | Win | Mean minutes | Winning minutes | Mean chips left |
|---|---|---:|---:|---:|---:|
| Aggressive | 4552 / 470 / 27 / 0 / 0 | 0% | 8.42 | — | 80.44 |
| Conservative | 8057 / 4116 / 1795 / 364 / 33 | 0.33% | 14.24 | 40.53 | 150.84 |
| Adaptive | 9312 / 8375 / 7269 / 5003 / 3077 | 30.77% | 25.78 | 34.42 | 320.89 |
| Avoidance | 8893 / 7117 / 5513 / 3304 / 1449 | 14.49% | 19.01 | 30.71 | 218.60 |

The timing model assigns four seconds per choice plus one second per swipe, including losses in the overall mean. Device latency and actual human reading speed remain unmeasured.

The strategies in scripts/policies.ts vary several decisions at once. Aggressive seeks fights, draws toward 19 and never defends. Conservative takes the first path and draws toward 15. Avoidance favors noncombat paths. Adaptive prioritizes affordable supplies and easier rivals, drafts defensive relics, raises on strong hands and responds to Guard and Death Mark. It typically attacks from 17 and defends exposed 15–16 hands. It uses only information available on screen.

Early adaptive trials with more draws fell short of the target. Testing defensive decisions brought the adaptive results within the requested ranges while retaining 120 HP, 12 recovery and the published hall weights. The aggressive policy never cleared the fourth hall. Adaptive deaths peaked in the fourth hall (2,266), and the average final chip balance suggests room to improve spending incentives. These simulations do not isolate the effect of any single choice.
