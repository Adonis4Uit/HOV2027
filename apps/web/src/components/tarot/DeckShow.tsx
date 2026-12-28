"use client";
/** N98 (switch «deckPage»): the decks of House of Venus, one by one: who made them, how they look, all their cards, and the way to use one everywhere. */
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { CardBack } from "@/components/matrix/CardBack";
import { CardImage } from "@/components/matrix/CardImage";
import { useOracle } from "@/components/matrix/OracleProvider";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { DECK_STORIES } from "@/lib/deck-stories";
import { deckRatio, isClassic, isFull, withDeck, type Deck } from "@/lib/decks";
import { deckMinor, minorName, RANKS, SUIT, SUITS, type Suit } from "@/lib/minor";
import { pickLang, type Lang } from "@/lib/tarot";
import { CardOpen } from "./CardSigns";

type Face = { n: number; src: string; name: string };
const GROUPS = ["major", ...SUITS] as const;
type Group = (typeof GROUPS)[number];
/** Five cards that show the hand of a deck: Empress, Lovers, Star, and two minors when there are any. */
const FAN = [3, 17, 6, 35, 23];

export function DeckShow({ app }: { app?: boolean }) {
  const t = useTranslations("DeckPage"), lang = pickLang(useLocale()), { decks, siteDeck, setSiteDeck, plain } = useOracle(), [at, setAt] = useState<string | null>(null), top = useRef<HTMLDivElement>(null);
  // The address keeps the open deck (?deck=): a link can be sent to a friend and the back arrow closes it.
  useEffect(() => { const f = () => setAt(new URLSearchParams(window.location.search).get("deck")); f(); window.addEventListener("popstate", f); return () => window.removeEventListener("popstate", f); }, []);
  const show = (s: string | null) => { const u = new URL(window.location.href); if (s) u.searchParams.set("deck", s); else u.searchParams.delete("deck"); window.history.pushState(null, "", u); setAt(s); requestAnimationFrame(() => top.current?.scrollIntoView({ block: "start", behavior: "smooth" })); };
  const face = (d: Deck, n: number): Face => {
    if (n > 22) { const s = SUITS[Math.floor((n - 23) / 14)]!, r = RANKS[(n - 23) % 14]!; return { n, src: deckMinor(d, s, r), name: minorName(s, r)[lang] }; }
    const a = withDeck(plain, d).find((x) => x.n === n)!; return { n, src: typeof a.image === "string" ? a.image : a.image.src, name: a.full[lang] };
  };
  const cur = at ? decks.find((d) => d.slug === at) : undefined, use = (d: Deck) => void setSiteDeck(d.slug), old = decks.filter((d) => DECK_STORIES[d.slug]?.old), ours = decks.filter((d) => !DECK_STORIES[d.slug]?.old);
  return (
    <div ref={top} className="scroll-mt-28">
      {cur ? <One key={cur.slug} d={cur} lang={lang} face={(n) => face(cur, n)} mine={siteDeck?.slug === cur.slug} onUse={() => use(cur)} onBack={() => show(null)} others={decks.filter((d) => d !== cur)} onOther={show} app={app} /> : <>
        <h1 className="max-w-4xl font-display text-[clamp(2.8rem,8vw,5.4rem)] leading-[0.94] text-balance">{t("title")}</h1>
        <p className="mt-5 max-w-2xl text-[18px] leading-relaxed opacity-80">{t("lead", { n: decks.length })}</p>
        {([["ours", ours], ["old", old]] as const).map(([k, list]) => list.length > 0 && (
          <section key={k} aria-labelledby={`decks-${k}`} className="mt-14 md:mt-20">
            <h2 id={`decks-${k}`} className="font-display text-[clamp(2rem,4.4vw,3.2rem)] leading-none">{t(k)}</h2>
            <p className="mt-3 max-w-2xl text-[17px] leading-relaxed opacity-80">{t(`${k}Text`)}</p>
            <ul className="mt-9 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((d) => { const st = DECK_STORIES[d.slug], five = FAN.filter((n) => n < 23 || isFull(d)).map((n) => face(d, n)), on = siteDeck?.slug === d.slug; return (
                <li key={d.slug}>
                  <button type="button" onClick={() => show(d.slug)} className="group block w-full text-left">
                    <Fan d={d} five={five} />
                    <span className="mt-5 flex flex-wrap items-baseline gap-x-3 gap-y-1"><span className="font-display text-[1.75rem] leading-tight">{d.name[lang] || d.name.en}</span>{st && <span className="text-[16px] text-gold">{st.year}</span>}</span>
                    <span className="mt-1.5 block text-[16.5px] leading-relaxed opacity-80">{st?.look[lang] || d.description[lang]}</span>
                    <span className="mt-3 inline-flex min-h-11 items-center gap-2.5 text-[16px] underline decoration-gold/60 underline-offset-[6px]">{on && <Icon name="check" className="h-4 w-4 text-gold" />}{on ? t("mine") : t("open")}</span>
                  </button>
                </li>); })}
            </ul>
          </section>))}
      </>}
    </div>
  );
}

