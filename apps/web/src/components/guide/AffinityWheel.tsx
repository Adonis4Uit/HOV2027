"use client";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { useEffect, useState } from "react";
import { emblemSrc } from "@/components/ui/SignGlyph";
import { useSiteUi } from "@/components/ui/SiteUi";
import { useRouter } from "@/i18n/navigation";

type Rel = "self" | "harmony" | "complement" | "magnetic" | "other";

/** The zodiac as a wheel of emblems: lines from this Venus to the signs it meets; hover tells how. */
export function AffinityWheel({ sign, harmony, complement, opposite, names, labels }: { sign: Sign; harmony: Sign[]; complement: Sign[]; opposite: Sign; names: Record<string, string>; labels: { harmony: string; complement: string; magnetic: string; hint: string; hintTouch?: string; open?: string } }) {
  const router = useRouter();
  const { emblems } = useSiteUi();
  const [hover, setHover] = useState<Sign | null>(null);
  const [touch, setTouch] = useState(false);
  const [leaving, setLeaving] = useState(false);
  useEffect(() => setTouch(window.matchMedia("(hover: none)").matches), []);
  const go = (s: Sign) => {
    setLeaving(true);
    window.setTimeout(() => router.push(`/venus/${s}`), 320);
  };
  const rel = (s: Sign): Rel => (s === sign ? "self" : harmony.includes(s) ? "harmony" : complement.includes(s) ? "complement" : s === opposite ? "magnetic" : "other");
  const C = 250, R = 190;
  const pos = (s: Sign) => {
    const a = ((SIGNS.indexOf(s) - SIGNS.indexOf(sign)) * 30 - 90) * (Math.PI / 180);
    return { x: C + R * Math.cos(a), y: C + R * Math.sin(a) };
  };
  const me = pos(sign);
  const color: Record<Rel, string> = { self: "#C9A46A", harmony: "#C9A46A", complement: "#9AA5B8", magnetic: "#9B3A5E", other: "transparent" };
  const h = hover ? rel(hover) : null;
  return (
    <>
    <div className="relative mx-auto w-full max-w-[520px]">
      <svg viewBox="0 0 500 500" className="w-full overflow-visible">
        <circle cx={C} cy={C} r={R} fill="none" stroke="currentColor" strokeOpacity={0.12} />
        <circle cx={C} cy={C} r={R - 46} fill="none" stroke="currentColor" strokeOpacity={0.06} strokeDasharray="2 6" className="animate-[hov-spin_90s_linear_infinite]" style={{ transformOrigin: "250px 250px" }} />
        {SIGNS.filter((s) => rel(s) !== "self" && rel(s) !== "other").map((s) => {
          const p = pos(s);
          const r = rel(s);
          const on = !hover || hover === s;
          return (
            <line key={s} x1={me.x} y1={me.y} x2={p.x} y2={p.y} stroke={color[r]} strokeWidth={r === "magnetic" ? 2 : 1.4} strokeDasharray={r === "complement" ? "5 6" : undefined}
              style={{ opacity: on ? 0.9 : 0.15, transition: "opacity .4s", strokeDashoffset: 0 }} />
          );
        })}
        <text x={C} y={C - 8} textAnchor="middle" className="fill-current font-display" style={{ fontSize: 28 }}>{names[hover ?? sign]}</text>
        <text x={C} y={C + 22} textAnchor="middle" className="fill-current" style={{ fontSize: 10, letterSpacing: 3, opacity: 0.6, textTransform: "uppercase" }}>
          {h === "harmony" ? labels.harmony.split(":")[0] : h === "complement" ? labels.complement.split(":")[0] : h === "magnetic" ? labels.magnetic.split(":")[0] : ""}
        </text>
      </svg>
      {SIGNS.map((s) => {
        const p = pos(s);
        const r = rel(s);
        const big = r === "self";
        return (
          <button
            key={s}
            type="button"
            onMouseEnter={() => setHover(s)}
            onMouseLeave={() => window.matchMedia("(hover: hover)").matches && setHover(null)}
            onFocus={() => setHover(s)}
            onBlur={() => setHover(null)}
            onClick={() => {
              // Touch screens have no hover: the first tap shows the bond, the second opens the sign.
              if (hover !== s && touch) return setHover(s);
              if (s !== sign) go(s);
            }}
            aria-label={names[s]}
            className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full transition-transform duration-500 hover:scale-125 ${touch && hover === s && s !== sign ? "scale-125 ring-2 ring-gold ring-offset-2 ring-offset-bg" : ""}`}
            style={{ left: `${(p.x / 500) * 100}%`, top: `${(p.y / 500) * 100}%`, width: big ? "17%" : "11%", opacity: r === "other" ? 0.35 : 1, filter: big ? "drop-shadow(0 0 18px rgba(201,164,106,.6))" : undefined }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={emblems?.[s] || emblemSrc(s)} alt="" className="aspect-square w-full object-contain" />
          </button>
        );
      })}
    </div>
    {touch && hover && hover !== sign && (
      <div className="mt-4 flex justify-center">
        <button type="button" onClick={() => go(hover)} className="inline-flex h-10 animate-[hov-fade_.4s_both] items-center gap-2 rounded-full bg-ink px-5 text-[10px] tracking-[0.22em] text-bg uppercase">
          {leaving && <span className="h-3 w-3 animate-spin rounded-full border border-bg border-t-transparent" />}
          {labels.open ?? "Open"} · {names[hover]} →
        </button>
      </div>
    )}
    <p className="mt-4 text-center text-[10px] tracking-[0.24em] text-muted uppercase">{touch && labels.hintTouch ? labels.hintTouch : labels.hint}</p>
    </>
  );
}
