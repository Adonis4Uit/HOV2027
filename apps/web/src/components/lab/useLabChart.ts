"use client";
import { useEffect, useState } from "react";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { useMyChart } from "@/components/hovapp/useMyChart";

export type LabPoints = { venus: Sign; ascendant: Sign | null; moon: Sign; mars: Sign; degree: number | null; mine: boolean };
type Pos = { sign: Sign; degree: number };

/** The points the Lab works with: from the visitor's chart when there is one, otherwise chosen by hand. */
export function useLabChart() {
  const { chart, loading } = useMyChart();
  const [pts, setPts] = useState<LabPoints>({ venus: "libra", ascendant: "leo", moon: "pisces", mars: "scorpio", degree: null, mine: false });
  useEffect(() => {
    if (!chart) return;
    const c = chart as typeof chart & { mars?: Pos };
    setPts({ venus: c.venus.sign, ascendant: c.ascendant?.sign ?? null, moon: c.moon.sign, mars: c.mars?.sign ?? c.sun.sign, degree: c.venus.degree, mine: true });
  }, [chart]);
  const set = (k: "venus" | "ascendant" | "moon" | "mars", s: string) => {
    if ((SIGNS as readonly string[]).includes(s)) setPts((p) => ({ ...p, [k]: s as Sign, ...(k === "venus" ? { degree: null } : {}), mine: false }));
  };
  return { pts, set, loading, hasChart: !!chart };
}
