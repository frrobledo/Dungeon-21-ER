# G2 and R1 navigation

`src/platform/bridge.ts` maps scroll events to Up and Down, system clicks to Tap and double clicks to Double. `Controller.input("Tap")` in `src/platform/input.ts` confirms the highlighted action. Up and Down wrap. Double pauses or returns. Pause is also available on the action strip. Bag has Back and a full pickup offers Discard. Disabled items carry a minus sign. Tap through the four help pages.

The controller saves the selected run before display. Transient menus leave the underlying cursor intact. The SDK display reuses a single 240 by 96 image until its identity changes, sends changed text rows in sequence and rebuilds on reconnection. `src/assets/monsters/sprites.ts` contains fifteen mirrored pixel portraits and the title illustration. `src/ui/screens.ts` composes the English text. Test with `npm test -- controller` and the simulator described in the README.

## Following the round

In `src/engine/game.ts`, selecting Attack or Defend reveals the first additional card. After a player bust the initial screen holds the bust card first. Tap Draw card to reveal one more rank and updated total. Tap Resolve to apply damage once. The saved reveal screen includes the chosen action and both hands. Check `npm test -- reveal`.

In `src/ui/screens.ts`, paths show type and a combat risk band only. Enemy coefficients up to 1.1 are Easy, up to 1.3 Medium and higher values Hard. Events and Bag use the left column for choices and the right for the story or highlighted effect. The lantern in Fallen Scout stays at the scene. Lighting it either heals up to 8 HP or draws an enemy with equal probability. An ambush now requires a tap to enter the fight.
