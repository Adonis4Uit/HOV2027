/** The card of the day, the same as in the HOV APP: the day (YYYY-MM-DD, UTC) and the date of birth, or «guest». Twin of apps/web/src/lib/day-card.ts (scripts/check-push.ts compares them). */
export function cardOf(day: string, seed: string) {
  let h = 2166136261;
  for (const c of `${day}|${seed}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (Math.abs(h) % 22) + 1;
}
