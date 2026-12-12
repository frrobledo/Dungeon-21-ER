# Balance study

Run `npm run balance` with Node 26. The progress bar and JSON reports come from `scripts/balance.test.ts`. For a quick check use `RUNS=200 npm run balance`. All strategies replay the same 10,000 starting seeds via the production reducer. The script aborts on a stalled expedition, negative resources, excess HP or inventory overflow.

## Baseline

| Policy | Cleared I / II / III | Deaths I / II / III | Win | Minutes | Seconds per fight | Rounds per fight | Forced combat paths |
|---|---|---|---:|---:|---:|---:|---:|
| Aggressive | 7904 / 1668 / 17 | 2096 / 6236 / 1651 | 0.17% | 7.02 | 38.87 | 3.68 | 27.29% |
| Conservative | 8921 / 5068 / 1037 | 1079 / 3853 / 4031 | 10.37% | 8.50 | 39.43 | 3.77 | 30.56% |
| Adaptive | 9471 / 7682 / 3860 | 529 / 1789 / 3822 | 38.60% | 10.12 | 46.16 | 4.01 | 32.29% |
| Avoidance | 9746 / 8694 / 5386 | 254 / 1052 / 3308 | 53.86% | 9.46 | 51.96 | 4.30 | 33.12% |

Times estimate four seconds per choice plus one second per swipe, including losses. Real players and Bluetooth latency need device testing. Forced paths count decisions where all three routes are Combat.

| Mean per expedition | Attacks | Defenses | Gold earned | Spent | Left |
|---|---:|---:|---:|---:|---:|
| Aggressive | 16.86 | 0 | 149.57 | 2.70 | 146.87 |
| Conservative | 24.25 | 9.10 | 217.97 | 27.25 | 190.72 |
| Adaptive | 24.29 | 2.96 | 278.38 | 79.39 | 198.99 |
| Avoidance | 20.84 | 2.63 | 288.37 | 78.00 | 210.37 |

The aggressive bot seeks combat, hits to 19 and never defends. It rarely reaches shops. Conservative follows the first path and hits to 15. Adaptive values chests and funded shops, draws to 17 or 18 depending on intent, and favors safe events without health costs. Avoidance also seeks options without combat even at a cost. These comparisons vary several behaviors together. They do not measure attacking in isolation.

Later floors skew monster HP toward the top of each published range using `u ** (1 / floor)`. Seven stories include risk even when declining the offered reward. The estimates still favor avoiding combat. Playtest shop availability and excess gold before changing the specified prices or rewards.

## Variants

An extra 10,000 adaptive runs with 3 HP restored to both defenders won 38.64%. Mutual defense was rare at 0.12 rounds per run. Keep zero recovery. This result cannot rule out intentional stalling.

Each remaining experiment automatically discards one item type from the adaptive player's bag, including purchased copies. These reflect inventory and decision changes as well as direct item effects.

| Discarded item | Uses in baseline | Win without item |
|---|---:|---:|
| Small Potion | 15948 | 33.33% |
| Large Potion | 8507 | 28.37% |
| Smoke Bomb | 5337 | 38.29% |
| Iron Shield | 5787 | 37.52% |
| Lucky Coin | 5292 | 38.16% |
| Crystal Ball | 8464 | 38.06% |
| Phoenix Feather | 2208 | 31.57% |
