"use client";
// 3D idea 19 (approved 22/12): the Venus passport as a real booklet. The leather cover opens, the pages turn (tap, swipe, arrows):
// who you are, your sky, your wardrobe, and the visas stamped by your signs. For your own and for the saved passports.
import { lightImg } from "@/lib/light-img";
import { useLocale, useTranslations } from "next-intl";
import { useRef, useState } from "react";
import type { Sign } from "@hov/astro/zodiac";
import { Mark } from "@/components/brand/Logo";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { useFeature } from "@/components/ui/SiteUi";
import { cn } from "@/lib/cn";
import { isSign, nextBirthday, type PassportCard } from "@/lib/passports";
import { PALETTES } from "@/lib/style";

const PAPER = "bg-[#F3EBDB] text-[#2C2028] [background-image:repeating-radial-gradient(circle_at_20%_10%,rgba(176,141,87,.10)_0_1px,transparent_1px_9px),repeating-radial-gradient(circle_at_90%_95%,rgba(122,46,82,.07)_0_1px,transparent_1px_8px)]";

export function PassportBook({ cards, emblems = {}, dark, className }: { cards: PassportCard[]; emblems?: Record<string, string>; dark?: boolean; className?: string }) {
  const t = useTranslations("Scenes.book");
  const ts = useTranslations("Style");
  const tn = useTranslations("Signs");
  const tin = useTranslations("SignsIn");
  const locale = useLocale();
  const on = useFeature("passportBook");
  const list = cards.filter((c) => isSign(c.venus));
  const [id, setId] = useState(list[0]?.id ?? "");
  const [k, setK] = useState(-1); // −1 = closed
  const x0 = useRef<number | null>(null);
  const c = list.find((x) => x.id === id) ?? list[0];
  if (!on || !c) return null;
  const v = c.venus as Sign;
  const born = new Date(`${c.date}T12:00:00Z`).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const bd = nextBirthday(c.date);
  const next = new Date(Date.now() + bd.days * 86_400_000).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" });
  const sky = ([["venus", c.venus], ["sun", c.sun], ["moon", c.moon], ["asc", c.asc]] as const).filter((x) => isSign(x[1])) as [string, Sign][];
  const no = `HOV ${c.date.replaceAll("-", "").slice(2)} ${v.slice(0, 3).toUpperCase()}`;
  const stamp = (i: number, s: Sign, a: string, b: string) => (
    <span key={`${a}${i}`} className={cn("flex h-[104px] w-[104px] flex-col items-center justify-center gap-0.5 rounded-full border-[3px] border-double text-center leading-tight mix-blend-multiply", ["border-[#7A2E52] text-[#7A2E52]", "border-[#2F5D8C] text-[#2F5D8C]", "border-[#8A6A33] text-[#8A6A33]", "border-[#3C6B4F] text-[#3C6B4F]"][i % 4])} style={{ transform: `rotate(${[-11, 8, 5, -7][i % 4]}deg)` }}>
      <span className="text-[9px]">{a}</span><Icon name={ZODIAC_ICONS[s]} className="h-6 w-6" /><span className="max-w-[84px] truncate text-[10px] font-medium">{b}</span>
    </span>
  );
  const head = (s: string) => <p className="border-b border-[#B08D57]/50 pb-2 text-[11px] text-[#8A6A33]">{s}</p>;
  const pages = [
    <div key="who" className="flex h-full flex-col">
      {head(t("p1"))}
      <div className="mt-4 flex gap-4">
        <span className="grid aspect-[3/4] w-[88px] shrink-0 place-items-center overflow-hidden rounded-md border border-[#B08D57]/60 bg-[#0C0B0D] text-[#D9BC84]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {emblems[v] ? <img {...lightImg(emblems[v], 128)} alt="" className="h-full w-full object-cover" /> : <Icon name={ZODIAC_ICONS[v]} className="h-10 w-10" />}
        </span>
        <dl className="min-w-0 space-y-2.5">
          {[[t("name"), c.name], [t("born"), born], [t("number"), no]].map(([a, b]) => <div key={a}><dt className="text-[10px] text-[#7A6A5A]">{a}</dt><dd className="text-sm leading-snug font-medium break-words">{b}</dd></div>)}
        </dl>
      </div>
      <p className="mt-5 font-display text-xl leading-snug">{ts(`${v}.archetype` as "aries.archetype")}</p>
      <p className="mt-1 font-display text-[15px] leading-snug italic">{ts(`${v}.essence` as "aries.essence")}</p>
      <p aria-hidden className="mt-auto overflow-hidden font-mono text-[9px] leading-relaxed whitespace-nowrap text-[#2C2028]/55">{`P<HOV${v.toUpperCase()}<<VENUS`.padEnd(40, "<")}<br />{`${c.date.replaceAll("-", "")}<${(c.sun ?? "xxx").slice(0, 3).toUpperCase()}<${(c.moon ?? "xxx").slice(0, 3).toUpperCase()}`.padEnd(40, "<")}</p>
    </div>,
    <div key="sky" className="flex h-full flex-col">
      {head(t("p2"))}
      <ul className="mt-3 flex-1 divide-y divide-[#B08D57]/30">
        {sky.map(([a, s]) => <li key={a} className="flex items-center gap-3 py-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-[#B08D57]/60"><Icon name={ZODIAC_ICONS[s]} className="h-5 w-5 text-[#7A2E52]" /></span><span className="min-w-0"><span className="block text-[11px] text-[#7A6A5A]">{t(`body.${a}`)}</span><span className="block font-display text-xl leading-tight">{tn(s)}</span></span></li>)}
      </ul>
    </div>,
    <div key="style" className="flex h-full flex-col">
      {head(t("p3"))}
      <div className="mt-4 flex h-20 overflow-hidden rounded-lg">{PALETTES[v].map((h, i) => <span key={h} style={{ background: h, flexGrow: [5, 3, 2][i] ?? 1 }} />)}</div>
      <p className="mt-4 text-[11px] text-[#7A6A5A]">{t("fabrics")}</p><p className="font-display text-lg leading-snug">{ts(`${v}.fabrics` as "aries.fabrics")}</p>
      <p className="mt-3 text-[11px] text-[#7A6A5A]">{t("signature")}</p><p className="font-display text-lg leading-snug">{ts(`${v}.signature` as "aries.signature")}</p>
    </div>,
    <div key="visa" className="flex h-full flex-col">
      {head(t("p4"))}
      <div className="grid flex-1 grid-cols-2 place-items-center gap-1 py-2">
        {sky.slice(0, 3).map(([a, s], i) => stamp(i, s, t(`body.${a}`), tn(s)))}
        {stamp(3, isSign(c.sun) ? c.sun : v, t("birthday", { n: bd.turns }), next)}
      </div>
      <p className="text-center text-[11px] text-[#7A6A5A]">{t("valid", { sign: tin(v) })}</p>
    </div>,
  ];
  const n = pages.length;
  const go = (d: number) => setK((p) => Math.max(-1, Math.min(n - 1, p + d)));
  const btn = cn("grid h-11 min-w-11 place-items-center rounded-full border px-3 text-sm disabled:opacity-30", dark ? "border-white/20" : "border-hairline hover:border-gold");
  return (
    <section aria-label={t("title")} className={cn("overflow-hidden rounded-[28px] p-5 sm:p-8", dark ? "border border-white/10 bg-white/[0.03]" : "bg-surface", className)}>
      <h3 className="font-display text-2xl leading-tight sm:text-3xl">{t("title")}</h3>
      <p className={cn("mt-2 max-w-md text-sm", dark ? "text-[color:var(--app-ink)]/65" : "text-muted")}>{t("lead")}</p>
      {list.length > 1 && (
        <div className="hov-noscrollbar -mx-1 mt-4 flex gap-2 overflow-x-auto px-1 pb-1">
          {list.map((x) => <button key={x.id} type="button" aria-pressed={x.id === c.id} onClick={() => { setId(x.id); setK(-1); }} className={cn("min-h-10 shrink-0 rounded-full border px-4 text-sm", x.id === c.id ? "border-[#C6A15B] bg-[#C6A15B]/15" : dark ? "border-white/15" : "border-hairline")}>{x.name}</button>)}
        </div>
      )}
      <div className="mx-auto mt-6 w-full max-w-[320px] touch-pan-y select-none [perspective:1500px]" onPointerDown={(e) => { x0.current = e.clientX; }} onPointerUp={(e) => { const x = x0.current; x0.current = null; if (x !== null && Math.abs(e.clientX - x) > 40) go(e.clientX < x ? 1 : -1); }}>
        <div className="relative aspect-[5/7] [transform-style:preserve-3d]">
          <div aria-hidden className="absolute inset-0 rounded-r-2xl rounded-l-md bg-[#4B1430] shadow-[0_34px_50px_-24px_rgba(0,0,0,.75)]" />
          {pages.map((p, i) => (
            <article key={`${c.id}-${i}`} inert={i !== k} className={cn("absolute inset-y-2 right-2 left-1 origin-left overflow-hidden rounded-r-xl p-5 pl-6 shadow-[inset_20px_0_26px_-20px_rgba(60,30,20,.6)] transition-transform duration-[900ms] ease-[cubic-bezier(.3,.7,.2,1)] [backface-visibility:hidden] motion-reduce:transition-none", PAPER)} style={{ transform: i < k ? "rotateY(-172deg)" : "none", zIndex: 40 - i }}>{p}</article>
          ))}
          <button type="button" onClick={() => setK(0)} tabIndex={k >= 0 ? -1 : 0} aria-label={t("open")} className="absolute inset-0 origin-left overflow-hidden rounded-r-2xl rounded-l-md text-[#E3C98F] transition-transform duration-[1100ms] ease-[cubic-bezier(.3,.7,.2,1)] [backface-visibility:hidden] motion-reduce:transition-none"
            style={{ transform: k >= 0 ? "rotateY(-176deg)" : "none", zIndex: k >= 0 ? 0 : 60, background: "radial-gradient(circle at 28% 18%, rgba(255,210,220,.22), transparent 42%), repeating-radial-gradient(circle at 60% 40%, #5A1839 0 2px, #54163590 2px 4px), #521535" }}>
            <span aria-hidden className="absolute inset-y-0 left-0 w-4 bg-[linear-gradient(90deg,#2c0a1a,#6d2448_70%,transparent)]" />
            <span aria-hidden className="absolute inset-4 left-7 rounded-xl border border-[#C9A46A]/60" />
            <span className="absolute inset-0 flex flex-col items-center justify-between py-12 pl-3"><span className="font-display text-lg">House of Venus</span><Mark className="h-24 w-24" /><span className="text-center"><span className="block font-display text-2xl">{t("cover")}</span><span className="mt-1 block text-xs text-[#E3C98F]/75">{c.name}</span></span></span>
          </button>
        </div>
      </div>
      <div className="mt-5 flex items-center justify-center gap-3">
        <button type="button" onClick={() => go(-1)} disabled={k < 0} aria-label={k === 0 ? t("close") : t("prev")} className={btn}>←</button>
        <span className="min-w-24 text-center text-sm">{k < 0 ? t("tap") : t("page", { a: k + 1, b: n })}</span>
        <button type="button" onClick={() => go(1)} disabled={k >= n - 1} aria-label={k < 0 ? t("open") : t("next")} className={btn}>→</button>
      </div>
    </section>
  );
}
