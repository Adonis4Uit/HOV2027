"use client";
// The last visit, for «What has changed» (24/12): kept only in this browser and only with the yes to the preferences.
import { hasConsent } from "./consent";

export type Visit = { /** when the visit before this one ended */ p?: number; /** last moment on the site */ a: number; /** she closed the note of this visit */ x?: 1 };
const KEY = "hov.visit", GAP = 4 * 3_600_000;
export function readVisit(): Visit | null {
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? "null") as Visit | null; return v && Number.isFinite(v.a) ? v : null; } catch { return null; }
}
const write = (v: Visit) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* no room */ } };
/** Called at every page: four quiet hours make a new visit. */
export function touchVisit(now = Date.now()): Visit | null {
  if (!hasConsent("preferences")) return null;
  const v = readVisit(), next: Visit = v ? (now - v.a > GAP ? { p: v.a, a: now } : { ...v, a: now }) : { a: now };
  write(next);
  return next;
}
export const closeVisit = () => { const v = readVisit(); if (v) write({ ...v, x: 1 }); };
