"use client";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { useTranslations } from "next-intl";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useBirth } from "@/components/auth/useBirth";
import { useMyChart } from "@/components/hovapp/useMyChart";
import { Icon } from "@/components/icons/Icon";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { tensionOf } from "@/lib/lab";
import { lightImg } from "@/lib/light-img";
import { type Portrait, portraitOf } from "@/lib/portrait";
import { type LocalTraits, swatchStyle } from "@/lib/venus-traits";

const BTN = "inline-flex min-h-14 items-center justify-center gap-3 rounded-full bg-[#7A1E4E] px-8 text-[17px] text-[#FBEFE6] transition-colors hover:bg-[#8f255c]";

type TestT = { yes: string; some: string; no: string; of: string; back: string; again: string; score: string; looks: string; q: string[]; r: { t: string; x: string }[] };
/** V15: ten questions about the wardrobe, yes / sometimes / no, four results. Nothing is saved. */
export function WardrobeTest({ t, base, app }: { t: TestT; base: string; app?: boolean }) {
  const { chart } = useMyChart(), [a, setA] = useState<number[]>([]), n = a.length, done = n >= t.q.length, sum = a.reduce((x, y) => x + y, 0), r = t.r[sum < 7 ? 0 : sum < 12 ? 1 : sum < 17 ? 2 : 3]!, line = app ? "border-white/15" : "border-hairline", box = useRef<HTMLDivElement>(null), v = chart?.venus.sign;
  return (
    <div ref={box} aria-live="polite" className={cn("rounded-[26px] border p-6 sm:p-10", line)}>
      <div aria-hidden className="h-1.5 overflow-hidden rounded-full bg-current/10"><span className="block h-full rounded-full bg-[#C9A46A] transition-[width] duration-500" style={{ width: `${(n / t.q.length) * 100}%` }} /></div>
      {!done ? <>
        <p className="mt-6 text-[15px] opacity-70">{t.of.replace("{n}", String(n + 1))}</p>
        <h2 className="mt-2 min-h-[4.6em] max-w-3xl font-display text-[clamp(1.75rem,5.2vw,3rem)] leading-[1.08] sm:min-h-[3.3em]">{t.q[n]}</h2>
        <div className="mt-6 grid gap-3 sm:grid-cols-3">{([[t.yes, 2], [t.some, 1], [t.no, 0]] as const).map(([k, p]) => <button key={p} type="button" onClick={() => setA([...a, p])} className={cn("min-h-16 rounded-2xl border px-5 text-[18px] transition-colors hover:border-gold hover:bg-gold/10", line)}>{k}</button>)}</div>
        <button type="button" disabled={!n} onClick={() => setA(a.slice(0, -1))} className="mt-5 min-h-12 text-[16px] underline underline-offset-[6px] disabled:invisible">{t.back}</button>
      </> : <>
        <p className="mt-6 font-display text-3xl text-gold">{t.score.replace("{n}", String(sum))}</p>
        <h2 className="mt-3 max-w-3xl font-display text-[clamp(2.1rem,6vw,3.6rem)] leading-[1]">{r.t}</h2><p className="mt-5 max-w-2xl text-[18px] leading-relaxed">{r.x}</p>
        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3"><Link href={v ? `${base}/${v}/looks` : `${base}/looks`} className={BTN}>{t.looks}<Icon name="arrow" className="h-4 w-4" /></Link><button type="button" onClick={() => setA([])} className="min-h-12 text-[16px] underline underline-offset-[6px]">{t.again}</button></div>
      </>}
    </div>
  );
}

