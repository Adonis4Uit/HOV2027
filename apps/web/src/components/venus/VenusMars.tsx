"use client";
// C22 (switch «venusMars»): what attracts you (Venus) and what you do to get it (Mars), on one page.
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useChart } from "@/components/cycles/chart";
import { PlanetDot } from "@/components/cycles/HousesRing";
import { lineOf, Night, useBorn } from "@/components/cycles/kit";
import { H2 } from "@/components/cycles/look";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { signAt } from "@/lib/born";
import { cn } from "@/lib/cn";
import { signGap, venusMarsLook } from "@/lib/venus-rooms";
import { Garment } from "./Garment";
import { type RoomData, SignRing, useNames } from "./rooms";

/** The two planets on the circle of the twelve signs, joined by a gold thread. */
function Pair({ v, m, label }: { v: number; m: number; label: string }) {
  const p = (i: number, r: number) => { const a = ((i * 30 + 15 - 90) * Math.PI) / 180; return [Math.round(Math.cos(a) * r * 10) / 10, Math.round(Math.sin(a) * r * 10) / 10] as const; }, [vx, vy] = p(v, v === m ? 88 : 78), [mx, my] = p(m, v === m ? 50 : 78);
  return (
    <svg viewBox="-112 -112 224 224" role="img" aria-label={label} className="mx-auto block w-full max-w-[380px]">
      <circle r="104" fill="none" stroke="#fff" strokeOpacity=".16" /><circle r="78" fill="none" stroke="#fff" strokeOpacity=".1" />
      {SIGNS.map((s, i) => { const a = ((i * 30 - 90) * Math.PI) / 180; return <path key={s} d={`M${(Math.cos(a) * 97).toFixed(1)} ${(Math.sin(a) * 97).toFixed(1)}L${(Math.cos(a) * 104).toFixed(1)} ${(Math.sin(a) * 104).toFixed(1)}`} stroke="#fff" strokeOpacity=".35" />; })}
      <path d={`M${vx} ${vy}Q0 0 ${mx} ${my}`} fill="none" stroke="#E8CB8F" strokeWidth="1.6" strokeDasharray="3 4" />
      {([["#E7A6B4", vx, vy, "M0 -8.5a4.6 4.6 0 1 0 .01 0M0 .7V9M-3.8 5H3.8"], ["#D0603F", mx, my, "M-1.8 -2.6a4.8 4.8 0 1 0 .01 0M1.6 -1.4 7 -6.8M2.8 -7H7.1V-2.7"]] as const).map(([c, x, y, d]) => <g key={c} transform={`translate(${x} ${y})`} className="transition-transform duration-700 motion-reduce:transition-none"><circle r="17" fill={c} /><path d={d} fill="none" stroke="#1c1016" strokeWidth="1.9" strokeLinecap="round" /></g>)}
    </svg>
  );
}
export function VenusMars({ marsPage, ...d }: RoomData & { marsPage?: boolean }) {
  const t = useTranslations("VenusMars"), n = useNames(), b = useBorn(), c = useChart(b.born), mv = c ? signAt(c.lon.Venus) : undefined, mm = c ? signAt(c.lon.Mars) : undefined, [q, setQ] = useState<{ v?: Sign; m?: Sign }>({}), v = q.v ?? mv ?? "libra", m = q.m ?? mm ?? "aries", line = lineOf(d.app);
  useEffect(() => { const u = new URLSearchParams(location.search), s = (k: string) => { const x = u.get(k); return x && (SIGNS as readonly string[]).includes(x) ? (x as Sign) : undefined; }; const nv = s("venus"), nm = s("mars"); if (nv || nm) setQ({ v: nv, m: nm }); }, []);
  const gap = String(signGap(SIGNS.indexOf(v), SIGNS.indexOf(m))) as "0", yours = !!mv && v === mv && m === mm, look = venusMarsLook(v, m, d.traits[v].colours.slice(0, 6));
  const side = (body: "Venus" | "Mars", s: Sign, title: string, name: string, text: string) => <div className="min-w-0"><div className="flex items-center gap-4"><PlanetDot body={body} className="h-14 w-14 text-[27px]" /><div className="min-w-0"><h2 className="font-display text-[clamp(1.8rem,5vw,2.7rem)] leading-[1.03]">{title}</h2><p className="mt-1 text-[16.5px] text-gold">{name}</p></div></div><p key={s} className="mt-5 text-[19px] leading-relaxed">{text}</p></div>;
  return (
    <div className="space-y-14 md:space-y-20">
      <div>
        <Night b={b} title={t("title")} lead={t("lead")} button={t("go")} dateOnly glow="#5a1f2c" art={<Pair v={SIGNS.indexOf(v)} m={SIGNS.indexOf(m)} label={`${t("vIn", { sign: d.signsIn[v] })}, ${t("mIn", { sign: d.signsIn[m] })}`} />}>
          {c && <div className="mt-4"><p className="font-display text-[clamp(2.6rem,8vw,4.6rem)] leading-[0.95] text-balance">{t(`r.${gap}.n`)}</p><p className="mt-5 text-[18px] leading-relaxed text-[#F0DDBB]">{t("vIn", { sign: d.signsIn[v] })}<br />{t("mIn", { sign: d.signsIn[m] })}</p>{yours ? <p className="mt-3 text-[16px] text-white/70">{t("yours")}</p> : <button type="button" onClick={() => setQ({})} className="mt-3 inline-flex min-h-12 items-center text-[16px] text-[#E8CB8F] underline underline-offset-[6px]">{t("mine")}</button>}</div>}
        </Night>
        <div className="mt-4 grid gap-4 rounded-[22px] bg-[#160d14] p-4 text-[#F3E9DD] lg:grid-cols-2 lg:gap-8 lg:p-6">{([["pickV", "v", v, mv], ["pickM", "m", m, mm]] as const).map(([l, k, s, own]) => <div key={k}><p className="mb-3 text-[16px] text-white/80">{t(l)}</p><SignRing now={s} pick={(x) => setQ({ v, m, [k]: x })} names={d.signs} label={t(l)} mine={own} className="md:grid-cols-6" /></div>)}</div>
      </div>
      <section aria-live="polite" className="grid gap-12 md:grid-cols-2 md:gap-16">{side("Venus", v, t("want"), t("vIn", { sign: d.signsIn[v] }), t(`s.${v}.v`))}{side("Mars", m, t("get"), t("mIn", { sign: d.signsIn[m] }), t(`s.${m}.m`))}</section>
      <section aria-live="polite" className={cn("grid gap-6 border-y py-10 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-14", line)}><div><p className="text-[16.5px] text-gold">{t("between")}</p><h2 className={cn(H2, "mt-1")}>{t(`r.${gap}.n`)}</h2></div><div className="min-w-0"><p className="text-[19px] leading-relaxed">{t(`r.${gap}.d`)}</p><p className="mt-5 text-[17.5px] leading-relaxed"><span className="block font-display text-2xl">{t("tryT")}</span><span className="mt-1.5 block">{t(`r.${gap}.t`)}</span></p></div></section>
      <section><h2 className={H2}>{t("lookT")}</h2><p className="mt-4 max-w-2xl text-[17.5px] leading-relaxed">{t("lookX")}</p>
        <div className="mt-7 grid gap-3 rounded-[24px] bg-[#F4ECDF] p-4 text-[#2A1A20] sm:p-8 md:grid-cols-2 md:gap-8">{([["venus", look.slice(0, -2)], ["mars", look.slice(-2)]] as const).map(([k, ps]) => <div key={k} className="min-w-0"><p className="font-display text-2xl">{t(k)}</p><ul className="mt-3 grid grid-cols-2 gap-3 sm:gap-6">{ps.map((p) => <li key={p.id} className="min-w-0 text-center"><Garment p={p} className="mx-auto aspect-square w-full max-w-40" /><span className="mt-2 block text-[15.5px] leading-tight">{n.name(p)}</span><span className="block text-[14.5px] leading-tight opacity-70">{n.cloth(p)}</span></li>)}</ul></div>)}</div>
        <div className="mt-4 flex flex-wrap gap-x-8"><Link href={d.app ? `/hovapp/venus/${v}` : `/venus/${v}`} className="inline-flex min-h-12 items-center gap-2.5 text-[16.5px] text-gold underline underline-offset-[6px]">{t("venusPage")}<Icon name="arrow" className="h-4 w-4" /></Link>{marsPage && <Link href={d.app ? `/hovapp/mars?sign=${m}` : `/astrology/mars/${m}`} className="inline-flex min-h-12 items-center gap-2.5 text-[16.5px] text-gold underline underline-offset-[6px]">{t("marsPage")}<Icon name="arrow" className="h-4 w-4" /></Link>}</div></section>
    </div>
  );
}
