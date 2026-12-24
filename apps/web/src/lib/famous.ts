import { SIGNS, type Sign } from "@hov/astro/zodiac";
import raw from "./famous.json";

/** Well-known people with a certain date of birth (Wikidata, 24/12/2026): fashion, models, music, film. Signs worked out with our own ephemeris. */
export type Famous = { name: string; date: string; cat: "f" | "m" | "s" | "a"; sun: Sign; venus: Sign; /** Venus changed sign that day. */ or?: Sign };
export const FAMOUS: Famous[] = (raw as unknown as [string, string, Famous["cat"], number, number, number?][]).map(([name, date, cat, s, v, o]) => ({ name, date, cat, sun: SIGNS[s]!, venus: SIGNS[v]!, ...(o === undefined ? {} : { or: SIGNS[o]! }) }));
export const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ł/g, "l").replace(/Ł/g, "L").toLowerCase().trim();
