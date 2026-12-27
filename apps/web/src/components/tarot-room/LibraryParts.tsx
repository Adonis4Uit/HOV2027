"use client";
import { CardName } from "@/components/matrix/CardName";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { CardImage } from "@/components/matrix/CardImage";
import { useOracle } from "@/components/matrix/OracleProvider";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { useFeature } from "@/components/ui/SiteUi";
import { deckRatio, isClassic } from "@/lib/decks";
import { boundsOf, GROUPS, type Room, type Spread } from "@/lib/spreads";
import { pickLang } from "@/lib/tarot";
import { CardOpen } from "@/components/tarot/CardSigns";
import { SpreadMap } from "./kit";

function Face({ n, className, sizes = "160px" }: { n: number; className?: string; sizes?: string }) {
  const { arcanum, deck } = useOracle(), a = arcanum(n), c = isClassic(deck);
  return <span className={cn("relative block overflow-hidden rounded-[10px] bg-[#F3EEE6] shadow-[0_18px_36px_-20px_rgba(20,8,16,.6)]", className)} style={{ aspectRatio: deckRatio(deck) }}>{a.image && <CardImage src={a.image} alt="" sizes={sizes} fit={c ? "contain" : "cover"} />}</span>;
}

/** Every spread of the house: where the cards go and what each place asks. */
export function SpreadBook({ rooms, app }: { rooms: { room: Room; spreads: Spread[] }[]; app?: boolean }) {
  const t = useTranslations("TarotRoom"), lang = pickLang(useLocale()), all = rooms.flatMap((r) => r.spreads), [id, setId] = useState(all.find((s) => s.pos.length === 5)?.id ?? all[0]?.id), s = all.find((x) => x.id === id) ?? all[0];
  if (!s) return null;
  const b = boundsOf(s.pos), gx = 1.16, gy = 1.12, W = ((b.w - 1) * gx + 1) * 10, H = ((b.h - 1) * gy + 1) * 15;
  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
      <div className="min-w-0">
        {rooms.map((r) => r.spreads.length > 0 && (
          <div key={r.room} className="mb-8">
            <h3 className="font-display text-[1.7rem] leading-tight">{t(`${r.room}.name`)}</h3>
            {GROUPS[r.room].map((g) => { const l = r.spreads.filter((x) => x.group === g); return l.length > 0 && <div key={g} className="mt-4"><p className="text-[15.5px] text-muted">{t(`groups.${g}`)}</p><div className="mt-2 flex flex-wrap gap-2">{l.map((x) => <button key={x.id} type="button" aria-pressed={x.id === s.id} onClick={() => setId(x.id)} className={cn("min-h-11 rounded-full border px-4 text-left text-[16px] leading-tight transition-colors", x.id === s.id ? "border-ink bg-ink text-bg" : "border-hairline hover:border-gold")}>{x.name[lang]}</button>)}</div></div>; })}
          </div>
        ))}
      </div>
      <div key={s.id} className="hov-rise min-w-0 self-start rounded-[28px] bg-[#21101c] p-6 lg:sticky lg:top-40 text-[#F3E9DD] sm:p-9">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="min-w-0"><h3 className="font-display text-[clamp(1.9rem,4.4vw,2.8rem)] leading-[1.02]">{s.name[lang]}</h3><p className="mt-2 max-w-md text-[16.5px] leading-relaxed text-white/80">{s.when[lang]}</p></div>
          <span className="text-[16px] text-[#E3C98F]">{t("n", { n: s.pos.length })}</span>
        </div>
        <svg viewBox={`-1 -1 ${(W + 2).toFixed(1)} ${(H + 2).toFixed(1)}`} aria-hidden className="mx-auto mt-7 h-[clamp(170px,38vw,300px)] max-w-full">
          {s.pos.map((p, i) => { const x = (p.x - 0.5 - b.x0) * gx * 10, y = (p.y - 0.5 - b.y0) * gy * 15, cx = +(x + 5).toFixed(1), cy = +(y + 7.5).toFixed(1); return <g key={i} transform={p.r ? `rotate(${p.r} ${cx} ${cy})` : undefined}><rect x={x.toFixed(1)} y={y.toFixed(1)} width="10" height="15" rx="1.1" className="fill-[#3a1a31] stroke-[#C9A46A]" strokeWidth=".35" /><text x={p.r ? cx + 0 : cx} y={p.r ? cy - 4.2 : cy} dy=".34em" textAnchor="middle" fontSize="4.6" transform={p.r ? `rotate(${-p.r} ${cx} ${cy - 4.2})` : undefined} className="fill-[#F0D9A4] font-display">{i + 1}</text></g>; })}
        </svg>
        <ol className={cn("mt-7 grid gap-x-8", s.pos.length > 4 && "sm:grid-cols-2")}>{s.pos.map((p, i) => <li key={i} className="grid grid-cols-[1.6rem_minmax(0,1fr)] gap-2 border-t border-white/15 py-3 text-[16.5px] leading-snug"><span className="font-display text-[1.2rem] leading-none text-[#E3C98F]">{i + 1}</span><span>{p.name[lang]}<span className="block text-[15.5px] text-white/70">{p.hint[lang]}</span></span></li>)}</ol>
        <Link href={`${s.room === "couture" ? (app ? "/hovapp/couture" : "/tarot/couture") : app ? "/hovapp/oracle" : "/tarot"}#room-${s.id}`} className="mt-7 inline-flex min-h-13 items-center gap-3 rounded-full bg-[#C9A46A] px-7 text-[16.5px] text-[#1A0A14] transition-colors hover:bg-[#dcbb83]">{t("layIt")}<Icon name="arrow" className="h-4 w-4" /></Link>
      </div>
    </div>
  );
}

