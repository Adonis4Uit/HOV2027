"use client";
import { useEffect, useLayoutEffect, useState } from "react";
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

/** On the server there is no layout to wait for (React would only complain). */
const useFirst = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Who is signed in here, read from the session cookie: known at once, without asking the server. undefined = cannot tell yet. */
let seen: { c: string; id: string | undefined } | null = null;
function ownerNow(): string | undefined {
  try { if (seen?.c === document.cookie) return seen.id; seen = { c: document.cookie, id: readOwner() }; return seen.id; } catch { return undefined; }
}
function readOwner(): string | undefined {
  try {
    const parts = document.cookie.split("; ").map((c) => /^sb-[^=]*-auth-token(?:\.(\d+))?=(.*)$/.exec(c)).filter((m): m is RegExpExecArray => !!m);
    if (!parts.length) return "";
    const raw = decodeURIComponent(parts.sort((a, b) => Number(a[1] ?? 0) - Number(b[1] ?? 0)).map((m) => m[2]).join(""));
    const text = raw.startsWith("base64-") ? new TextDecoder().decode(Uint8Array.from(atob(raw.slice(7).replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0))) : raw;
    const id = (JSON.parse(text) as { user?: { id?: string } }).user?.id;
    return typeof id === "string" ? id : undefined;
  } catch { return undefined; }
}

/** The account's saved birth data, kept in this browser too: at the next page her own signs are there from the first moment. */
function keepProfile(b: BirthData) {
  const v = readLocal();
  if (!OWNER || (v.date === b.date && v.time === b.time && v.city?.id === b.city?.id)) return;
  try { localStorage.setItem(KEY, JSON.stringify({ u: OWNER, ...b })); } catch { /* storage blocked */ }
}
/** After signing out nothing of the account stays in this browser (a date typed by a visitor, without a stamp, does). */
export function dropBirth() {
  try { if ((JSON.parse(localStorage.getItem(KEY) ?? "null") as { u?: string } | null)?.u) { localStorage.removeItem(KEY); localStorage.removeItem(CHART); } } catch { /* storage blocked */ }
}

/** The chart of that data, so it is not worked out again at every visit. Only ever given back for the same date, hour and city. */
const CHART = "hov.chart.v1";
export function keptChart(key: string): unknown {
  try { const v = JSON.parse(localStorage.getItem(CHART) ?? "null") as { key?: string; chart?: unknown } | null; return v?.key === key ? v.chart : undefined; } catch { return undefined; }
}
export function keepChart(key: string, chart: unknown) {
  try { localStorage.setItem(CHART, JSON.stringify({ key, chart })); } catch { /* storage blocked */ }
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
    localStorage.removeItem(CHART);
    localStorage.removeItem(KEY);
  } catch {
    /* storage blocked */
  }
}

/**
 * Birth data to pre-fill every form: the account's saved profile first, otherwise the last data
 * typed in this browser. `ready` turns true once the account has answered, so forms fill only empty fields, once.
 * `known` turns true earlier, before the first paint when this browser already knows: what is only SHOWN waits for this one.
 */
export function useBirth(): BirthData & { ready: boolean; known: boolean; fromProfile: boolean } {
  const { user, profile, loading } = useAuth();
  const [local, setLocal] = useState<BirthData>(EMPTY);
  const [read, setRead] = useState(false), [early, setEarly] = useState(false);
  const uid = user?.id ?? "";
  useFirst(() => {
    const who = ownerNow();
    if (who === undefined) return;
    if (!OWNER) setBirthOwner(who);
    const v = readLocal();
    if (v.date) setLocal(v);
    // A member without data here: only the account can tell. A visitor without data: there is nothing to wait for.
    if (v.date || !who) setEarly(true);
  }, []);
  useEffect(() => {
    if (loading) return;
    setBirthOwner(uid);
    setLocal(readLocal());
    setRead(true);
    const again = () => setLocal(readLocal());
    window.addEventListener(CHANGED, again);
    return () => window.removeEventListener(CHANGED, again);
  }, [uid, loading]);
  const saved: BirthData | null = profile?.birth_date ? {
    date: profile.birth_date,
    time: profile.birth_time ? profile.birth_time.slice(0, 5) : "",
    city: profile.birth_city_id ? { id: profile.birth_city_id, name: (profile.birth_city_name ?? "").split(", ")[0] ?? "", country: (profile.birth_city_name ?? "").split(", ")[1] ?? "", region: "", timeZone: profile.birth_tz ?? "UTC" } : null,
  } : null;
  const stamp = saved ? `${saved.date}|${saved.time}|${saved.city?.id ?? ""}` : "";
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (saved) keepProfile(saved); }, [stamp]);
  if (saved) return { ...saved, ready: true, known: true, fromProfile: true };
  return { ...local, ready: read && !loading, known: early || (read && !loading), fromProfile: false };
}
