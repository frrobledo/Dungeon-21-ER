# Shops, supplies and relics

src/engine/economy.ts draws one recovery or protection item, one manipulation item and one other unique item. A shop visit permits one 40-chip refresh without Royal Reserve or Second Chance. Full Heal costs 40 before discount. Velvet Purse reduces item and healing prices 20%. A full bag opens a comparison. Only a confirmed swap debits the held purchase. Cancel keeps the stock. The Pawn Shop buys one item for half list price or sells a mystery item for 15.

The Pit Stop before IV and V gives one choice. Last Drink restores 10 HP for 80, Read the Table previews two opening draws for 60, Loaded Sleeve grants a second opening item for 75, Protection insures for 90 and Bribe reduces chief starting HP by 6 for 120. Walk away is free. src/engine/services.ts checks eligibility and applies Red Ledger to purchases.

The 17 effects and prices live in src/content/items.ts. In src/engine/consumables.ts, `reason(p,c,item)` returns a short disabled explanation or an empty string. Loaded Dice moves an existing low card to the top. Pocket Sand suppresses flat bonuses. Counterfeit Chip opens a free Raise. Marked Queen preserves suit and The Switch trades visible cards. Safety Net caps the next hit at 15 before Insurance. Cursed Elixir costs a tenth of chips rounded up. Wild Joker changes combo scoring only. Cut the Deck reveals the next card after discarding. Replacing a wild card preserves its designation.

src/engine/relics.ts defines the 26 passives and their suits. Drafts show three illustrated choices, opening with distinct suits and later favoring a second match. Two Hearts heal 3 on a natural, two Clubs grant 3 block after a full defense, two Spades add 4 against a rival below one-quarter HP, two Diamonds grant 5 block after a wager win. Additional matches do not stack. Inspect current effects in Rules & Relics.

Test with `npm test -- commerce economy relics overhaul`.
