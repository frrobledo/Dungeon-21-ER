# Local release and device checks

`npm run bundle` builds `dist/` and runs `evenhub pack app.json dist --sdk-ver 0.0.16 -o Dungeon21.ehpk`. The neutral manifest identifies the plugin as `com.dungeon21.game`. The CLI confirmed a minimum Even App version of 2.2.10. The package is generated locally and excluded from Git. Publishing is manual.

## Local checks

Tests cover five chiefs, a gesture-only victory, journal recovery, item purchases and relic drafts. Browser screenshots use the phone mirror. The [balance study](balance.md) covers 50,000 expeditions. The screenshots do not certify physical display compatibility.

![Title screen](images/menu.png)

## Physical validation still required

1. Install the package through the normal Even Hub test channel and pair the G2. Close the development server. Open the installed game and compare the title and longest boss name with the simulator.
2. Start a run with the temples. Repeat with R1. Verify swipe, tap, double tap, pause through the menu and cancellation of New Run.
3. Draw once and record the visible hand, HP, chips and intent. Lock the phone, continue playing if the host permits, unlock and compare state. Force-close Even App and check Continue.
4. Break and restore Bluetooth after a purchase. Confirm stock, chips and bag count survive without a double charge. Repeat at a chest and at a boss reward.
5. Turn off internet access while retaining Bluetooth. Relaunch the installed plugin and play through a route. Record whether Even App itself allows offline launch.
6. Verify a completed or lost run cannot be continued. A Standard run without a contract must have 120 HP, zero chips and one House Drink.

The game does not synchronize between phones. Removing Even App data may erase saves. Host background execution and offline launch depend on the installed host and phone OS.

7. Lock the phone between dealer cards and resume on both input sources. Confirm one settlement and one wager receipt. Verify the smallest bet and longest relic names, selected brightness and reading comfort during a full expedition.
8. Resume a Daily after midnight and confirm abandoning consumes its attempt. Validate swapping with a full bag, retiring in Endless and changing the three House portraits on the physical display.
