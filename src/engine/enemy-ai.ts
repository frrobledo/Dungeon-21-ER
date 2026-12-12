import { profiles, monsters } from "../content/monsters";
import { roll, type Stream } from "./random";
/** Choose intent and drawing threshold from public enemy state alone. */
export function intent(
  s: Stream,
  id: number,
  hp: number,
  max: number,
  defenses: number,
) {
  const m = monsters[id];
  const [chance, stand] =
    profiles[m.enraged && hp * 2 < max ? m.enraged : m.profile];
  const attack = defenses >= 2 || roll(s, 100) < chance;
  return { attack, stand, defenses: attack ? 0 : defenses + 1 };
}
