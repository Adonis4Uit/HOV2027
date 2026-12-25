"use client";
import { eclipticLongitude, type Body } from "@hov/astro";
import { SIGNS, toZodiac } from "@hov/astro/zodiac";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { useFeature } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { track } from "@/lib/track";
import { Gated } from "../Gate";
import { useMyChart } from "../useMyChart";

const SG = ["♈", "♉", "♊", "♋", "♌", "♍", "♎", "♏", "♐", "♑", "♒", "♓"];
const PG: Record<string, string> = { sun: "☉", moon: "☽", mercury: "☿", venus: "♀", mars: "♂", jupiter: "♃", saturn: "♄", asc: "AC" };
const ELC = ["#E2725B", "#9DB17C", "#9FB7D9", "#7FA6C9"]; // fire earth air water
const ASPECTS = [
  { k: "conj", a: 0, orb: 8, c: "#F2D28B" },
  { k: "sext", a: 60, orb: 5, c: "#8FD3C8" },
  { k: "square", a: 90, orb: 7, c: "#E77B7B" },
  { k: "trine", a: 120, orb: 7, c: "#8FD3C8" },
  { k: "opp", a: 180, orb: 8, c: "#E77B7B" },
] as const;
type P = { k: string; lon: number };

/** The birth chart as a wheel you can touch: signs, planets, aspects, whole-sign houses (with the birth time), and what each means for your style. */
export function NatalWheel() {
  const t = useTranslations("Extras.wheel");
  const tSign = useTranslations("Signs");
  const on = useFeature("natalWheel");
  const { chart, loading } = useMyChart();
  const [sel, setSel] = useState<string | null>(null);
  const data = useMemo(() => {
    if (!chart) return null;
    const c = chart as unknown as Record<string, { longitude: number } | null | string> & { utc?: string };
    const when = c.utc ? new Date(c.utc as string) : null;
    const ps: P[] = [];
    for (const k of ["sun", "moon", "mercury", "venus", "mars"]) {
      const v = c[k] as { longitude: number } | null | undefined;
      if (v && typeof v === "object") ps.push({ k, lon: v.longitude });
      else if (when) ps.push({ k, lon: eclipticLongitude((k[0]!.toUpperCase() + k.slice(1)) as Body, when) });
    }
    if (when) for (const k of ["jupiter", "saturn"]) ps.push({ k, lon: eclipticLongitude((k[0]!.toUpperCase() + k.slice(1)) as Body, when) });
    const asc = (c.ascendant as { longitude: number } | null)?.longitude ?? null;
    const asp: { a: string; b: string; k: string; c: string }[] = [];
    for (let i = 0; i < ps.length; i++)
      for (let j = i + 1; j < ps.length; j++) {
        const d = Math.abs(((ps[i]!.lon - ps[j]!.lon + 540) % 360) - 180);
        const hit = ASPECTS.find((x) => Math.abs(d - x.a) <= x.orb);
        if (hit) asp.push({ a: ps[i]!.k, b: ps[j]!.k, k: hit.k, c: hit.c });
      }
    return { ps, asc, asp };
  }, [chart]);
  if (!on) return <p className="text-center text-sm opacity-70">{t("off")}</p>;
  if (loading) return <div className="mx-auto aspect-square w-full max-w-sm animate-pulse rounded-full bg-white/5" />;
  if (!data)
    return (
      <div className="rounded-3xl border border-white/10 p-6 text-center">
        <p className="text-sm opacity-80">{t("noBirth")}</p>
        <Link href="/hovapp/me" className="mt-4 inline-flex min-h-11 items-center rounded-full bg-[color:var(--app-gold)] px-6 text-[11px] tracking-[0.16em] text-[color:var(--app-bg)] uppercase">{t("addBirth")}</Link>
      </div>
    );
  const R = 170, C = 180;
  const rot = data.asc ?? 0; // ascendant on the left (or 0° Aries)
  const ang = (lon: number) => ((180 + (lon - rot)) * Math.PI) / 180;
  const pt = (lon: number, r: number) => [C + r * Math.cos(ang(lon)), C - r * Math.sin(ang(lon))] as const;
  // Spread planets that sit too close.
  const placed = [...data.ps].sort((a, b) => a.lon - b.lon).map((p) => ({ ...p, show: p.lon }));
  for (let i = 1; i < placed.length; i++) if (placed[i]!.show - placed[i - 1]!.show < 8) placed[i]!.show = placed[i - 1]!.show + 8;
  const cur = sel ? data.ps.find((p) => p.k === sel) : null;
  const z = cur ? toZodiac(cur.lon) : null;
  return (
    <Gated kind="natalWheel">
      <div className="space-y-5">
        <svg viewBox="0 0 360 360" className="mx-auto w-full max-w-sm touch-manipulation select-none" role="img" aria-label={t("title")} onPointerDown={() => track("natalWheel")}>
          <circle cx={C} cy={C} r={R} fill="rgba(255,255,255,.03)" stroke="rgba(255,255,255,.25)" />
          <circle cx={C} cy={C} r={R - 30} fill="none" stroke="rgba(255,255,255,.18)" />
          <circle cx={C} cy={C} r={R - 92} fill="rgba(0,0,0,.25)" stroke="rgba(255,255,255,.12)" />
          {SIGNS.map((s, i) => {
            const a0 = i * 30;
            const [x1, y1] = pt(a0, R);
            const [x2, y2] = pt(a0, R - 30);
            const [tx, ty] = pt(a0 + 15, R - 15);
            return (
              <g key={s}>
                <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="rgba(255,255,255,.25)" />
                <text x={tx} y={ty} fill={ELC[i % 4]} fontSize="15" textAnchor="middle" dominantBaseline="central"><title>{tSign(s)}</title>{SG[i]}{"\uFE0E"}</text>
              </g>
            );
          })}
          {data.asp.map((x, i) => {
            const pa = data.ps.find((p) => p.k === x.a)!, pb = data.ps.find((p) => p.k === x.b)!;
            const [x1, y1] = pt(pa.lon, R - 92), [x2, y2] = pt(pb.lon, R - 92);
            const dim = sel && sel !== x.a && sel !== x.b;
            return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={x.c} strokeWidth={dim ? 0.6 : 1.4} opacity={dim ? 0.25 : 0.85} strokeDasharray={x.k === "sext" ? "3 3" : undefined} />;
          })}
          {data.asc !== null && Array.from({ length: 12 }, (_, h) => { const a0 = (Math.floor(data.asc! / 30) + h) * 30; const [hx, hy] = pt(a0 + 15, R - 41); return <text key={`h${h}`} x={hx} y={hy} fill="rgba(252,239,214,.55)" fontSize="8.5" textAnchor="middle" dominantBaseline="central">{h + 1}</text>; })}
          {data.asc !== null && (() => { const [x1, y1] = pt(data.asc!, R + 4); const [x2, y2] = pt(data.asc!, R - 92); return <g><line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#F2D28B" strokeWidth="1.6" /><text x={x1 - 14} y={y1} fill="#F2D28B" fontSize="10" dominantBaseline="central">AC</text></g>; })()}
          {placed.map((p) => {
            const [x, y] = pt(p.show, R - 58);
            const [mx, my] = pt(p.lon, R - 30);
            const [nx, ny] = pt(p.lon, R - 38);
            const on2 = sel === p.k;
            return (
              <g key={p.k} onClick={() => setSel(on2 ? null : p.k)} className="cursor-pointer">
                <line x1={mx} y1={my} x2={nx} y2={ny} stroke="#F2D28B" />
                <circle cx={x} cy={y} r={on2 ? 15 : 12} fill={on2 ? "#F2D28B" : "rgba(10,7,16,.85)"} stroke="#F2D28B" />
                <text x={x} y={y + 0.5} fill={on2 ? "#1A0410" : "#FCEFD6"} fontSize="13" textAnchor="middle" dominantBaseline="central">{PG[p.k]}</text>
              </g>
            );
          })}
        </svg>
        <div className="flex flex-wrap justify-center gap-2">
          {data.ps.map((p) => (
            <button key={p.k} type="button" onClick={() => setSel(sel === p.k ? null : p.k)} className={cn("min-h-9 rounded-full border px-3 text-[11px] tracking-[0.11em] uppercase", sel === p.k ? "border-[color:var(--app-gold)] bg-[color:var(--app-gold)] text-[color:var(--app-bg)]" : "border-white/15")}>{PG[p.k]} {t(`p.${p.k}`)}</button>
          ))}
        </div>
        {cur && z ? (
          <section className="rounded-3xl border border-[color:var(--app-gold)]/40 bg-white/[0.03] p-5">
            <p className="text-[11px] tracking-[0.24em] text-[color:var(--app-gold)] uppercase">{t(`p.${cur.k}`)} · {tSign(z.sign)} {Math.floor(z.degree)}°</p>
            <p className="mt-2 font-display text-2xl leading-tight">{t(`m.${cur.k}.t`)}</p>
            {data.asc !== null && (() => { const h = ((Math.floor(cur.lon / 30) - Math.floor(data.asc! / 30) + 12) % 12) + 1; return <p className="mt-2 text-sm"><b className="font-medium">{t("house", { n: h })}</b> · {t(`h.${h}`)}</p>; })()}
            <p className="mt-2 text-sm leading-relaxed opacity-80">{t(`m.${cur.k}.s`)}</p>
            {data.asp.filter((x) => x.a === cur.k || x.b === cur.k).length > 0 && (
              <ul className="mt-4 space-y-1.5 text-sm">
                {data.asp.filter((x) => x.a === cur.k || x.b === cur.k).map((x, i) => {
                  const other = x.a === cur.k ? x.b : x.a;
                  return <li key={i} className="flex items-start gap-2"><span className="mt-1.5 h-2 w-2 shrink-0 rounded-full" style={{ background: x.c }} /><span><b className="font-medium">{t(`a.${x.k}.n`)}</b> {t("with", { p: t(`p.${other}`) })}: {t(`a.${x.k}.s`)}</span></li>;
                })}
              </ul>
            )}
          </section>
        ) : (
          <p className="text-center text-sm opacity-70">{t("hint")}</p>
        )}
        <div className="grid grid-cols-2 gap-2 text-xs opacity-80 sm:grid-cols-3">
          {ASPECTS.map((x) => <span key={x.k} className="flex items-center gap-2"><span className="h-0.5 w-5" style={{ background: x.c }} /> {t(`a.${x.k}.n`)}</span>)}
        </div>
      </div>
    </Gated>
  );
}
