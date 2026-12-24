"use client";
import { useEffect, useState } from "react";
import { useLocale } from "next-intl";

const pad = (n: number) => String(n).padStart(2, "0");

/** Time left. The letters follow the language («g» for the days in Italian); the days are left out on the last day. */
export function Countdown({ to, units: own, compact = false, className }: { to: string; units?: { d: string; h: string; m: string; s: string }; compact?: boolean; className?: string }) {
  const locale = useLocale();
  const units = own ?? { d: locale === "it" ? "g" : "d", h: "h", m: "m", s: "s" };
  const target = new Date(to).getTime();
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const ms = Math.max(0, target - (now ?? target));
  const d = Math.floor(ms / 86_400_000);
  const h = Math.floor((ms / 3_600_000) % 24);
  const m = Math.floor((ms / 60_000) % 60);
  const s = Math.floor((ms / 1000) % 60);
  const days = d ? `${d}${units.d} ` : "";
  return (
    <span className={className ?? "font-mono tabular-nums"} suppressHydrationWarning>
      {now === null ? "—" : compact ? `${days}${pad(h)}:${pad(m)}:${pad(s)}` : `${days}${pad(h)}${units.h} ${pad(m)}${units.m} ${pad(s)}${units.s}`}
    </span>
  );
}
