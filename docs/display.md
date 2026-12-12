# G2 and R1 navigation

`src/platform/bridge.ts` maps scroll events to Up and Down, system clicks to Tap and double clicks to Double. `Controller.input("Tap")` in `src/platform/input.ts` confirms the highlighted action. Up and Down wrap. Double pauses or returns. Pause is also available on the action strip. Bag has Back and a full pickup offers Discard. Disabled items carry a minus sign. Tap through the four help pages.

The controller saves the selected run before display. Transient menus leave the underlying cursor intact. The SDK display reuses a single 240 by 96 image until its identity changes, sends changed text rows in sequence and rebuilds on reconnection. `src/assets/monsters/sprites.ts` contains fifteen mirrored pixel portraits and the title illustration. `src/ui/screens.ts` composes the English text. Test with `npm test -- controller` and the simulator described in the README.
