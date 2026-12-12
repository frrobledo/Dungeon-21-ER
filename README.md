# Dungeon 21 — The House Reborn

A single-player, offline blackjack roguelike for Even G2 and R1. The Even App on the paired phone runs the game and stores one expedition. No account data, external assets or network permissions are requested by the game.

![A straight flush against the Ace of Spades in the browser mirror](docs/images/combat.png)

## Play

You wagered your soul and lost. Pick **New Run** to enter a haunted casino. In Standard, choose among three routes at each of 30 forks. Defeat the four suit chiefs and the House in the Black Vault. Draft a relic after your first regular win and each of the first four bosses.

Swipe to move, tap to choose and double tap for pause or back. Under pause, choose **Rules & Relics** to inspect your opponent and passives. Each decision saves on this phone. A completed expedition cannot be resumed.

Draw toward 21 with **Hit**, then **Atk** or **Def**. Read the rival's power before deciding. The strongest poker combination automatically adds damage or protection. **Bag** opens your four consumable slots. **Bet** opens Raise or Double Down on the opening two cards. The dealer reveals automatically. Double tap to pause.

Choose Standard, Quick or Daily. Try a contract, build a matching pair of relic suits or carry a winning build into Endless. Read the [release overview](docs/overhaul.md) and [mode guide](docs/dungeon.md).

See [combat](docs/combat.md), [hands and bets](docs/poker.md), [rivals](docs/powers.md), [halls](docs/dungeon.md), [events and items](docs/economy.md), and [save migration](docs/storage.md).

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
