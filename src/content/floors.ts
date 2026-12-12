/** Cumulative route cutoffs in percent. The remainder is the shop weight. */
export const floors = [
  {
    name: "The Forgotten Crypt",
    steps: 4,
    min: 15,
    max: 22,
    boss: 35,
    cut: [60, 85, 93],
    rate: 1,
  },
  {
    name: "The Hollow Catacombs",
    steps: 5,
    min: 22,
    max: 30,
    boss: 45,
    cut: [68, 88, 94],
    rate: 1.5,
  },
  {
    name: "The Abyss",
    steps: 6,
    min: 30,
    max: 40,
    boss: 60,
    cut: [76, 91, 96],
    rate: 2,
  },
];
