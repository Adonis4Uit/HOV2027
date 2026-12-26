/** «Plan everything» (idea B42): what may start and end by itself. The database does it every two minutes (plan_tick), also with every page closed. */
export const WHATS = ["sale", "piece_on", "piece_off", "banner", "feature", "campaign", "letter"] as const;
export type What = (typeof WHATS)[number];
/** What a shop manager may plan; the rest is for an administrator (the database checks it too). */
export const SHOP_WHATS: What[] = ["sale", "piece_on", "piece_off", "letter"];
export type T3 = { pl: string; en: string; it: string };
export type PlanData = { ids?: string[]; percent?: number; all?: boolean; category?: string; name?: string; pl?: string; en?: string; it?: string; key?: string; on?: boolean; slug?: string; letter?: string; sky?: string };
export type Planned = { id: string; what: What; label: string; data: PlanData; at: string; back_at: string | null; status: "waiting" | "on" | "done" | "failed" | "stopped"; error: string | null; created_at: string; done_at: string | null };
export type PickPiece = { id: string; title: string; status: string; price: number; sale: number | null; image: string; category: string };
/** For <input type="datetime-local">, in the time of this device. */
export const toInput = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
/** The next day of the week (0 Sunday … 6 Saturday) at an hour, never today. */
export function nextDay(day: number | null, hour: number, from = new Date()): Date {
  const d = new Date(from); d.setHours(hour, 0, 0, 0); d.setDate(d.getDate() + 1);
  if (day !== null) while (d.getDay() !== day) d.setDate(d.getDate() + 1);
  return d;
}
export const PLAN_PAGE = {
  pl: { title: "Plan", lead: "Promocje, rzeczy, pasek i Listy, które zaczynają się i kończą same.", tabPlan: "Zaplanowane", tabSky: "Z nieba", tabEnds: "Co wygasa" },
  en: { title: "Plan", lead: "Sales, pieces, the strip and Letters that start and end by themselves.", tabPlan: "Planned", tabSky: "From the sky", tabEnds: "What expires" },
  it: { title: "Programma", lead: "Saldi, capi, striscia e Lettere che partono e finiscono da soli.", tabPlan: "In programma", tabSky: "Dal cielo", tabEnds: "Che cosa scade" },
};
