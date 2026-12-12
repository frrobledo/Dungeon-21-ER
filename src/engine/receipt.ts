/** Numeric settlement record, stored independently of wrapping and display. */
export interface Receipt {
  base: number;
  incoming: number;
  bonus: number;
  block: number;
  modifier: number;
  taken: number;
  dealt: number;
  before: number;
  after: number;
  tags: string[];
  combo: string;
  reason: string;
}
/** Summarize actual HP changes and the most important contributing effects. */
export function explain(r: Receipt) {
  const hit = [
    r.reason,
    r.base || "",
    r.bonus ? "+" + r.bonus + " " + (r.combo || "bonus") : "",
    r.modifier ? (r.modifier > 0 ? "+" : "") + r.modifier + " power" : "",
    r.block ? "B" + r.block : "",
  ]
    .filter(Boolean)
    .join(" ");
  return [
    hit,
    "Foe -" +
      r.dealt +
      "  Taken " +
      r.taken +
      "  HP " +
      r.before +
      " > " +
      r.after,
    ...(r.tags.length
      ? [
          r.tags.reduce(
            (line, tag) =>
              line.length + tag.length > 39
                ? line
                : line
                  ? line + "  " + tag
                  : tag,
            "",
          ),
        ]
      : []),
  ];
}
