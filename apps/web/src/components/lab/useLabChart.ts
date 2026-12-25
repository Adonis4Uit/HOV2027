"use client";
import { useMemo, useSyncExternalStore } from "react";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { useMyChart } from "@/components/hovapp/useMyChart";

export type LabPoints = { venus: Sign; ascendant: Sign | null; moon: Sign; mars: Sign; degree: number | null; mine: boolean };
type Pos = { sign: Sign; degree: number };
type Point = "venus" | "ascendant" | "moon" | "mars";
type Hand = Partial<Record<Point, Sign>>;

/** Shown to who has no chart yet: an example, never somebody's reading. */
const EXAMPLE: LabPoints = { venus: "libra", ascendant: "leo", moon: "pisces", mars: "scorpio", degree: null, mine: false };

// The signs chosen by hand are ONE for the whole page: the wheel, the perfume, the palette and the card for the stories
// must always speak of the same Venus. They belong to the chart they were chosen on (`for`): another chart starts clean.
let hand: { for: string; v: Hand } = { for: "", v: {} };
const heard = new Set<() => void>();
const listen = (f: () => void) => { heard.add(f); return () => { heard.delete(f); }; };
const NONE: Hand = {};

/** The points the Lab works with: from the visitor's chart when there is one, otherwise chosen by hand. `ready` = we know which. */
export function useLabChart() {
  const { chart, loading, ready, birth } = useMyChart();
  const who = chart ? `${birth.date}.${birth.time}.${birth.city?.id ?? ""}` : "";
  const kept = useSyncExternalStore(listen, () => hand, () => hand), mineNow = kept.for === who ? kept.v : NONE;
  const pts = useMemo<LabPoints>(() => {
    const c = chart as (typeof chart & { mars?: Pos }) | null, touched = Object.keys(mineNow).length > 0;
    const base: LabPoints = c ? { venus: c.venus.sign, ascendant: c.ascendant?.sign ?? null, moon: c.moon.sign, mars: c.mars?.sign ?? c.sun.sign, degree: c.venus.degree, mine: true } : EXAMPLE;
    return touched ? { ...base, ...mineNow, degree: mineNow.venus && mineNow.venus !== base.venus ? null : base.degree, mine: false } : base;
  }, [chart, mineNow]);
  const set = (k: Point, s: string) => {
    if (!(SIGNS as readonly string[]).includes(s)) return;
    hand = { for: who, v: { ...(hand.for === who ? hand.v : NONE), [k]: s as Sign } };
    heard.forEach((f) => f());
  };
  return { pts, set, loading, ready, hasChart: !!chart };
}