const rgb = (h: string) => { const v = parseInt(h.slice(1, 7), 16); return [v >> 16, (v >> 8) & 255, v & 255] as const; };
const far = (a: string, b: string) => { const [r, g, c] = rgb(a), [x, y, z] = rgb(b); return Math.hypot(r - x, (g - y) * 1.3, c - z); };
type CmpT = { a: string; b: string; mine: string; colours: string; fabrics: string; pieces: string; jewels: string; meet: string; bridge: string; date: string };
/** V19: two Venuses side by side, and the two colours of theirs that are closest. */
export function CompareVenus({ t, traits, looks, signs, words, app, night }: { t: CmpT; traits: Record<Sign, LocalTraits>; looks: Record<Sign, string>; signs: Record<string, string>; words: Record<Sign, { pieces: string; jewels: string }>; app?: boolean; night?: boolean }) {
  const tl = useTranslations("Lab.tension"), { chart, ready } = useMyChart(), touched = useRef(false), [a, setA] = useState<Sign>("taurus"), [b, setB] = useState<Sign>("scorpio"), line = app ? "border-white/15" : "border-hairline";
  useLayoutEffect(() => { if (chart && !touched.current) { setA(chart.venus.sign); if (chart.venus.sign === "scorpio") setB("taurus"); } }, [chart]);
  const A = traits[a], B = traits[b], kind = tensionOf(a, b), cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
  const plain = (x: LocalTraits) => { const l = x.colours.slice(0, 6), p = l.filter((c) => !c.img && !c.fx); return p.length ? p : l; };
  const pair = plain(A).flatMap((x) => plain(B).map((y) => ({ x, y, d: far(x.hex, y.hex) }))).sort((m, n) => m.d - n.d)[0]!;
  const Pick = ({ now, set, label }: { now: Sign; set: (s: Sign) => void; label: string }) => <div role="group" aria-label={label}><p className="text-[15px] opacity-70">{label}{chart?.venus.sign === now && ` · ${t.mine}`}</p><div className="mt-2 grid grid-cols-6 gap-1.5 sm:gap-2">{SIGNS.map((s) => <button key={s} type="button" aria-pressed={s === now} aria-label={signs[s]} title={signs[s]} onClick={() => { touched.current = true; set(s); }} className={cn("grid min-h-12 place-items-center rounded-xl border transition-colors", s === now ? "border-[#C9A46A] bg-[#C9A46A]/20" : cn(line, "hover:border-gold"))}><SignGlyph sign={s} variant="line" className="h-5 w-5 text-gold" /></button>)}</div></div>;
  const rows: [string, (s: Sign, x: LocalTraits) => React.ReactNode][] = [
    [t.colours, (_, x) => <span className="flex flex-wrap gap-1.5 sm:gap-2">{x.colours.slice(0, 6).map((c, i) => <span key={i} title={c.name} className={cn("h-9 w-9 rounded-full border sm:h-12 sm:w-12", line)} style={swatchStyle(c)} />)}</span>],
    [t.fabrics, (_, x) => x.fabrics.slice(0, 4).map((f) => f.name).join(", ")], [t.pieces, (s) => cap(words[s].pieces)], [t.jewels, (s) => cap(words[s].jewels)],
  ];
  return (
    <div data-sign-wait={ready ? undefined : ""}>
      <div className="grid gap-6 md:grid-cols-2 md:gap-10"><Pick now={a} set={setA} label={t.a} /><Pick now={b} set={setB} label={t.b} /></div>
      <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-6">{([[a, 0], [b, 1]] as const).map(([s, i]) => <figure key={i} className="min-w-0">{/* eslint-disable-next-line @next/next/no-img-element */}<img {...lightImg(looks[s], 640)} alt="" className="aspect-[3/4] w-full rounded-[20px] object-cover object-top" /><figcaption className="mt-3 flex items-center gap-2.5 font-display text-[clamp(1.6rem,6vw,3rem)] leading-none"><SignGlyph sign={s} variant="line" className="h-6 w-6 shrink-0 text-gold sm:h-8 sm:w-8" />{signs[s]}</figcaption></figure>)}</div>
      <dl className="mt-8">{rows.map(([k, f]) => <div key={k} className={cn("border-t py-5", line)}><dt className="text-[15px] text-gold">{k}</dt><dd className="mt-2 grid grid-cols-2 gap-4 text-[16.5px] leading-relaxed sm:gap-6"><div className="min-w-0">{f(a, A)}</div><div className="min-w-0">{f(b, B)}</div></dd></div>)}</dl>
      <div className="mt-6 overflow-hidden rounded-[24px] bg-[#7A1E4E] text-[#FBEFE6] md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]"><div aria-hidden className="flex h-32 md:h-auto"><span className="flex-1" style={swatchStyle(pair.x)} /><span className="flex-1" style={swatchStyle(pair.y)} /></div><div className="p-6 sm:p-9"><p className="text-[15px] text-white/75">{t.meet}: {[pair.x.name, pair.y.name].filter(Boolean).join(" + ").toLowerCase()}</p><h2 className="mt-2 font-display text-[clamp(2rem,5vw,3rem)] leading-none">{tl(`kind.${kind}.label`)}</h2><p className="mt-4 text-[17px] leading-relaxed text-white/90">{tl(`kind.${kind}.text`)}</p><p className="mt-4 text-[17px] leading-relaxed"><span className="text-white/75">{t.bridge}: </span>{tl(`kind.${kind}.bridge`)}</p>{night && <Link href="/date-night" className="mt-5 inline-flex min-h-12 items-center gap-2.5 text-[16px] underline underline-offset-[6px]">{t.date}<Icon name="arrow" className="h-4 w-4" /></Link>}</div></div>
    </div>
  );
}

