/**
 * The card of the day of the HOV APP: the same all day for the same person. The day is the UTC one (YYYY-MM-DD), the seed is the
 * date of birth or «guest». Twin of supabase/functions/hov-push/card.ts, which puts the same card in the morning notification
 * (compared by scripts/check-push.ts).
 */
export const dayKey = (d = new Date()) => d.toISOString().slice(0, 10);
export function dayCard(day: string, seed: string) {
  let h = 2166136261;
  for (const c of `${day}|${seed}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (Math.abs(h) % 22) + 1;
}
