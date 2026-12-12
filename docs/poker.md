# Cards and stakes
In src/engine/poker.ts, `hand(c)` returns a total, combination, damage and block. The strongest subset wins in descending order of straight flush, trips, five valid cards, natural blackjack, flush, straight, two pair and pair. Three cards suffice for runs and flushes. A wild substitution changes combination scoring alone. Invalid hands get no bonuses.
In src/engine/wager.ts, `raise(s)` commits 10 chips once. Resolving a valid higher hand pays 25, ties pay 10 except against the Dealer, and a bust pays nothing. Attack and defense both count. Run `npm test -- poker`.

## Opening bets in version 3

Use Bet before drawing or altering cards. A normal Raise continues play after staking 10. Its gross payouts are 25 for a win and 10 for a push. Hall V doubles these amounts and the stake. Double Down costs 25, draws exactly one card and locks Attack. A win pays 50 and doubles base damage before additions. An ordinary tie refunds the stake. Dealer ties and busts lose. Counterfeit Chip shares the same once-per-encounter limit. See src/engine/wager.ts and `npm test -- commerce poker`.
