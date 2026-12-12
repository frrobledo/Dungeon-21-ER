# Stories, treasure and shops

`act(state, {type: 'select', index})` in `src/engine/game.ts` routes a menu option to the current screen only. The twelve stories in `src/content/events.ts` offer equally likely outcomes within each option. Costs are checked before drawing. Combat replaces the event when triggered. Gold from a chest is credited once before any replacement choice.

`src/engine/economy.ts` rolls three different products per shop. Buying removes one slot and moves the cursor to Leave. Full healing costs 40 gold. A full bag blocks purchases, while found items offer replacement or discard. Run `npm test -- economy`.
