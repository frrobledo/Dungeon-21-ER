/** Serializable random stream. The zero seed is normalized at run creation. */
export interface Stream {
  rng: number;
}
/** Advance a xorshift32 stream and return an integer in [0,limit). */
export function roll(s: Stream, limit: number) {
  let x = s.rng;
  x ^= x << 13;
  x ^= x >>> 17;
  x ^= x << 5;
  s.rng = x >>> 0;
  return Math.floor((s.rng / 4294967296) * limit);
}
