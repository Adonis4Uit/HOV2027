"use client";
import { useEffect, useState } from "react";
import type { CityOption } from "@/components/calculator/CityField";
import { useAuth } from "./AuthProvider";

export type BirthData = { date: string; time: string; city: CityOption | null };
/** v2 = stamped with the account (the old key had no owner and showed one account's date to the next: removed). */
const KEY = "hov.birth.v2";
const OLD = "hov.birth";
/** Sent when a date has just been remembered. */
const CHANGED = "hov:birth";
const EMPTY: BirthData = { date: "", time: "", city: null };

/**
 * The account using this browser now ("" = nobody signed in), set by AuthProvider. The saved date is stamped with the
 * account that typed it: another account (or a visitor after signing out) never sees it; a date typed before signing in
 * (no stamp) still helps whoever signs in.
 */
let OWNER = "";
export function setBirthOwner(id: string) {
  OWNER = id;
}

function readLocal(): BirthData {
  try {
    localStorage.removeItem(OLD);
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null") as (Partial<BirthData> & { u?: string }) | null;
    if (v && v.u && v.u !== OWNER) return EMPTY;
    if (v && typeof v.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v.date)) return { date: v.date, time: typeof v.time === "string" ? v.time : "", city: v.city ?? null };
  } catch {
    /* storage blocked */
  }
  return EMPTY;
}

/** Remember the last birth data typed anywhere on the site (this browser only). */
export function rememberBirth(b: Partial<BirthData>) {
  if (!b.date || !/^\d{4}-\d{2}-\d{2}$/.test(b.date)) return;
  try {
    const prev = readLocal();
    const next: BirthData & { u: string } = { u: OWNER, date: b.date, time: b.time ?? (prev.date === b.date ? prev.time : ""), city: b.city ?? (prev.date === b.date ? prev.city : null) };
    localStorage.setItem(KEY, JSON.stringify(next));
    // The other tools of the page fill their empty date fields at once (see useBirth).
    window.dispatchEvent(new Event(CHANGED));
  } catch {
    /* storage blocked */
  }
}

/** A date typed in one of the small tools: remembered only when nothing is known yet, so it is written once per page. */
export function offerBirth(date: string) {
  if (!/^(19|20)\d{2}-\d{2}-\d{2}$/.test(date) || readLocal().date) return;
  rememberBirth({ date });
}

/** What somebody without the exact time already told us (part of the day, the Ascendant chosen in the portrait), for that date: never asked twice. */
export type Rough = { date: string; know: "part" | "no"; part?: string; sign?: string };
const ROUGH = "hov.rising.v1";
export function readRough(date: string): Rough | null {
  try {
    const v = JSON.parse(localStorage.getItem(ROUGH) ?? "null") as (Rough & { u?: string }) | null;
    return v && v.date === date && (!v.u || v.u === OWNER) ? v : null;
  } catch { return null; }
}
export function rememberRough(v: Rough) {
  try { localStorage.setItem(ROUGH, JSON.stringify({ u: OWNER, ...v })); } catch { /* storage blocked */ }
}

export function forgetBirth() {
  try {
    localStorage.removeItem(ROUGH);
    localStorage.removeItem(KEY);
  } catch {
    /* storage blocked */
  }
}

/**
 * Birth data to pre-fill every form: the account's saved profile first, otherwise the last data
 * typed in this browser. `ready` turns true once known, so forms fill only empty fields, once.
 */
export function useBirth(): BirthData & { ready: boolean; fromProfile: boolean } {
  const { user, profile, loading } = useAuth();
  const [local, setLocal] = useState<BirthData>(EMPTY);
  const [read, setRead] = useState(false);
  const uid = user?.id ?? "";
  useEffect(() => {
    if (loading) return;
    setBirthOwner(uid);
    setLocal(readLocal());
    setRead(true);
    const again = () => setLocal(readLocal());
    window.addEventListener(CHANGED, again);
    return () => window.removeEventListener(CHANGED, again);
  }, [uid, loading]);
  if (profile?.birth_date) {
    const [name, country = ""] = (profile.birth_city_name ?? "").split(", ");
    return {
      date: profile.birth_date,
      time: profile.birth_time ? profile.birth_time.slice(0, 5) : "",
      city: profile.birth_city_id ? { id: profile.birth_city_id, name: name ?? "", country, region: "", timeZone: profile.birth_tz ?? "UTC" } : null,
      ready: true,
      fromProfile: true,
    };
  }
  return { ...local, ready: read && !loading, fromProfile: false };
}
