"use client";
import { useEffect, useState } from "react";

const pad = (n: number) => String(n).padStart(2, "0");

export function Countdown({ to, units, compact = false, className }: { to: string; units: { d: string; h: string; m: string; s: string }; compact?: boolean; className?: string }) {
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
  return (
    <span className={className ?? "font-mono tabular-nums"} suppressHydrationWarning>
      {now === null ? "—" : compact ? `${d}${units.d} ${pad(h)}:${pad(m)}:${pad(s)}` : `${d}${units.d} ${pad(h)}${units.h} ${pad(m)}${units.m} ${pad(s)}${units.s}`}
    </span>
  );
}
