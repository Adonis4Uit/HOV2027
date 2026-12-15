"use client";
import { useEffect, useState } from "react";
import type { Sign } from "@hov/astro/zodiac";
import { useBirth } from "@/components/auth/useBirth";

type Pos = { sign: Sign; degree: number; longitude: number };
export type MyChart = { venus: Pos; sun: Pos; moon: Pos; ascendant: Pos | null };

/** The visitor's natal chart from their saved (or remembered) birth data, cached for the visit. */
export function useMyChart() {
  const birth = useBirth();
  const [chart, setChart] = useState<MyChart | null>(null);
  const [loading, setLoading] = useState(false);
  const key = birth.date ? `hov.chart.${birth.date}.${birth.time}.${birth.city?.id ?? ""}` : "";
  useEffect(() => {
    if (!key) return setChart(null);
    try {
      const hit = sessionStorage.getItem(key);
      if (hit) return setChart(JSON.parse(hit));
    } catch { /* storage blocked */ }
    setLoading(true);
    const useTime = birth.time && birth.city;
    fetch("/api/chart", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ date: birth.date, time: useTime ? birth.time : undefined, cityId: useTime ? birth.city?.id : undefined }) })
      .then((r) => r.json())
      .then((d) => {
        if (!d.chart) return;
        setChart(d.chart);
        try {
          sessionStorage.setItem(key, JSON.stringify(d.chart));
        } catch { /* storage blocked */ }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return { chart, loading, birth };
}
