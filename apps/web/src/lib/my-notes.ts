"use client";
// D43 (switch «privateNotes»): a note only she reads, on a garment, a sign, an article, a card or any other page. Kept as member_items
// «note»; the reference is the address without language and without «/hovapp», so the site and the app show the same note.
import { useItems } from "@/lib/my-items";

export type Note = { x: string; t?: string };
export const NOTE_MAX = 1200;
/** Addresses where a note makes sense: a thing you can come back to, not a form or a step of a purchase. */
const WHERE = /^\/(shop\/(?!compare|colours|sold)[^/]+|journal\/[^/]+|venus(\/.+)?|tarot(\/.+)?|matrix(\/.+)?|numerology(\/.+)?|numbers(\/.+)?|astrology(\/.+)?|horoscope(\/.+)?|care|wardrobe|zine(\/.+)?|look(s)?(\/.+)?|today|birthday|home-number|family|images|answers|my-chart|sky|day|cards?(\/.+)?|oracle)$/;
export const noteRef = (path: string) => { const p = (path.replace(/^\/(pl|en|it)(?=\/|$)/, "").replace(/^\/hovapp(?=\/|$)/, "").split(/[?#]/)[0] || "/").replace(/\/+$/, "") || "/"; return p.length < 160 && WHERE.test(p) ? p : null; };
export function useNotes() {
  const { items, put, drop, signed, where } = useItems<Note>("note");
  const write = async (ref: string, x: string, t?: string) => { const v = x.trim().slice(0, NOTE_MAX); if (!v) { await drop(ref); return true; } return put(ref, { x: v, ...(t ? { t: t.trim().slice(0, 120) } : {}) }, new Date().toISOString()); };
  return { items, of: (ref: string | null) => (ref ? items?.find((i) => i.ref === ref) : undefined), write, drop, signed, where };
}
