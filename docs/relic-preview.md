# Relic previews

On **Pick a Relic**, moving the cursor between offers shows the highlighted relic's pixel art in the right column, with its existing effect description underneath. Highlighting **Pause** previews the first offer, as it does for the description.

The inputs are the saved relic offers and the current cursor. In `src/ui/screens.ts`, the reward page pairs the same relic key with both outputs.

```ts
const relic = s.offers[i] ?? s.offers[0];
// The reward page uses art: relic and detail: relics[relic]?.[1].
```

`src/assets/relics/sprites.ts` defines and paints the 16 monochrome sprites. `src/ui/renderer.ts` places the 104 × 104 image above the right-column text in the phone preview. `src/platform/bridge.ts` uses that same geometry for the glasses and replaces the image in place as the cursor moves.

Run `npm test -- casino` to check all sprites, the reward layout, and selection updates. To check the phone preview manually, start `npm run dev`, open the app with `?preview`, and win a regular fight to reach the first relic draft. Move through all three offers and confirm each image matches the description below it.
