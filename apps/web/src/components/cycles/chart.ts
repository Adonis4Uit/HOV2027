"use client";
import type { AnyBody } from "@hov/astro/cycles";
import { useEffect, useState } from "react";
import { type Born, bornAt, placeOf } from "@/lib/born";

export const TEN: AnyBody[] = ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"];
export type MyChart = { when: Date; lon: Record<AnyBody, number>; /** Null without the hour and the city: the houses are then counted from the Sun. */ asc: number | null; /** Sign (0–11) of the first house, whole-sign houses. */ first: number };
/** House (1–12) of a longitude. */
export const houseOf = (first: number, lon: number) => ((Math.floor((((lon % 360) + 360) % 360) / 30) - first + 12) % 12) + 1;
/** The ten planets of a birth and the first house, worked out in the browser. Null until it is ready. */
export function useChart(born: Born | null): MyChart | null {
  const [c, setC] = useState<MyChart | null>(null);
  useEffect(() => {
    if (!born) return setC(null);
    let off = false;
    void (async () => {
      const [{ longitudeOf }, { ascendant }, place] = await Promise.all([import("@hov/astro/cycles"), import("@hov/astro"), born.time && born.city ? placeOf(born.city.id) : null]);
      if (off) return;
      const when = bornAt(born), lon = Object.fromEntries(TEN.map((b) => [b, longitudeOf(b, when)])) as Record<AnyBody, number>, asc = place ? ascendant(when, place.latitude, place.longitude) : null;
      setC({ when, lon, asc, first: Math.floor((asc ?? lon.Sun) / 30) % 12 });
    })();
    return () => { off = true; };
  }, [born]);
  return c;
}
