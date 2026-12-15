"use client";
import { useEffect, useState } from "react";
import type { CityOption } from "@/components/calculator/CityField";
import { useAuth } from "./AuthProvider";

export type BirthData = { date: string; time: string; city: CityOption | null };
const KEY = "hov.birth";
const EMPTY: BirthData = { date: "", time: "", city: null };

function readLocal(): BirthData {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<BirthData> | null;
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
    const next: BirthData = { date: b.date, time: b.time ?? (prev.date === b.date ? prev.time : ""), city: b.city ?? (prev.date === b.date ? prev.city : null) };
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage blocked */
  }
}

export function forgetBirth() {
  try {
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
  const { profile, loading } = useAuth();
  const [local, setLocal] = useState<BirthData>(EMPTY);
  const [read, setRead] = useState(false);
  useEffect(() => {
    setLocal(readLocal());
    setRead(true);
  }, []);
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
