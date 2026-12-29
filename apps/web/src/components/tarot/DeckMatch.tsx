"use client";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { CardImage } from "@/components/matrix/CardImage";
import { useOracle } from "@/components/matrix/OracleProvider";
import { Opening } from "@/components/mine/kit";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { DECK_STORIES } from "@/lib/deck-stories";
import { deckRatio, withDeck, type Deck } from "@/lib/decks";
import { pickLang } from "@/lib/tarot";
import { track } from "@/lib/track";

/** The same three cards in the hands of different decks: the Star, the Empress, the Moon. */
const ROUNDS = [17, 3, 18] as const;

/** H14 (switch «deckMatch»): three choices between pictures and the deck that comes back most often is yours. Works with whatever decks are active, also those made in the dashboard. */
export function DeckMatch({ app }: { app?: boolean }) {
  const t = useTranslations("DeckMatch"), lang = pickLang(useLocale()), { decks, plain, siteDeck, setSiteDeck } = useOracle(), [picks, setPicks] = useState<string[]>([]), [seed, setSeed] = useState(0), [kept, setKept] = useState(false);
  useEffect(() => setSeed(1 + Math.floor(Math.random() * 1e6)), []);
  // Every round shows four decks. A chosen deck comes back in the next round against new ones, so three taps are enough to tell.
  const shown = useMemo(() => { const mixed = [...decks].map((d, i) => ({ d, k: ((i + 1) * 7919 * (seed || 1)) % 10007 })).sort((a, b) => a.k - b.k).map((x) => x.d.slug), used = new Set<string>(), out: string[][] = []; for (let r = 0; r <= Math.min(picks.length, 2); r++) { const win = [...new Set(picks.slice(0, r))], fresh = mixed.filter((s) => !used.has(s) && !win.includes(s)), list = [...win, ...fresh, ...mixed.filter((s) => used.has(s) && !win.includes(s))].slice(0, 4); list.forEach((s) => used.add(s)); out.push(list.map((s, i) => ({ s, k: ((i + 3) * 31 * (seed + r + 1)) % 97 })).sort((a, b) => a.k - b.k).map((x) => x.s)); } return out; }, [decks, seed, picks]);
  const of = (s: string) => decks.find((d) => d.slug === s)!, face = (d: Deck, n: number) => { const a = withDeck(plain, d)[n - 1]!; return typeof a.image === "string" ? a.image : a.image.src; };
  const done = picks.length >= 3, count = new Map<string, number>(); picks.forEach((s) => count.set(s, (count.get(s) ?? 0) + 1)); const top = done ? [...count].sort((a, b) => b[1] - a[1] || picks.lastIndexOf(b[0]) - picks.lastIndexOf(a[0]))[0]![0] : "", d = top ? of(top) : null, story = d ? DECK_STORIES[d.slug] : undefined, r = picks.length;
  if (decks.length < 3) return <Opening title={t("title")} lead={t("few")} />;
  return (
    <div aria-live="polite">
      {!done ? <>
        <h1 className="max-w-4xl font-display text-[clamp(2.7rem,8vw,5.2rem)] leading-[0.98] text-balance">{t("title")}</h1><p className="mt-5 max-w-2xl text-[18px] leading-relaxed opacity-85">{t("lead")}</p>
        <div className="mt-10 flex items-center gap-4"><ol aria-label={t("step", { n: r + 1 })} className="flex gap-2">{ROUNDS.map((_, i) => <li key={i} className={cn("h-2 w-10 rounded-full", i < r ? "bg-gold" : i === r ? "bg-gold/50" : "bg-current/15")} />)}</ol><p className="text-[16.5px] opacity-80">{t("step", { n: r + 1 })}</p></div>
        <h2 className="mt-5 font-display text-[clamp(1.8rem,4.6vw,3rem)] leading-tight">{t(`ask.${r as 0}`)}</h2>
        {seed > 0 && <ul key={r} className="hov-rise mt-8 grid grid-cols-2 gap-4 sm:gap-7 lg:grid-cols-4">{shown[r]!.map((s) => <li key={s}><button type="button" onClick={() => { setPicks([...picks, s]); if (r === 2) track("deckmatch.done"); }} aria-label={t("choose", { n: shown[r]!.indexOf(s) + 1 })} className="group block w-full rounded-[14px] bg-[#1a0d16] p-3 transition duration-300 hover:-translate-y-1.5 hover:shadow-[0_34px_60px_-30px_rgba(0,0,0,.7)] sm:p-4"><span className="relative block w-full overflow-hidden rounded-[8px]" style={{ aspectRatio: 2 / 3 }}><CardImage src={face(of(s), ROUNDS[r as 0])} alt="" sizes="(min-width: 1024px) 260px, 44vw" fit="contain" /></span></button></li>)}</ul>}
        {r > 0 && <button type="button" onClick={() => setPicks(picks.slice(0, -1))} className="mt-7 min-h-12 text-[16.5px] underline underline-offset-[6px]">{t("back")}</button>}
      </> : d && <div className="overflow-hidden rounded-[26px] p-6 text-[#F3E9DD] sm:p-10 lg:p-14" style={{ background: "radial-gradient(110% 90% at 20% 20%, #4a1838 0%, #160d14 64%)" }}>
        <div className="grid items-center gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="relative mx-auto aspect-[4/3] w-full max-w-[460px]">{ROUNDS.map((n, i) => <span key={n} className="absolute top-[8%] left-1/2 block w-[38%] overflow-hidden rounded-[9px] shadow-[0_30px_50px_-24px_rgba(0,0,0,.9)]" style={{ aspectRatio: deckRatio(d), transform: `translateX(-50%) translateX(${(i - 1) * 62}%) rotate(${(i - 1) * 9}deg) translateY(${Math.abs(i - 1) * 7}%)`, zIndex: i === 1 ? 2 : 1 }}><CardImage src={face(d, n)} alt="" sizes="200px" fit="cover" /></span>)}</div>
          <div><p className="text-[17px] text-[#E8CB8F]">{t("yours")}</p><h1 className="mt-2 font-display text-[clamp(2.6rem,7vw,4.8rem)] leading-[0.98] text-balance">{d.name[lang] || d.name.en || d.slug}</h1><p className="mt-5 max-w-xl text-[18px] leading-relaxed text-white/85">{story?.story[lang] ?? d.description[lang] ?? ""}</p>{story && <p className="mt-3 max-w-xl text-[17px] leading-relaxed text-white/70">{story.good[lang]}</p>}
            <div className="mt-8 flex flex-wrap items-center gap-4">{siteDeck?.slug === d.slug || kept ? <p role="status" className="inline-flex min-h-14 items-center text-[17px] text-[#E8CB8F]">{t("inUse")}</p> : <button type="button" onClick={() => void setSiteDeck(d.slug).then(() => { setKept(true); track("deckmatch.use"); })} className="inline-flex min-h-14 items-center rounded-full bg-[#C9A46A] px-8 text-[17px] text-[#1A0A14]">{t("use")}</button>}<Link href={`${app ? "/hovapp/decks" : "/tarot/decks"}?deck=${d.slug}`} className="inline-flex min-h-14 items-center rounded-full border border-white/30 px-7 text-[17px]">{t("see")}</Link></div>
            <button type="button" onClick={() => { setPicks([]); setKept(false); setSeed((x) => x + 101); }} className="mt-5 min-h-12 text-[16.5px] text-white/80 underline underline-offset-[6px]">{t("again")}</button></div>
        </div></div>}
    </div>
  );
}
