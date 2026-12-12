import type { CombatState } from "../engine/combat";
import { floors } from "../content/floors";
import { monsters, type Power } from "../content/monsters";
import type { GameState } from "../engine/state";
import { power, warning } from "../engine/powers";
import { matching, suits, synergy, relics } from "../engine/relics";
export const help = [
  [
    "THE HOUSE ALWAYS WINS",
    "You wagered your soul and lost.",
    "Beat " + floors.length + " chiefs to take it back.",
    "Swipe to move. Tap to choose.",
    "Double tap to pause or go back.",
  ],
  [
    "BLACKJACK",
    "Hit to draw. Soft Ace counts 11.",
    "Aces count as 1 or 11.",
    "Bust and face a counter.",
    "See rival intent and first card.",
  ],
  [
    "ATK OR DEF",
    "Two attacks deal x1.25 and x0.5.",
    "Ties deal full damage to both.",
    "Higher Def ripostes for 1/4.",
    "Higher attacks deal a quarter.",
    "Win a lethal Atk to live at 1 HP.",
  ],
  [
    "BEST COMBO ONLY",
    "3 suited in sequence +10 / block 6",
    "Trips +12, five cards +10",
    "Natural 21 +8, flush (3) block 6",
    "Run (3) +6, two pair +8, pair +4",
  ],
  [
    "BET ON YOUR OPENING TWO",
    "Stake 10 chips once per fight.",
    "Higher hand pays 25, tie pays 10.",
    "A bust always loses your stake.",
    "Vault doubles Raise and payout.",
  ],
  [
    "DOUBLE DOWN",
    "Stake 25. Draw one and attack.",
    "Win 50 and double base damage.",
    "Dealer wins ties. One bet per fight.",
  ],
  [
    "RELICS",
    "Match two suits for a perk.",
    "Pause for Rules & Relics.",
    "H hearts, D diamonds",
    "C clubs, S spades. J is the vault.",
  ],
  [
    "HAND DISPLAY",
    "+ means extra damage on a hit.",
    "Blk means damage blocked.",
    "N: preview. Ins: Insurance.",
    "-5 marks a Forged Card.",
  ],
  [
    "SURVIVAL",
    "One item per round by default.",
    "Win fights to heal and earn chips.",
    "Pause for rules and relics.",
    "Each choice saves on this phone.",
  ],
];
/** Power explanations shared by the encounter screen and pause guide. */
export const powerRules: Record<Power | "legacy", readonly string[]> = {
  legacy: ["Classic fight from your old save.", "New powers start next fight."],
  mimic: ["Hits steal up to 5 chips.", "Win to reclaim them."],
  twins: ["Lose 5 damage without a combo."],
  dice: ["Die adds 1-6. Match its rank to cancel."],
  leech: ["Items heal it 3 or add 3 armor at full HP (max 6)."],
  king: [
    "Starts with 3 Tax chips. Each chip",
    "blocks 3 damage every hit.",
    "Hits break one, combos break two.",
    "One chip returns below half HP.",
  ],
  guard: ["10 armor. Attack with Clubs to break 5."],
  turtle: ["Your two-card hand loses 6 damage."],
  counter: ["Repeat attacks lose 8 damage.", "Defend to break the streak."],
  brass: ["Guard adds 2 armor. Combo breaks it. Punch +8."],
  jack: [
    "Guard stores up to 10 damage.",
    "Next round, Smash adds it.",
    "Below half, Smash adds 5 more.",
  ],
  eater: ["Taking damage heals it 5 HP."],
  widow: ["Below 60 HP take +6 unless your valid hand has a Heart."],
  blood: ["Pays 3 HP for +6 on attacks.", "Cannot spend its last 3 HP."],
  surgeon: ["Half drinks until 3 valid cards."],
  queen: [
    "She heals half the damage you take.",
    "A Heart in your valid hand stops it.",
    "Below half, she loses 3 HP per deal",
    "and hits for 5 extra damage.",
  ],
  blades: ["Your two cards give it +5 damage."],
  shark: ["Each extra card you hold gives it +2."],
  executioner: ["A bust adds 10 to its counter."],
  knight: ["Its 21 doubles damage unless you have a combo."],
  ace: [
    "Attack, mark, execute for +12.",
    "A combo during mark cancels +12.",
    "Below half, skip normal attacks.",
  ],
  joker: ["Opens with an attack.", "Copies your action, then inverts."],
  wheel: ["Matching parity costs 8 damage."],
  collector: ["Adds 2 per 50 chips, up to 8."],
  croupier: [
    "Each face costs 4 damage, then",
    "two cards take 6 extra, then",
    "both deal x1.5, then matching",
    "suits block 8 for you.",
  ],
  house: [
    "Dealer stands at 17, wins ties.",
    "At 80 HP, double damage both ways",
    "every other hand. At 40, Devil",
    "hits to 19. Your combos deal +8.",
  ],
};
/** Describe the actual deal rules, including old fights and scaled House thresholds. */
export function instructions(c: CombatState) {
  const k = power(c);
  if (k === "house")
    return [
      "Dealer wins ties. Stands 17.",
      "At " +
        Math.floor((c.max * 2) / 3) +
        " HP, both double every other hand.",
      "At " + Math.floor(c.max / 3) + ", Devil stands 19.",
      "Your combos then add 8.",
    ];
  if (c.old) {
    const previous: Partial<Record<Power, string>> = {
      dice: "Roll 1-6 damage.",
      leech: "Items heal 3.",
      guard: "Starts with 10 armor.",
      brass: "Guard then +8.",
      widow: "Below 60 HP take +6.",
      surgeon: "Drinks heal half.",
      knight: "Its 21 doubles damage.",
      collector: "Adds 2 per 25 chips, max 10.",
      ace: "Combos cancel Execute +20 during Mark.",
    };
    if (k !== "legacy" && previous[k]) return [previous[k]!];
  }
  return powerRules[k];
}
/** Build a scroll-free table reference followed by one page per owned relic. */
export function guide(s: GameState) {
  const c = s.combat;
  const info = c
    ? [monsters[c.id].name, warning(s, c), ...instructions(c)]
    : [
        "TABLE RULES",
        "Choose a rival to see its power.",
        "First win and chiefs grant relics.",
      ];
  return [
    info,
    ...s.relics.map((k) => {
      const [name, desc] = relics[k];
      return [
        name,
        suits[k] + " " + matching(s, suits[k]) + "/2 " + synergy[suits[k]],
        ...(desc.match(/.{1,33}(?:\s|$)/g) ?? []),
      ];
    }),
  ];
}
