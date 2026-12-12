# The House Reborn implementation ledger

Run `npm run balance` for the seeded study. The baseline uses 4,000 starts per strategy and the same multiplicative seed sequence as the release study. In scripts/metrics.ts, `tracker.paths(s)` records duplicate forks and cashiers offered at zero chips. `tracker.hand(s, loss)` records each rival, net health lost, double knockouts and 30+ HP swings. These are policy estimates, not human playtest results.
- Aggressive won 0%, with 718 mutual deaths and 129.1 mean selections.
- Conservative won 0.35%, with 1162 mutual deaths and 208.99 mean selections.
- Adaptive won 30.77%, with 695 mutual deaths and 357.25 mean selections.
- Avoidance won 14.15%, with 786 mutual deaths and 271.77 mean selections.
