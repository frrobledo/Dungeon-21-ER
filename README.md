# Dungeon 21

A single-player, offline blackjack roguelike for Even G2 and R1. The Even App on the paired phone runs the game and stores one expedition. No account data, external assets or network permissions are requested by the game.

![A 20-point hand against a defending rat on the Even Hub simulator](docs/images/combat.png)

## Play

Select **New Run**. Choose one of three independent paths at each fork. Clear four, five and six paths respectively and defeat each floor's boss. Swipe up or down to move, tap to choose and double tap to pause or go back. A visible Pause option works without a double tap. Pick **Save & Home** to return to the title and **Continue** to resume. After defeat or victory the next run starts from scratch.

In combat the foe reveals its first card and intent. Hit to draw, Attack to deal damage, Defend to reduce incoming damage or Bag to use one item before acting. Reaching 21 highlights Attack. Going over immediately triggers a counter. See [combat](docs/combat.md), [routes](docs/dungeon.md) and [shops and events](docs/economy.md).

## Local development

Use Node 26 and npm. Install dependencies once and start Vite.

```sh
npm ci
npm run dev -- --host 127.0.0.1 --port 5187 --strictPort
```

Open [the browser preview](http://127.0.0.1:5187/?preview) to play with the arrow keys, Enter and Escape or the four buttons. The preview uses a separate browser save. For the official simulator use the root URL without the preview flag in another terminal.

```sh
npx evenhub-simulator http://127.0.0.1:5187 --no-glow
```

## Verification and release

```sh
npm test
npm run balance
npm run bundle
```

The balance study runs separately from the fast tests. The last command checks types, builds relative assets and produces a local Dungeon21.ehpk for manual distribution. No upload is performed. See [device validation](docs/release.md), [display and controls](docs/display.md), [storage](docs/storage.md) and [balance results](docs/balance.md).
