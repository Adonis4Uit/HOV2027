"use client";
import { useEffect, useLayoutEffect, useState } from "react";
import type { Sign } from "@hov/astro/zodiac";
import { natalChart } from "@/lib/offline/chart";
import { keepChart, keptChart, useBirth } from "@/components/auth/useBirth";

const useFirst = typeof window === "undefined" ? useEffect : useLayoutEffect;

type Pos = { sign: Sign; degree: number; longitude: number };
export type MyChart = { venus: Pos; sun: Pos; moon: Pos; ascendant: Pos | null };

/** The visitor's natal chart from their saved (or remembered) birth data, cached for the visit. */
export function useMyChart() {
  const birth = useBirth();
  // The chart keeps the data it was made from: an answer of an earlier date never passes for the present one.
  const [got, setGot] = useState<{ key: string; chart: MyChart } | null>(null);
  const [failed, setFailed] = useState("");
  const key = birth.date ? `hov.chart.${birth.date}.${birth.time}.${birth.city?.id ?? ""}` : "";
  // Before the paint: when the chart is already here its signs are on the page from the first moment, never an example first.
  useFirst(() => {
    if (!key) return;
    let off = false;
    const hit = keptChart(key) as MyChart | undefined;
    if (hit?.venus) return setGot({ key, chart: hit });
    setFailed("");
    const useTime = birth.time && birth.city;
    natalChart({ date: birth.date, time: useTime ? birth.time : undefined, cityId: useTime ? birth.city?.id : undefined })
      .then((d) => {
        if (!d.chart) { if (!off) setFailed(key); return; }
        if (!off) setGot({ key, chart: d.chart as MyChart });
        if (!off) keepChart(key, d.chart);
      })
      .catch(() => { if (!off) setFailed(key); });
    return () => { off = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const chart = key && got?.key === key ? got.chart : null;
  const loading = !!key && !chart && failed !== key;
  // `ready`: we know whether there is a chart, and it is here. Until then nobody's signs are shown (see `data-sign-wait` in globals.css).
  return { chart, loading, ready: birth.known && !loading, birth };
}
