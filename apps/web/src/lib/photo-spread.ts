/** E37: a card seen on the photo: its number, whether it lies upside down, where its middle is (percent of the picture). */
export type Seen = { n: number; rev: boolean; x: number; y: number; /** Lies on its side, as the card that crosses another. */ side?: boolean };
type P = { x: number; y: number; r?: number };

/** Both drawings are brought to the same square, so a photo taken from near or from far gives the same places. */
const flat = (a: P[]): P[] => {
  const xs = a.map((p) => p.x), ys = a.map((p) => p.y), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0, one = Math.max(w, h) || 1;
  // A single row (or column) stays in the middle instead of being stretched by a crooked photo.
  return a.map((p) => ({ x: w < one * 0.12 ? 0.5 : (p.x - x0) / w, y: h < one * 0.12 ? 0.5 : (p.y - y0) / h }));
};

/** Every card seen goes to the nearest place of the spread, all of them together: pairs are swapped as long as the sum of the distances gets shorter. Places without a card stay empty. */
export function matchPlaces(pos: P[], seen: Seen[]): ({ n: number; rev: boolean } | null)[] {
  const cards = seen.slice(0, pos.length + 4), a = flat(pos), b = flat(cards), d = (i: number, j: number) => (j < 0 ? 0 : (a[i]!.x - b[j]!.x) ** 2 + (a[i]!.y - b[j]!.y) ** 2 + (!!cards[j]!.side === (Math.abs((pos[i]!.r ?? 0) % 180) > 45) ? 0 : 0.02)), out = pos.map(() => -1), left = new Set(cards.map((_, i) => i));
  const pairs = pos.flatMap((_, i) => cards.map((__, j) => [i, j, d(i, j)] as const)).sort((p, q) => p[2] - q[2]);
  for (const [i, j] of pairs) if (out[i]! < 0 && left.has(j)) { out[i] = j; left.delete(j); }
  for (let round = 0, moved = true; moved && round < 60; round++) {
    moved = false;
    for (let i = 0; i < out.length; i++) for (let k = i + 1; k < out.length; k++) if (d(i, out[k]!) + d(k, out[i]!) < d(i, out[i]!) + d(k, out[k]!) - 1e-9) { [out[i], out[k]] = [out[k]!, out[i]!]; moved = true; }
  }
  return out.map((j) => (j < 0 ? null : { n: cards[j]!.n, rev: cards[j]!.rev }));
}
