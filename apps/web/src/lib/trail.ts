"use client";
// C30 · The last pages of the house she looked at, for «Continue on the computer». Only in this browser, only with the yes to the preferences.
import { hasConsent } from "./consent";

export type Step = { h: string; t: string; at: number };
export const TRAIL_KEY = "hov.trail";
/** Pages that are not a place to go on from: private rooms, forms, the page of the hand-over itself. */
const SKIP = /^\/(admin|api|login|signup|register|reset|auth|checkout|cart|continue|join|hovapp\/(continue|login|signup|me)|account)(\/|$)/;
/** What a page sent from the phone may look like (the same rule as in the database, handoff_send). */
export const SAFE = /^\/[A-Za-z0-9][A-Za-z0-9/_?=&%.,:#+-]*$/;
export const goodStep = (h: string) => h.length <= 600 && SAFE.test(h) && !/^\/(admin|api)(\/|$)/.test(h);

export function readTrail(): Step[] {
  try { const v = JSON.parse(localStorage.getItem(TRAIL_KEY) ?? "[]") as Step[]; return Array.isArray(v) ? v.filter((x) => x && typeof x.h === "string" && typeof x.t === "string" && goodStep(x.h)) : []; } catch { return []; }
}
/** The filters of the shop go with it; every other question mark stays at home (it could hold a birth date). */
export function touchTrail(path: string, title: string) {
  if (path === "/" || path === "/hovapp" || SKIP.test(path) || !hasConsent("preferences")) return;
  const h = path === "/shop" && location.search.length < 300 ? path + location.search : path;
  if (!goodStep(h)) return;
  const t = title.split(/\s[·|]\s/)[0]!.trim().slice(0, 90);
  if (!t) return;
  try { localStorage.setItem(TRAIL_KEY, JSON.stringify([{ h, t, at: Date.now() }, ...readTrail().filter((x) => x.h.split("?")[0] !== path)].slice(0, 8))); } catch { /* no room */ }
}
/** The last pages, then the pieces she looked at (kept by the shop anyway). */
export function lastSteps(): Step[] {
  let pieces: Step[] = [];
  try { pieces = (JSON.parse(localStorage.getItem("hov.recent") ?? "[]") as { slug: string; title: string; at: number }[]).map((x) => ({ h: `/shop/${x.slug}`, t: x.title, at: x.at })).filter((x) => goodStep(x.h)); } catch { /* blocked */ }
  const all = [...readTrail(), ...pieces];
  return all.filter((x, i) => all.findIndex((y) => y.h === x.h) === i).sort((a, b) => b.at - a.at).slice(0, 8);
}
