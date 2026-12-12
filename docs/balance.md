# Balance study

Run `npm run balance` with Node 26. The progress bar and JSON reports come from `scripts/balance.test.ts`. For a quick check use `RUNS=200 npm run balance`. All strategies replay the same 10,000 starting seeds via the production reducer. The script aborts on a stalled expedition, negative resources, excess HP or inventory overflow.

## Baseline with visible enemy draws

| Policy | Cleared I / II / III | Deaths I / II / III | Win | Minutes | Seconds per fight | Rounds per fight | Forced combat paths |
|---|---|---|---:|---:|---:|---:|---:|
| Aggressive | 5375 / 782 / 7 | 4625 / 4593 / 775 | 0.07% | 8.76 | 68.7 | 3.43 | 25.59% |
| Conservative | 8421 / 4462 / 924 | 1579 / 3959 / 3538 | 9.24% | 12.79 | 69.08 | 3.72 | 30.11% |
| Adaptive | 8751 / 6651 / 3300 | 1249 / 2100 / 3351 | 33% | 14.44 | 80.15 | 3.93 | 31.74% |
| Avoidance | 9412 / 8055 / 5010 | 588 / 1357 / 3045 | 50.1% | 13.65 | 89.48 | 4.26 | 32.84% |

Times estimate four seconds per choice plus one second per swipe, including losses. Real players and Bluetooth latency need device testing. Forced paths count decisions where all three routes are Combat.

| Mean per expedition | Attacks | Defenses | Gold earned | Spent | Left |
|---|---:|---:|---:|---:|---:|
| Aggressive | 11.93 | 0 | 100.99 | 1.81 | 99.17 |
| Conservative | 22.44 | 8.43 | 199.97 | 24.82 | 175.15 |
| Adaptive | 21.73 | 2.65 | 246.83 | 70.79 | 176.05 |
| Avoidance | 19.6 | 2.47 | 270.8 | 73.5 | 197.3 |

The aggressive bot seeks combat, hits to 19 and never defends. It rarely reaches shops. Conservative follows the first path and hits to 15. Adaptive values chests and funded shops, draws to 17 or 18 depending on intent, and favors safe events without health costs. Avoidance also seeks options without combat even at a cost. These comparisons vary several behaviors together. They do not measure attacking in isolation.

Later floors skew monster HP toward the top of each published range using `u ** (1 / floor)`. Seven stories include risk even when declining the offered reward. The estimates still favor avoiding combat. Playtest shop availability and excess gold before changing the specified prices or rewards.

## Variants

An extra 10,000 adaptive runs with 3 HP restored to both defenders won 33.05%. Mutual defense was rare at 0.11 rounds per run. Keep zero recovery. This result cannot rule out intentional stalling.

Each remaining experiment automatically discards one item type from the adaptive player's bag, including purchased copies. These reflect inventory and decision changes as well as direct item effects.

| Discarded item | Uses in baseline | Win without item |
|---|---:|---:|
| Small Potion | 15382 | 27.52% |
| Large Potion | 7679 | 23.48% |
| Smoke Bomb | 4803 | 32.46% |
| Iron Shield | 5235 | 32.02% |
| Lucky Coin | 4709 | 32.59% |
| Crystal Ball | 7718 | 32.06% |
| Phoenix Feather | 2071 | 26.94% |
