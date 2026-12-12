import type { Item } from "./items";
export interface Outcome {
  hp?: number;
  gold?: number;
  item?: Item;
  fight?: boolean;
}
export interface Option {
  label: string;
  cost?: number;
  blood?: number;
  outcomes: Outcome[];
}
export interface Story {
  name: string;
  line: string;
  choices: Option[];
}
const leave = { label: "Walk away", outcomes: [{}] };
export const events: Story[] = [
  {
    name: "Blood Altar",
    line: "The altar has a pulse. A drop of old blood rolls uphill and turns to gold at your feet.",
    choices: [
      { label: "Give 15 HP for 35 G", blood: 15, outcomes: [{ gold: 35 }] },
      { label: "Search the altar", outcomes: [{ gold: 10 }, { fight: true }] },
      { label: "Face the keeper", outcomes: [{ fight: true }] },
    ],
  },
  {
    name: "Old Shrine",
    line: "A bowl of ash is still warm. Beneath it, a stone priest holds out two empty hands.",
    choices: [
      { label: "Pray", outcomes: [{ hp: 14 }, { fight: true }] },
      { label: "Steal the bowl", outcomes: [{ gold: 25 }, { fight: true }] },
      { label: "Challenge the priest", outcomes: [{ fight: true }] },
    ],
  },
  {
    name: "Blind Oracle",
    line: "The oracle names a card before you draw it. She smiles when you ask what it will cost.",
    choices: [
      { label: "Pay 8 G for a vision", cost: 8, outcomes: [{ item: "ball" }] },
      { label: "Take her dare", outcomes: [{ gold: 18 }, { hp: -8 }] },
      leave,
    ],
  },
  {
    name: "Fallen Scout",
    line: "A scout lies beside a torn bag. His lantern heals wounds, but hunters know its glow.",
    choices: [
      { label: "Open the bag", outcomes: [{ item: "small" }, { fight: true }] },
      { label: "Light the lantern", outcomes: [{ hp: 8 }, { fight: true }] },
      { label: "Avenge the scout", outcomes: [{ fight: true }] },
    ],
  },
  {
    name: "Glass Well",
    line: "Your reflection drinks before you do. A second face below the water shakes its head.",
    choices: [
      { label: "Drink", outcomes: [{ hp: 32 }, { hp: -10 }] },
      { label: "Drop 5 G", cost: 5, outcomes: [{ hp: 14 }] },
      leave,
    ],
  },
  {
    name: "Iron Gate",
    line: "A hand slips a shield through the bars. The gate will close on your arm if you reach in.",
    choices: [
      { label: "Force the gate", blood: 8, outcomes: [{ item: "shield" }] },
      { label: "Call out", outcomes: [{ fight: true }, { gold: 12 }] },
      { label: "Open the gate", outcomes: [{ fight: true }] },
    ],
  },
  {
    name: "Cinder Nest",
    line: "A red feather stirs in the ashes. Above you, a dozen beaks click shut at once.",
    choices: [
      {
        label: "Reach in",
        outcomes: [{ hp: -12 }, { item: "feather" }, { fight: true }],
      },
      { label: "Hunt the brood", outcomes: [{ fight: true }] },
    ],
  },
  {
    name: "Quiet Camp",
    line: "The fire has burned for years without wood. Someone has kept a bed warm for you.",
    choices: [
      { label: "Sleep", outcomes: [{ hp: 22 }, { fight: true }] },
      { label: "Rest briefly", outcomes: [{ hp: 7 }] },
      leave,
    ],
  },
  {
    name: "Lost Gambler",
    line: "Each time the coin lands, the stranger looks a little older. He offers you a turn.",
    choices: [
      { label: "Wager 10 G", cost: 10, outcomes: [{ gold: 30 }, {}] },
      { label: "Trade 6 G for coin", cost: 6, outcomes: [{ item: "coin" }] },
      leave,
    ],
  },
  {
    name: "Spore Garden",
    line: "A pale cloud spills from the mushrooms. You could bottle it if you hold your breath.",
    choices: [
      { label: "Gather spores", outcomes: [{ item: "smoke" }, { hp: -6 }] },
      { label: "Fight the swarm", outcomes: [{ fight: true }] },
    ],
  },
  {
    name: "Sunken Vault",
    line: "A purse hangs by a thread over the pit. A bell is tied to the other end.",
    choices: [
      { label: "Jump", outcomes: [{ gold: 28 }, { hp: -10 }] },
      { label: "Search the steps", outcomes: [{ gold: 4 }, { fight: true }] },
      { label: "Challenge the guard", outcomes: [{ fight: true }] },
    ],
  },
  {
    name: "Last Apothecary",
    line: "The last vial bears your name. The seller offers a sip from an unmarked bottle.",
    choices: [
      { label: "Buy vial for 18 G", cost: 18, outcomes: [{ item: "large" }] },
      { label: "Taste a sample", outcomes: [{ hp: 10 }, { hp: -4 }] },
      leave,
    ],
  },
];
