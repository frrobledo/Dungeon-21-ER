import { profiles, monsters } from "../content/monsters";
import { roll, type Stream } from "./random";
// Old encounter IDs only apply while finishing an imported fight.
const classic = [
  "cautious",
  "balanced",
  "aggressive",
  "defensive",
  "balanced",
  "cautious",
  "defensive",
  "reckless",
  "aggressive",
  "defensive",
  "reckless",
  "aggressive",
  "defensive",
  "balanced",
  "aggressive",
] as const;
const enraged = { 4: "aggressive", 9: "reckless", 14: "balanced" } as const;
/** Choose intent and drawing threshold from public enemy state alone. */
export function intent(
  s: Stream,
  id: number,
  hp: number,
  max: number,
  defenses: number,
  legacy = false,
) {
  const m = monsters[id];
  const rage = enraged[id as keyof typeof enraged];
  const [chance, stand] =
    profiles[legacy ? (hp * 2 < max && rage ? rage : classic[id]) : m.profile];
  const attack = defenses >= 2 || roll(s, 100) < chance;
  return { attack, stand, defenses: attack ? 0 : defenses + 1 };
}
