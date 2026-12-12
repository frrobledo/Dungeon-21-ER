export const profiles = {
  aggressive: [85, 18],
  balanced: [65, 17],
  defensive: [45, 16],
  reckless: [90, 19],
  cautious: [60, 15],
} as const;
type Profile = keyof typeof profiles;
/** Power identifiers are stable keys for rules and art. */
export const monsters = [
  { name: "Chip Mimic", power: "mimic", profile: "cautious", difficulty: 1 },
  {
    name: "Pocket Twins",
    power: "twins",
    profile: "balanced",
    difficulty: 1.2,
  },
  {
    name: "Loaded Dice",
    power: "dice",
    profile: "aggressive",
    difficulty: 1.4,
  },
  {
    name: "Golden Leech",
    power: "leech",
    profile: "defensive",
    difficulty: 1.1,
  },
  {
    name: "King of Diamonds",
    power: "king",
    profile: "balanced",
    difficulty: 1.5,
  },
  { name: "Club Guard", power: "guard", profile: "cautious", difficulty: 1.2 },
  {
    name: "Iron Turtle",
    power: "turtle",
    profile: "defensive",
    difficulty: 1.4,
  },
  {
    name: "The Counter",
    power: "counter",
    profile: "balanced",
    difficulty: 1.3,
  },
  {
    name: "Brass Knuckles",
    power: "brass",
    profile: "aggressive",
    difficulty: 1.5,
  },
  {
    name: "Jack of Clubs",
    power: "jack",
    profile: "defensive",
    difficulty: 1.5,
  },
  { name: "Heart Eater", power: "eater", profile: "balanced", difficulty: 1.2 },
  { name: "The Widow", power: "widow", profile: "cautious", difficulty: 1.1 },
  {
    name: "Blood Dealer",
    power: "blood",
    profile: "reckless",
    difficulty: 1.5,
  },
  {
    name: "The Surgeon",
    power: "surgeon",
    profile: "defensive",
    difficulty: 1,
  },
  {
    name: "Queen of Hearts",
    power: "queen",
    profile: "balanced",
    difficulty: 1.5,
  },
  {
    name: "Jack of Blades",
    power: "blades",
    profile: "balanced",
    difficulty: 1.2,
  },
  {
    name: "Card Shark",
    power: "shark",
    profile: "aggressive",
    difficulty: 1.4,
  },
  {
    name: "The Executioner",
    power: "executioner",
    profile: "cautious",
    difficulty: 1.1,
  },
  {
    name: "Black Knight",
    power: "knight",
    profile: "reckless",
    difficulty: 1.5,
  },
  { name: "Ace of Spades", power: "ace", profile: "balanced", difficulty: 1.5 },
  { name: "Black Joker", power: "joker", profile: "balanced", difficulty: 1.1 },
  {
    name: "Roulette Demon",
    power: "wheel",
    profile: "defensive",
    difficulty: 1.3,
  },
  {
    name: "The Collector",
    power: "collector",
    profile: "aggressive",
    difficulty: 1.4,
  },
  {
    name: "Crimson Croupier",
    power: "croupier",
    profile: "balanced",
    difficulty: 1.5,
  },
  { name: "The House", power: "house", profile: "balanced", difficulty: 1.5 },
] as const;
export type Power = (typeof monsters)[number]["power"];
