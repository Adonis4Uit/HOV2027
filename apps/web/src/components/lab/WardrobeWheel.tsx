"use client";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { ELEMENT_OF, SIGNS, type Sign } from "@hov/astro/zodiac";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { decanOf, decanSign, tensionOf, tensionScore, WHEEL, type WheelKey } from "@/lib/lab";
import { COLOURS, PALETTES } from "@/lib/style";
import { useLabChart } from "./useLabChart";

type Show = { wheel: boolean; tension: boolean; decans: boolean };

/**
 * The astral wardrobe: a wheel where each chart point dresses one part of the wardrobe (Venus the colours, the Ascendant
 * the outerwear and the line, the Moon the fabrics on the skin, Mars the bold pieces), the tension between Venus and the
 * Ascendant read as a hybrid outfit, and the three decans of the Venus sign as tailoring sub-archetypes.
 */
export function WardrobeWheel({ signs, cats, shop, show }: { signs: Record<string, string>; cats: Record<string, string>; shop: boolean; show: Show }) {
  const t = useTranslations("Lab");
  const ts = useTranslations("Style");
  const { pts, set, ready, hasChart } = useLabChart();
  const [sel, setSel] = useState<WheelKey>("venus");
  const signOf = (k: WheelKey): Sign => (k === "ascendant" ? (pts.ascendant ?? pts.venus) : pts[k]);
  const w = WHEEL.find((x) => x.key === sel)!;
  const s = signOf(sel);
  const asc = pts.ascendant ?? pts.venus;
  const kind = tensionOf(pts.venus, asc);
  const score = tensionScore[kind];
  const decan = pts.degree === null ? null : decanOf(pts.degree);
  const R = 150, C = 170;
  const arc = (i: number) => {
    const a0 = (i * 90 - 135) * (Math.PI / 180), a1 = ((i + 1) * 90 - 135) * (Math.PI / 180);
    const p = (a: number, r: number) => `${(C + r * Math.cos(a)).toFixed(1)} ${(C + r * Math.sin(a)).toFixed(1)}`;
    return `M ${p(a0, R)} A ${R} ${R} 0 0 1 ${p(a1, R)} L ${p(a1, 62)} A 62 62 0 0 0 ${p(a0, 62)} Z`;
  };
  const mid = (i: number, r: number) => {
    const a = (i * 90 - 90) * (Math.PI / 180);
    return [C + r * Math.cos(a), C + r * Math.sin(a)] as const;
  };
  const picker = (k: WheelKey) => (
    <label key={k} className="flex items-center gap-2 text-xs">
      <span className="w-24 shrink-0 tracking-[0.1em] text-muted uppercase">{t(`points.${k}.name`)}</span>
      <select value={signOf(k)} onChange={(e) => set(k, e.target.value)} className="h-10 min-w-0 flex-1 border border-hairline bg-transparent px-2 text-sm">
        {SIGNS.map((x) => <option key={x} value={x}>{signs[x]}</option>)}
      </select>
    </label>
  );

  return (
    <div data-sign-wait={ready ? undefined : ""} className="space-y-20">
      {show.wheel && (
        <section id="wheel" className="grid items-center gap-10 lg:grid-cols-[minmax(0,420px)_1fr]">
          <div>
            <svg viewBox="0 0 340 340" className="mx-auto w-full max-w-[420px]" role="group" aria-label={t("wheel.title")}>
              <defs>
                <radialGradient id="lab-core" cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#C6A15B" stopOpacity=".35" /><stop offset="1" stopColor="#C6A15B" stopOpacity="0" /></radialGradient>
              </defs>
              <circle cx={C} cy={C} r="166" fill="none" stroke="currentColor" strokeOpacity=".12" strokeDasharray="2 6" className="origin-center animate-[spin_90s_linear_infinite]" />
              {WHEEL.map((x, i) => {
                const [tx, ty] = mid(i, 108);
                const on = sel === x.key;
                return (
                  <g key={x.key} role="button" tabIndex={0} aria-pressed={on} onClick={() => setSel(x.key)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setSel(x.key)} className="cursor-pointer outline-none">
                    <path d={arc(i)} fill={x.colour} fillOpacity={on ? 0.9 : 0.16} stroke={x.colour} strokeOpacity={on ? 1 : 0.5} className="transition-all duration-500" style={{ transformOrigin: `${C}px ${C}px`, transform: on ? "scale(1.04)" : "none" }} />
                    <text x={tx} y={ty - 6} textAnchor="middle" fontSize="26" fill={on ? "#17151A" : "currentColor"} className="pointer-events-none">{x.glyph}</text>
                    <text x={tx} y={ty + 14} textAnchor="middle" fontSize="9" letterSpacing="1.6" fill={on ? "#17151A" : "currentColor"} className="pointer-events-none uppercase">{t(`points.${x.key}.name`)}</text>
                    <text x={tx} y={ty + 27} textAnchor="middle" fontSize="9" fill={on ? "#17151A" : "currentColor"} fillOpacity=".75" className="pointer-events-none">{signs[signOf(x.key)]}</text>
                  </g>
                );
              })}
              <circle cx={C} cy={C} r="60" fill="url(#lab-core)" />
              <text x={C} y={C + 4} textAnchor="middle" fontSize="40" fill="#C6A15B" className="font-display">{w.glyph}</text>
              <text x={C} y={C + 26} textAnchor="middle" fontSize="8" letterSpacing="2" fill="currentColor" fillOpacity=".6" className="uppercase">{t(`points.${sel}.dresses`)}</text>
            </svg>
            <div className="mx-auto mt-6 grid max-w-[420px] gap-2">
              {!hasChart && <p className="text-xs leading-relaxed text-muted">{t("wheel.noChart")} <Link href="/calculator" className="border-b border-current text-gold">{t("wheel.toCalc")}</Link></p>}
              {WHEEL.map((x) => picker(x.key))}
            </div>
          </div>
          <div key={`${sel}-${s}`} className="animate-[hov-fade-in_.5s_both]">
            <p className="flex items-center gap-2 text-[11px] tracking-[0.24em] text-gold uppercase"><Icon name={ZODIAC_ICONS[s]} className="h-4 w-4" /> {t(`points.${sel}.name`)} · {signs[s]}</p>
            <h2 className="mt-3 font-display text-[clamp(2.2rem,5vw,3.6rem)] leading-[0.98]">{t(`points.${sel}.title`)}</h2>
            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-muted">{t(`points.${sel}.text`)}</p>
            <dl className="mt-7 grid gap-5 sm:grid-cols-2">
              <div>
                <dt className="text-[11px] tracking-[0.18em] text-muted uppercase">{t(`points.${sel}.you`, { sign: signs[s]! })}</dt>
                <dd className="mt-2 text-[15px] leading-relaxed">{sel === "venus" ? ts(`${s}.essence`) : sel === "moon" ? ts(`${s}.fabrics`) : sel === "mars" ? ts(`${s}.signature`) : t(`line.${ELEMENT_OF[s]}`)}</dd>
              </div>
              <div>
                <dt className="text-[11px] tracking-[0.18em] text-muted uppercase">{t("wheel.palette")}</dt>
                <dd className="mt-2 flex gap-2">{COLOURS[s].map((c) => <span key={c} className="h-10 w-10 rounded-full ring-1 ring-hairline" style={{ background: c }} title={c} />)}</dd>
              </div>
            </dl>
            {shop && (
              <div className="mt-7 flex flex-wrap gap-2">
                {w.categories.map((c) => (
                  <Link key={c} href={`/shop?cat=${c}&venus=${s}`} className="inline-flex h-11 items-center gap-2 border border-ink px-5 text-[11px] tracking-[0.2em] uppercase transition hover:bg-ink hover:text-bg">{cats[c] ?? c} <Icon name="arrow" className="h-3.5 w-3.5" /></Link>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {show.tension && (
        <section id="tension" className="relative overflow-hidden rounded-[28px] border border-hairline p-7 md:p-12">
          <div aria-hidden className="absolute inset-y-0 left-0 w-1/2 opacity-25" style={{ background: `linear-gradient(90deg, ${PALETTES[pts.venus][1]}, transparent)` }} />
          <div aria-hidden className="absolute inset-y-0 right-0 w-1/2 opacity-25" style={{ background: `linear-gradient(270deg, ${PALETTES[asc][1]}, transparent)` }} />
          <div className="relative">
            <p className="text-[11px] tracking-[0.24em] text-gold uppercase">{t("tension.kicker")}</p>
            <h2 className="mt-3 max-w-2xl font-display text-[clamp(2rem,4.4vw,3.4rem)] leading-[0.98]">{t("tension.title", { a: signs[pts.venus]!, b: signs[asc]! })}</h2>
            {!pts.ascendant && <p className="mt-3 text-xs text-muted">{t("tension.noAsc")}</p>}
            <div className="mt-8 flex items-center gap-4">
              <span className="flex items-center gap-2 text-sm"><Icon name="venus" className="h-5 w-5 text-gold" /> {signs[pts.venus]}</span>
              <span className="relative h-2 flex-1 overflow-hidden rounded-full bg-ink/10">
                <span className="absolute inset-y-0 left-0 rounded-full bg-[linear-gradient(90deg,#6E1F2B,#C6A15B)] transition-[width] duration-1000" style={{ width: `${score}%` }} />
              </span>
              <span className="flex items-center gap-2 text-sm">{signs[asc]} <Icon name="ascendant" className="h-5 w-5 text-gold" /></span>
            </div>
            <p className="mt-2 text-center text-[11px] tracking-[0.18em] text-muted uppercase">{t(`tension.kind.${kind}.label`)} · {score}%</p>
            <p className="mx-auto mt-5 max-w-2xl text-center text-[15px] leading-relaxed">{t(`tension.kind.${kind}.text`)}</p>
            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {([["fabric", ts(`${pts.venus}.fabrics`)], ["line", t(`line.${ELEMENT_OF[asc]}`)], ["bridge", t(`tension.kind.${kind}.bridge`)]] as const).map(([k, v]) => (
                <div key={k} className="rounded-3xl border border-hairline bg-bg/70 p-5 backdrop-blur">
                  <p className="text-[11px] tracking-[0.18em] text-gold uppercase">{t(`tension.${k}`)}</p>
                  <p className="mt-2 text-sm leading-relaxed">{v}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {show.decans && (
        <section id="decans">
          <p className="text-[11px] tracking-[0.24em] text-gold uppercase">{t("decans.kicker")}</p>
          <h2 className="mt-3 max-w-2xl font-display text-[clamp(2rem,4.4vw,3.4rem)] leading-[0.98]">{t("decans.title", { sign: signs[pts.venus]! })}</h2>
          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-muted">{decan === null ? t("decans.noDegree") : t("decans.yours", { n: decan + 1, deg: Math.floor(pts.degree ?? 0) })}</p>
          <ul className="mt-8 grid gap-4 md:grid-cols-3">
            {([0, 1, 2] as const).map((d) => {
              const tone = decanSign(pts.venus, d);
              const on = decan === d;
              return (
                <li key={d} className={cn("relative overflow-hidden rounded-3xl border p-6 transition duration-500", on ? "border-gold shadow-[0_30px_70px_-40px_rgba(198,161,91,.8)]" : "border-hairline")}>
                  <span aria-hidden className="absolute -top-8 -right-8 h-28 w-28 rounded-full opacity-40 blur-2xl" style={{ background: PALETTES[tone][1] }} />
                  <p className="relative flex items-center justify-between text-[11px] tracking-[0.19em] text-muted uppercase"><span>{t("decans.n", { n: d + 1 })} · {d * 10}°–{d * 10 + 10}°</span>{on && <span className="rounded-full bg-gold px-2 py-0.5 text-[11px] text-[#17151A]">{t("decans.you")}</span>}</p>
                  <h3 className="relative mt-3 flex items-center gap-2 font-display text-2xl leading-tight"><Icon name={ZODIAC_ICONS[tone]} className="h-5 w-5 text-gold" /> {d === 0 ? t("decans.pure", { sign: signs[pts.venus]! }) : t("decans.tone", { sign: signs[tone]! })}</h3>
                  <p className="relative mt-3 text-sm leading-relaxed text-muted">{t(`decans.d${d}`)}</p>
                  <p className="relative mt-3 text-sm leading-relaxed"><span className="text-gold">+</span> {ts(`${tone}.signature`)}</p>
                  <p className="relative mt-1 text-xs text-muted">{ts(`${tone}.fabrics`)}</p>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