/** The five cards open like a fan when the pointer comes. */
function Fan({ d, five }: { d: Deck; five: Face[] }) {
  const old = isClassic(d), mid = (five.length - 1) / 2;
  return (
    <span aria-hidden className="relative block aspect-[4/3] w-full overflow-hidden rounded-[24px] bg-[radial-gradient(90%_90%_at_50%_10%,#4a1a3a,#150a13_75%)]">
      {five.map((f, i) => (
        <span key={f.n} className="hov-fan absolute bottom-[7%] left-1/2 block w-[34%] overflow-hidden rounded-[7px] shadow-[0_18px_34px_-10px_rgba(0,0,0,.85)]" style={{ aspectRatio: deckRatio(d), ["--k" as string]: i - mid, zIndex: 5 - Math.abs(i - mid) }}>
          <CardImage src={f.src} alt="" sizes="140px" fit={old ? "contain" : "cover"} />
        </span>))}
    </span>
  );
}

function One({ d, lang, face, mine, onUse, onBack, others, onOther, app }: { d: Deck; lang: Lang; face: (n: number) => Face; mine: boolean; onUse: () => void; onBack: () => void; others: Deck[]; onOther: (s: string) => void; app?: boolean }) {
  const t = useTranslations("DeckPage"), st = DECK_STORIES[d.slug], full = isFull(d), old = isClassic(d), [g, setG] = useState<Group>("major"), line = app ? "border-white/15" : "border-hairline";
  const cards = g === "major" ? Array.from({ length: 22 }, (_, i) => face(i + 1)) : RANKS.map((r) => face(22 + SUITS.indexOf(g as Suit) * 14 + r));
  return (
    <article>
      <button type="button" onClick={onBack} className="-ml-1 inline-flex min-h-12 items-center gap-3 text-[16.5px]"><Icon name="arrow" className="h-4 w-4 rotate-180" />{t("all")}</button>
      <div className="mt-3 grid items-center gap-10 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:gap-16">
        <div className="min-w-0">
          <h1 className="font-display text-[clamp(2.7rem,7vw,5rem)] leading-[0.95] text-balance">{d.name[lang] || d.name.en}</h1>
          {st && <p className="mt-4 text-[17px] text-gold">{st.year} · {st.by[lang]}</p>}
          <p className="mt-5 max-w-xl text-[18px] leading-relaxed">{st?.story[lang] || d.description[lang]}</p>
          {st && <dl className="mt-7 max-w-xl">{([["look", st.look], ["good", st.good]] as const).map(([k, x]) => <div key={k} className={cn("border-t py-4", line)}><dt className="text-[15.5px] opacity-65">{t(k)}</dt><dd className="mt-1 text-[17px] leading-relaxed">{x[lang]}</dd></div>)}</dl>}
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-4">
            <button type="button" onClick={onUse} disabled={mine} className="inline-flex min-h-14 items-center justify-center gap-3 rounded-full bg-[#C9A46A] px-8 text-[17px] text-[#1A0A14] transition-colors hover:bg-[#d8b67e] disabled:opacity-100">{mine && <Icon name="check" className="h-5 w-5" />}{mine ? t("mine") : t("use")}</button>
            <Link href={`${app ? "/hovapp/oracle" : "/tarot"}?deck=${d.slug}`} className="inline-flex min-h-12 items-center text-[17px] underline decoration-gold/60 underline-offset-[6px] hover:text-gold">{t("read")}</Link>
          </div>
          <p role="status" className="mt-3 text-[16px] opacity-75">{mine ? t("mineText") : t("useText")}</p>
        </div>
        <Fan d={d} five={FAN.filter((n) => n < 23 || full).map(face)} />
      </div>
      <section aria-label={t("cards")} className="mt-14 md:mt-20">
        <h2 className="font-display text-[clamp(2rem,4.4vw,3.2rem)] leading-none">{t("cards")}</h2>
        {full ? <div role="tablist" aria-label={t("cards")} className="hov-noscrollbar -mx-5 mt-6 flex gap-2.5 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">{GROUPS.map((k) => <button key={k} type="button" role="tab" aria-selected={g === k} onClick={() => setG(k)} className={cn("min-h-12 shrink-0 rounded-full border px-5 text-[16.5px] transition-colors", g === k ? "border-gold bg-gold/15" : cn(line, "hover:border-gold"))}>{k === "major" ? t("major") : SUIT[k].name[lang]}</button>)}</div> : <p className="mt-4 max-w-2xl text-[17px] leading-relaxed opacity-80">{t("only22")}</p>}
        <ul key={g} className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-4 lg:grid-cols-6 lg:gap-x-6">
          {cards.map((c, i) => <li key={c.n} className="hov-deal min-w-0" style={{ animationDelay: `${Math.min(i, 13) * 35}ms` }}>
            <span className="relative block overflow-hidden rounded-[9px] shadow-[0_14px_30px_-16px_rgba(0,0,0,.7)]" style={{ aspectRatio: deckRatio(d) }}><CardImage src={c.src} alt={c.name} sizes="(min-width:1024px) 180px, (min-width:640px) 23vw, 45vw" fit={old ? "contain" : "cover"} /><CardOpen n={c.n} name={c.name} deck={d.slug} mark /></span>
            <span className="mt-3 block text-[16px] leading-snug">{c.name}</span>
          </li>)}
          {g === "major" && <li className="min-w-0"><span className="relative block overflow-hidden rounded-[9px]" style={{ aspectRatio: deckRatio(d) }}><CardBack src={d.back} /></span><span className="mt-3 block text-[16px] leading-snug opacity-75">{t("back")}</span></li>}
        </ul>
      </section>
      {others.length > 0 && <nav aria-label={t("others")} className={cn("mt-16 border-t pt-8", line)}><h2 className="font-display text-[1.9rem] leading-tight">{t("others")}</h2>
        <ul className="hov-noscrollbar -mx-5 mt-5 flex gap-5 overflow-x-auto px-5 pb-2 sm:mx-0 sm:flex-wrap sm:px-0">{others.map((x) => <li key={x.slug} className="w-28 shrink-0"><button type="button" onClick={() => onOther(x.slug)} className="group block w-full text-left"><span className="relative block overflow-hidden rounded-[8px] transition-transform duration-300 group-hover:-translate-y-1" style={{ aspectRatio: deckRatio(x) }}>{x.cover ? <CardImage src={x.cover} alt="" sizes="112px" fit={isClassic(x) ? "contain" : "cover"} /> : <CardBack src={x.back} />}</span><span className="mt-2.5 block text-[15.5px] leading-snug">{x.name[lang] || x.name.en}</span></button></li>)}</ul></nav>}
    </article>
  );
}
