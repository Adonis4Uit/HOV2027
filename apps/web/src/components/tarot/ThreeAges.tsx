"use client";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { CardImage } from "@/components/matrix/CardImage";
import { useOracle } from "@/components/matrix/OracleProvider";
import { Link } from "@/i18n/navigation";
import { AGES } from "@/lib/brain/tarot-ages";
import { cn } from "@/lib/cn";
import { deckRatio, withDeck } from "@/lib/decks";
import { pickLang } from "@/lib/tarot";

const SKIN = { then: "bg-[#E9DCC0] text-[#2b2117]", book: "bg-[#F4C84A]/90 text-[#241a08]", today: "bg-[#2a1026] text-[#F3E9DD]" } as const;

/** H10 (switch «threeAges»): one card, three ages and its names in the languages it has been called by. `now` = what it says today, from the classic meanings. */
export function ThreeAges({ now, app }: { now: Record<number, string>; app?: boolean }) {
  const t = useTranslations("ThreeAges"), lang = pickLang(useLocale()), { plain, decks } = useOracle(), [n, setN] = useState(17), strip = useRef<HTMLUListElement>(null), first = useRef(true), x = AGES[n]!;
  useEffect(() => { const c = Number(new URLSearchParams(window.location.search).get("card")); if (c >= 1 && c <= 22) setN(c); }, []);
  useEffect(() => { const ul = strip.current, li = ul?.children[n - 1] as HTMLElement | undefined; if (ul && li) ul.scrollTo({ left: li.offsetLeft - ul.clientWidth / 2 + li.clientWidth / 2, behavior: first.current ? "instant" : "smooth" }); first.current = false; }, [n]);
  const go = (c: number) => { setN(c); const u = new URL(window.location.href); u.searchParams.set("card", String(c)); window.history.replaceState(null, "", u); };
  const deck = (s: string) => decks.find((d) => d.slug === s), face = (s: string, c = n) => { const a = withDeck(plain, deck(s))[c - 1]!; return typeof a.image === "string" ? a.image : a.image.src; };
  const a = plain[n - 1]!, cols = [["then", "marseille", x.fr, x.then[lang]], ["book", "rws", a.name.en, x.book[lang]], ["today", "venus", a.title[lang], now[n] ?? ""]] as const;
  return (
    <div>
      <h1 className="max-w-4xl font-display text-[clamp(2.7rem,8vw,5.2rem)] leading-[0.98] text-balance">{t("title")}</h1><p className="mt-5 max-w-2xl text-[18px] leading-relaxed opacity-85">{t("lead")}</p>
      <ul ref={strip} className="hov-scroll-x mt-9 flex gap-3 pb-3">{plain.slice(0, 22).map((c) => <li key={c.n} className="w-[66px] shrink-0 sm:w-[78px]"><button type="button" aria-pressed={n === c.n} aria-label={c.name[lang]} onClick={() => go(c.n)} className={cn("relative block aspect-[2/3] w-full overflow-hidden rounded-[8px] ring-1 transition duration-300", n === c.n ? "ring-2 ring-gold" : "opacity-55 ring-current/20 hover:opacity-100")}><CardImage src={typeof c.image === "string" ? c.image : c.image.src} alt="" sizes="84px" fit="cover" /></button></li>)}</ul>
      <div aria-live="polite" className="mt-10"><h2 className="font-display text-[clamp(2.1rem,5.6vw,4rem)] leading-none">{a.name[lang]}</h2>
        <p className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-[17px] opacity-80">{([["pl", a.name.pl], ["en", a.name.en], ["it", a.name.it], ["fr", x.fr]] as const).map(([l, w]) => <span key={l}><span className="text-gold">{t(`tongue.${l}`)}</span> <span lang={l}>{w}</span></span>)}</p></div>
      <ol className="mt-9 grid gap-5 lg:grid-cols-3">{cols.map(([k, s, title, text]) => deck(s) || s === "venus" ? (
        <li key={k} className={cn("flex flex-col rounded-[24px] p-6 sm:p-8", SKIN[k])}>
          <p className="font-display text-[2.4rem] leading-none">{t(`age.${k}.t`)}</p><p className="mt-2 text-[16px] leading-snug opacity-80">{t(`age.${k}.x`)}</p>
          <span key={`${s}${n}`} className="hov-rise relative mx-auto my-7 block w-[62%] max-w-[230px] overflow-hidden rounded-[10px] shadow-[0_26px_50px_-24px_rgba(0,0,0,.65)]" style={{ aspectRatio: deckRatio(deck(s)) }}><CardImage src={face(s)} alt={`${title}, ${t(`age.${k}.t`)}`} sizes="230px" fit="contain" /></span>
          <p className="font-display text-[1.5rem] leading-tight" lang={k === "then" ? "fr" : k === "book" ? "en" : undefined}>{title}</p><p className="mt-3 text-[17px] leading-relaxed">{text}</p>
        </li>) : null)}</ol>
      <div className="mt-8 flex flex-wrap gap-x-8 gap-y-2"><Link href={app ? "/hovapp/library" : `/tarot/${n}`} className="inline-flex min-h-12 items-center text-[17px] underline decoration-gold/60 underline-offset-[6px] hover:decoration-gold">{t("page")}</Link><Link href={app ? "/hovapp/decks" : "/tarot/decks"} className="inline-flex min-h-12 items-center text-[17px] underline decoration-gold/60 underline-offset-[6px] hover:decoration-gold">{t("decks")}</Link></div>
      <p className="mt-8 max-w-3xl border-t border-current/15 pt-6 text-[16px] leading-relaxed opacity-75">{t("sources")}</p>
    </div>
  );
}
