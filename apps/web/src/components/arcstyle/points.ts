"use client";
/** The five points a personal look starts from: Venus, Ascendant and Midheaven in the sky; the portrait and the centre in the Matrix. */
import type { Sign } from "@hov/astro/zodiac";
import { useEffect, useMemo, useState } from "react";
import { okBirth } from "@/lib/born";
import { matrixPro } from "@/lib/matrix-pro";

export type Five = { venus?: Sign; asc?: Sign; mc?: Sign; A: number; E: number };
type Who = { date: string; time?: string; city?: { id: number } | null };
export function useFive(b: Who | null): Five | null {
  const ok = !!b && okBirth(b.date), key = ok ? `${b!.date}|${b!.city ? b!.time ?? "" : ""}|${b!.city?.id ?? ""}` : "", [sky, setSky] = useState<{ key: string; x: Pick<Five, "venus" | "asc" | "mc"> } | null>(null);
  useEffect(() => {
    if (!key) return;
    let on = true; const [date, time, city] = key.split("|");
    fetch("/api/portrait", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ date, ...(time && city ? { time } : {}), ...(city ? { cityId: Number(city) } : {}) }) }).then((r) => (r.ok ? r.json() : null)).then((d) => {
      const s = d?.portrait; if (on && s?.points) setSky({ key, x: { venus: s.points.Venus?.sign, asc: s.ascendant?.sign, mc: s.midheaven?.sign } });
    }).catch(() => {});
    return () => { on = false; };
  }, [key]);
  return useMemo(() => { if (!key) return null; const m = matrixPro(key.slice(0, 10)); return { ...(sky?.key === key ? sky.x : {}), A: m.A, E: m.E }; }, [key, sky]);
}
