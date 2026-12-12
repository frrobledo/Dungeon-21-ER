import type { Item } from "./items";
export interface Outcome {
  hp?: number;
  gold?: number;
  item?: Item;
  fight?: boolean;
  bonus?: boolean;
  random?: boolean;
  gauntlet?: boolean;
}
export interface Option {
  label: string;
  cost?: number;
  blood?: number;
  trade?: "sell" | "exchange" | "altar";
  outcomes: Outcome[];
}
export interface Story {
  name: string;
  line: string;
  choices: Option[];
}
const leave: Option = { label: "Walk away", outcomes: [{}] },
  fight = { fight: true };
/** One equally likely slot per outcome. Repeated slots encode the printed odds. */
function pick(label: string, outcomes: Outcome[], cost = 0, blood = 0): Option {
  return { label, outcomes, cost, blood };
}
/** Offer a free exit by default. */
function story(
  name: string,
  line: string,
  first: Option,
  second = leave,
): Story {
  return { name, line, choices: [first, second] };
}
export const events: Story[] = [
  story(
    "The Broken Slot",
    "Three skulls grin. Equal odds of 0, 10 or 30 chips.",
    pick("Spin 10 C", [{}, { gold: 10 }, { gold: 30 }], 10),
  ),
  story(
    "The Loan Shark",
    "A shark dips his pen in your wrist. His offer pays 40 chips.",
    pick("Sign -15 HP", [{ gold: 40 }], 0, 15),
  ),
  story("The Pawn Shop", "Sell at half price or buy a mystery trick.", {
    ...pick("Sell an item", [{}]),
    trade: "sell",
  }),
  story(
    "The Rigged Wheel",
    "A whisper names a number. 50% chance of 35 chips, else zero.",
    pick("Bet 15 C", [{ gold: 35 }, {}], 15),
  ),
  story(
    "The Pit Boss",
    "An iron hand bars the stairs. Pay the toll or face a guard.",
    pick("Pay 10 C", [{}], 10),
    pick("Fight", [fight]),
  ),
  story(
    "The Locked Safe",
    "The dial bites. 50% chance of 30 chips, else lose 8 HP.",
    pick("Turn dial", [{ gold: 30 }, { hp: -8 }]),
  ),
  story(
    "The Armoured Dealer",
    "The dealer slides Insurance across the felt.",
    pick("Buy 12 C", [{ item: "shield" }], 12),
  ),
  story(
    "The Bouncer",
    "His pockets rattle. 50% chance of 15 chips, else fight.",
    pick("Pick pocket", [{ gold: 15 }, fight]),
  ),
  story(
    "The Last Drink",
    "The dark glass offers even odds of +30 HP or -8 HP.",
    pick("Clear +12 HP", [{ hp: 12 }]),
    pick("Dark 50/50", [{ hp: 30 }, { hp: -8 }]),
  ),
  story(
    "The Soul Exchange",
    "Trade one relic and 10 HP for a random unowned relic.",
    { ...pick("Trade -10 HP", [{}], 0, 10), trade: "exchange" },
  ),
  story(
    "The Blood Bank",
    "The cashier pays 25 chips for a fresh vial.",
    pick("Give 10 HP", [{ gold: 25 }], 0, 10),
  ),
  story(
    "The Heart Surgeon",
    "A silver needle stitches 40 HP back into your shadow.",
    pick("Pay 20 C", [{ hp: 40 }], 20),
  ),
  story(
    "Russian Roulette",
    "One cursed slot in six costs 25 HP. The other five pay 20 chips.",
    pick("Spin", [{ hp: -25 }, ...Array(5).fill({ gold: 20 })]),
  ),
  story(
    "The Dead Man's Hand",
    "One in three wins Second Chance. Otherwise lose 8 HP.",
    pick("Take the cards", [{ item: "feather" }, { hp: -8 }, { hp: -8 }]),
  ),
  story(
    "The Back Room",
    "A black envelope promises an extra item for a victory.",
    pick("Fight for loot", [{ fight: true, bonus: true }]),
  ),
  story(
    "The Funeral Bet",
    "A bell tolls. Even odds of 50 chips or nothing.",
    pick("Bet 20 C", [{ gold: 50 }, {}], 20),
  ),
  story(
    "The Blind Dealer",
    "His glass eye sees the next card. He offers a Marked Lens.",
    pick("Pay 8 C", [{ item: "ball" }], 8),
  ),
  story(
    "The Cheater's Table",
    "A sleeve hangs open. Even odds of a Mulligan or a fight.",
    pick("Steal", [{ item: "coin" }, fight]),
  ),
  story(
    "The Joker's Bargain",
    "A grin floats above the table. Blood buys a Wild Joker.",
    pick("Give 8 HP", [{ item: "wild" }], 0, 8),
  ),
  story(
    "The Final Contract",
    "The House offers one last Second Chance.",
    pick("Pay 45 C", [{ item: "feather" }], 45),
  ),

  story(
    "The Apprentice",
    "A novice palms a random trick for 15 C.",
    pick("Pay 15 C", [{ random: true }], 15),
  ),
  story(
    "The Iron Bargain",
    "Trade 12 HP for Insurance and 20 chips.",
    pick("Give 12 HP", [{ gold: 20, item: "shield" }], 0, 12),
  ),
  story("The Red Altar", "Offer a chosen relic for two random items.", {
    ...pick("Give relic", [{}]),
    trade: "altar",
  }),
  story(
    "The Gauntlet",
    "Beat two rivals for a free relic exchange.",
    pick("Fight twice", [{ fight: true, gauntlet: true }]),
  ),
  story(
    "The Devil's Receipt",
    "Pay 100 chips. Recover up to 20 HP.",
    pick("Pay 100 C", [{ hp: 20 }], 100),
  ),
];
events[2].choices.splice(1, 0, pick("Mystery 15 C", [{ random: true }], 15));