/** Two major arcana side by side: what they say together. */
export function PairFinder({ pairs }: { pairs: Record<string, string> }) {
  const t = useTranslations("TarotRoom"), lang = pickLang(useLocale()), { arcana } = useOracle(), [a, setA] = useState(6), [b, setB] = useState(19), key = `${Math.min(a, b)}-${Math.max(a, b)}`, text = pairs[key], keys = Object.keys(pairs);
  const pick = (v: number, set: (n: number) => void, other: number, label: string) => (
    <label className="block min-w-0"><span className="sr-only">{label}</span><Face n={v} sizes="200px" className="w-full" />
      <select value={v} onChange={(e) => set(Number(e.target.value))} className="mt-3 h-12 w-full min-w-0 rounded-full border border-hairline bg-bg px-4 text-[16px]">{arcana.map((x) => <option key={x.n} value={x.n} disabled={x.n === other}>{x.full[lang]}</option>)}</select></label>
  );
  const near = keys.filter((k) => k.split("-").map(Number).includes(a) && k !== key).slice(0, 6);
  return (
    <div className="grid gap-8 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:items-center md:gap-14">
      <div className="grid grid-cols-2 gap-4 sm:gap-7">{pick(a, setA, b, t("first"))}{pick(b, setB, a, t("second"))}</div>
      <div className="min-w-0" aria-live="polite">
        <p key={key} className="hov-rise font-display text-[clamp(1.6rem,3.8vw,2.4rem)] leading-snug">{text ?? t("noPair")}</p>
        {near.length > 0 && <><p className="mt-7 text-[16px] text-muted">{t("also", { a: arcana[a - 1]!.full[lang] })}</p><div className="mt-3 flex flex-wrap gap-2">{near.map((k) => { const o = k.split("-").map(Number).find((x) => x !== a)!; return <button key={k} type="button" onClick={() => setB(o)} className="min-h-11 rounded-full border border-hairline px-4 text-[16px] hover:border-gold"><CardName t={arcana[o - 1]!.full[lang]} /></button>; })}</div></>}
        <button type="button" onClick={() => { const k = keys[Math.floor(Math.random() * keys.length)]!.split("-").map(Number); setA(k[0]!); setB(k[1]!); }} className="mt-7 inline-flex min-h-12 items-center rounded-full bg-ink px-6 text-[16px] text-bg">{t("anyPair")}</button>
      </div>
    </div>
  );
}

