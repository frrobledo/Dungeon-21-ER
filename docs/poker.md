# Cards and stakes
In src/engine/poker.ts, `hand(c)` returns a total, combination, damage and block. The strongest subset wins in descending order of straight flush, trips, five valid cards, natural blackjack, flush, straight, two pair and pair. Three cards suffice for runs and flushes. A wild substitution changes combination scoring alone. Invalid hands get no bonuses.
In src/engine/wager.ts, `raise(s)` commits 10 chips once. Resolving a valid higher hand pays 25, ties pay 10 except against the Dealer, and a bust pays nothing. Attack and defense both count. Run `npm test -- poker`.
