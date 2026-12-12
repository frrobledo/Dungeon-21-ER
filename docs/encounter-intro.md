# Encounter intro

Before the first hand of a battle, the encounter screen places the monster portrait on the left and its power explanation on the right. The screen appears for floor bosses, regular opponents and story ambushes. Swipe to choose **Fight** or **Pause**. Tapping **Fight** opens the prepared hand.

The input is a new opponent selected by a route, by floor progression or by a story outcome. The output is a saved opening hand and a page with the opponent name, drawing and rule text. The King of Diamonds, for example, explains that he starts with three tax chips, each chip absorbs three damage and combos break two chips.

- `src/engine/dungeon.ts` prepares the hand and opens the encounter. Story ambushes keep their own screen and story text.
- `src/engine/game.ts` opens combat through `focusHand(s)`, which highlights Attack from hard 17 or soft 18 and on a known bust.
- `src/ui/guide.ts` shares `powerRules` between the intro and Rules & Relics.
- `src/ui/screens.ts`, `src/ui/renderer.ts` and `src/platform/bridge.ts` render the two-column layout in the phone preview and on the glasses.

```ts
// After preparing the opening hand
show(s, "encounter");

// For the intro page and pause guide
const description = powerRules[power(combat)].join(" ");
```

Run `npm test -- casino dungeon reveal controller` to check layout bounds, first-hand continuity, story ambushes and save/resume. For a manual check, start the browser preview with `npm run dev` and open `/?preview`. Select a combat route, pause and resume the intro, then tap **Fight**. After completing the floor, read the King's Tax explanation before starting his first hand.
