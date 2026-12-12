export const profiles = {
  aggressive: [85, 18],
  balanced: [65, 17],
  defensive: [45, 16],
  reckless: [90, 19],
  cautious: [60, 15],
} as const;
type Profile = keyof typeof profiles;
/** Each group of five ends in its boss. A second profile activates below half health. */
export interface MonsterDefinition {
  name: string;
  profile: Profile;
  difficulty: number;
  enraged?: Profile;
}
export const monsters: MonsterDefinition[] = [
  { name: "Rat", profile: "cautious", difficulty: 1 },
  { name: "Skeleton", profile: "balanced", difficulty: 1.2 },
  { name: "Cave Spider", profile: "aggressive", difficulty: 1.4 },
  { name: "Slime", profile: "defensive", difficulty: 1.1 },
  {
    name: "The Bone King",
    profile: "balanced",
    difficulty: 1.5,
    enraged: "aggressive",
  },
  { name: "Wraith", profile: "cautious", difficulty: 1.2 },
  { name: "Gargoyle", profile: "defensive", difficulty: 1.4 },
  { name: "Cultist", profile: "reckless", difficulty: 1.3 },
  { name: "Mimic", profile: "aggressive", difficulty: 1.5 },
  {
    name: "The Hollow Knight of Ash",
    profile: "defensive",
    difficulty: 1.5,
    enraged: "reckless",
  },
  { name: "Imp", profile: "reckless", difficulty: 1 },
  { name: "Abyssal Hound", profile: "aggressive", difficulty: 1.4 },
  { name: "Shade", profile: "defensive", difficulty: 1.3 },
  { name: "Demon", profile: "balanced", difficulty: 1.5 },
  {
    name: "The Abyss Keeper",
    profile: "aggressive",
    difficulty: 1.5,
    enraged: "balanced",
  },
];
