# Local release and device checks

`npm run bundle` builds `dist/` and runs `evenhub pack app.json dist --sdk-ver 0.0.16 -o Dungeon21.ehpk`. The neutral manifest identifies the plugin as `com.dungeon21.game`. The CLI confirmed a minimum Even App version of 2.2.10. The package is generated locally and excluded from Git. Publishing is manual.

## Checks performed

- Unit and integration tests cover the journal, route weights, three bosses, item effects, purchases, hand comparison and replay of a gesture-only run after restoring at each decision.
- The Even Hub 0.9.5 simulator displayed the title, paths and combat. Up/down navigation is shared with the controller tests. Simulated Down, Tap and Double opened a rat encounter, drew an ace onto 5 and 4, paused and resumed. After a development page reload, Continue restored the same 20 against the visible 4. Screenshots show the alpha channel on black.
- The seeded [balance study](balance.md) checks resources and progression over 120,000 runs.

![Title screen with a saved game](images/menu.png)

## Physical validation still required

1. Install the package through the normal Even Hub test channel and pair the G2. Close the development server. Open the installed game and compare the title and longest boss name with the simulator.
2. Start a run with the temples. Repeat with R1. Verify swipe, tap, double tap, pause through the menu and cancellation of New Run.
3. Draw once and record the visible hand, HP, gold and intent. Lock the phone, continue playing if the host permits, unlock and compare state. Force-close Even App and check Continue.
4. Break and restore Bluetooth after a purchase. Confirm stock, gold and bag count survive without a double charge. Repeat at a chest and at a boss reward.
5. Turn off internet access while retaining Bluetooth. Relaunch the installed plugin and play through a route. Record whether Even App itself allows offline launch.
6. Verify a completed or lost run cannot be continued. A new run must have 120 HP, zero gold and one Small Potion.

The game does not synchronize between phones. Removing Even App data may erase saves. Host background execution and offline launch depend on the installed host and phone OS.