/** V13: which planets touch the visitor's own Venus, from the birth data already known. */
export function MyAspects({ t, words, names, portrait, app }: { t: { yours: string; none: string; need: string; add: string; kind: Record<string, string> }; words: Record<string, string[]>; names: Record<string, string>; portrait: string | null; app?: boolean }) {
  const birth = useBirth(), [sky, setSky] = useState<Portrait | null>(null), cityId = birth.city?.id;
  useEffect(() => { if (!birth.ready || !birth.date) return; let off = false; void portraitOf({ date: birth.date, time: cityId && birth.time ? birth.time : undefined, cityId }).then((p) => { if (!off) setSky(p); }).catch(() => {}); return () => { off = true; }; }, [birth.ready, birth.date, birth.time, cityId]);
  const line = app ? "border-white/20" : "border-white/20";
  return (
    <div className="rounded-[26px] bg-[radial-gradient(120%_90%_at_85%_0%,#3a1230_0%,#160d14_60%)] p-6 text-[#F3E9DD] sm:p-10"><h2 className="font-display text-[clamp(2rem,5.6vw,3.2rem)] leading-none">{t.yours}</h2>
      {!birth.date ? <><p className="mt-4 max-w-xl text-[17px] leading-relaxed text-white/80">{t.need}</p>{portrait && <Link href={portrait} className="mt-6 inline-flex min-h-14 items-center gap-3 rounded-full bg-[#C9A46A] px-8 text-[17px] text-[#1A0A14] hover:bg-[#d8b67e]">{t.add}<Icon name="arrow" className="h-4 w-4" /></Link>}</> : !sky ? <div className="mt-6 h-32 animate-pulse rounded-2xl bg-white/5" aria-busy /> : !sky.venus.length ? <p className="mt-4 max-w-xl text-[17px] leading-relaxed text-white/80">{t.none}</p>
        : <ul className="mt-6">{sky.venus.slice(0, 5).map((x) => <li key={x.body + x.type} className={cn("grid gap-x-10 gap-y-2 border-t py-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]", line)}><p className="font-display text-[clamp(1.5rem,4vw,2rem)] leading-tight">{names.Venus} + {names[x.body]}<span className="mt-1 block font-sans text-[15px] text-[#E8CB8F]">{t.kind[x.type]}</span></p><p className="text-[17px] leading-relaxed text-white/85">{words[x.body]?.[x.type === "square" || x.type === "opposition" ? 1 : 0]} <span className="text-[#E8CB8F]">{words[x.body]?.[2]}</span></p></li>)}</ul>}
    </div>
  );
}