/** Symbols one meets on the cards, each with the cards where to look for it. */
export function SymbolList({ list }: { list: { id: string; name: string; text: string; cards: number[] }[] }) {
  const { arcana } = useOracle(), lang = pickLang(useLocale()), t = useTranslations("TarotRoom"), [all, setAll] = useState(false), shown = all ? list : list.slice(0, 8);
  return (
    <>
      <ul className="grid gap-x-12 md:grid-cols-2">
        {shown.map((s) => (
          <li key={s.id} className="grid grid-cols-[76px_minmax(0,1fr)] gap-5 border-t border-hairline py-6 sm:grid-cols-[92px_minmax(0,1fr)]">
            <span className="relative self-start"><Link href={`/tarot/${s.cards[0]}`} aria-label={arcana[s.cards[0]! - 1]!.name[lang]}><Face n={s.cards[0]!} sizes="92px" className="w-full" /></Link><CardOpen n={s.cards[0]!} name={arcana[s.cards[0]! - 1]!.name[lang]} mark /></span>
            <div className="min-w-0"><h3 className="font-display text-[1.6rem] leading-tight">{s.name}</h3><p className="mt-2 text-[16.5px] leading-relaxed">{s.text}</p>
              <p className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[15.5px] text-muted">{s.cards.map((n) => <Link key={n} href={`/tarot/${n}`} className="inline-flex min-h-8 items-center underline decoration-hairline underline-offset-4 hover:text-ink hover:decoration-gold"><CardName t={arcana[n - 1]!.full[lang]} /></Link>)}</p></div>
          </li>
        ))}
      </ul>
      {!all && list.length > 8 && <button type="button" onClick={() => setAll(true)} className="mt-6 inline-flex min-h-12 items-center rounded-full border border-ink px-6 text-[16px] hover:bg-ink hover:text-bg">{t("allSymbols", { n: list.length })}</button>}
    </>
  );
}

/** The other rooms of the tarot, at the end of each of the three pages. */
export function RoomLinks({ here, couture, library, app }: { here: "classic" | "couture" | "library"; couture: boolean; library: boolean; app?: boolean }) {
  const t = useTranslations("TarotRoom"), to = app ? { classic: "/hovapp/oracle#tarot", couture: "/hovapp/couture", library: "/hovapp/library", live: "/hovapp/live" } : { classic: "/tarot", couture: "/tarot/couture", library: "/tarot/library", live: "/tarot/live" }, one = useFeature("liveTable"), two = useFeature("fourHands");
  const list = ([["classic", to.classic, 10], ["couture", to.couture, 3], ["library", to.library, 2], ["live", to.live, 6]] as const).filter(([k]) => k !== here && (k !== "live" || one || two) && (k !== "couture" || couture) && (k !== "library" || library));
  if (!list.length) return null;
  return (
    <ul className={cn("grid gap-5", list.length > 1 && "sm:grid-cols-2", list.length === 3 && "xl:grid-cols-3")}>
      {list.map(([k, href, n]) => (
        <li key={k}>
          <Link href={href} className={cn("group grid h-full grid-cols-[88px_minmax(0,1fr)] items-center gap-6 overflow-hidden rounded-[26px] p-5 transition-transform duration-500 hover:-translate-y-1 sm:grid-cols-[116px_minmax(0,1fr)] sm:p-6", k === "couture" ? "bg-[#5a1c40] text-[#F9EDE2]" : k === "library" ? "bg-[#e9ddc8] text-[#231a14]" : k === "live" ? "bg-[#7a2f49] text-[#FBEFE4]" : "bg-[#21101c] text-[#F3E9DD]")}>
            <Face n={n} sizes="116px" className="w-full transition-transform duration-500 group-hover:-rotate-3" />
            <span className="min-w-0"><span className="block font-display text-[clamp(1.7rem,4vw,2.4rem)] leading-[1.02]">{t(`links.${k}.t`)}</span><span className="mt-2.5 block text-[16.5px] leading-relaxed opacity-85">{t(`links.${k}.d`)}</span></span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
export { SpreadMap };
