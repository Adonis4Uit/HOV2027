"use client";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/icons/Icon";
import { pickLang, type Arcanum } from "@/lib/tarot";
import { Link } from "@/i18n/navigation";
import { ARCANUM_SKY } from "@/lib/decks";
import { useOracle } from "./OracleProvider";
import { DeckChooser } from "./DeckChooser";
import { TarotReading } from "./TarotReading";
import { ArcanumCard } from "./ArcanumCard";

function Detail({ a, onClose }: { a: Arcanum; onClose: () => void }) {
  const t = useTranslations("Tarot");
  const lang = pickLang(useLocale());
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", k);
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", k);
      document.documentElement.style.overflow = "";
    };
  }, [onClose]);
  return createPortal(
    <div className="fixed inset-0 z-[95] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={a.title[lang]}>
      <button type="button" aria-label={t("close")} onClick={onClose} className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
      <div className="hov-rise relative grid max-h-[92svh] w-full max-w-4xl grid-cols-1 gap-8 overflow-y-auto bg-bg p-6 md:grid-cols-[300px_1fr] md:p-10">
        <ArcanumCard a={a} lang={lang} sizes="300px" className="mx-auto w-[240px] md:w-full" />
        <div>
          <button type="button" onClick={onClose} className="absolute top-4 right-4 p-2 hover:text-muted" aria-label={t("close")}><Icon name="close" className="h-5 w-5" /></button>
          <p className="font-mono text-[11px] tracking-[0.3em] text-gold">{a.mark ?? a.numeral}{a.title[lang] !== a.name[lang] ? ` · ${a.name[lang]}` : ""}</p>
          <h2 className="mt-3 font-display text-5xl leading-none">{a.title[lang]}</h2>
          <p className="mt-6 font-display text-2xl leading-snug">{a.style[lang]}</p>
          <p className="mt-5 text-sm text-muted"><span className="text-[10px] tracking-[0.24em] uppercase">{t("shadow")}</span> · {a.shadow[lang]}</p>
          <p className="mt-6 flex flex-wrap gap-2">{a.keywords[lang].map((k) => <span key={k} className="border border-hairline px-3 py-1 text-[10px] tracking-[0.2em] uppercase">{k}</span>)}</p>
          <p className="mt-6 text-[10px] tracking-[0.24em] text-muted uppercase">{t("palette")}</p>
          <p className="mt-2 flex gap-2">{a.palette.map((c) => <span key={c} className="h-9 w-9 rounded-full ring-1 ring-hairline" style={{ background: c }} />)}</p>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/** Card of the day (same for everyone on a given date), a full reading table, and the whole deck. */
export function TarotDeck({ signs }: { signs: Record<string, string> }) {
  const t = useTranslations("Tarot");
  const { arcana: ARCANA, deck } = useOracle();
  const lang = pickLang(useLocale());
  const [openN, setOpenN] = useState<number | null>(null);
  const setOpen = (a: Arcanum | null) => setOpenN(a?.n ?? null);
  const open = openN === null ? null : ARCANA.find((x) => x.n === openN) ?? null;
  const today = new Date();
  const seed = today.getFullYear() * 372 + today.getMonth() * 31 + today.getDate();
  const daily = ARCANA[seed % 22]!;
  const sky = ARCANUM_SKY[daily.n];
  return (
    <>
      <DeckChooser />
      <section className="mx-auto grid max-w-[1200px] grid-cols-1 items-center gap-10 hov-x pt-10 pb-24 md:pt-16 md:grid-cols-[280px_1fr] md:gap-16">
        <button type="button" onClick={() => setOpen(daily)} className="mx-auto w-[240px] md:w-full" data-reveal="rise">
          <ArcanumCard a={daily} lang={lang} sizes="280px" priority />
        </button>
        <div data-reveal>
          <p className="text-[11px] tracking-[0.32em] text-gold uppercase">{t("daily")} · {today.toLocaleDateString(lang, { day: "numeric", month: "long" })}</p>
          <p className="mt-4 font-mono text-[11px] tracking-[0.3em] text-muted">{daily.mark ?? daily.numeral}{daily.title[lang] !== daily.name[lang] ? ` · ${daily.name[lang]}` : ""}</p>
          <h2 className="mt-2 font-display text-[clamp(2.4rem,5vw,4rem)] leading-none">{daily.title[lang]}</h2>
          <p className="mt-6 max-w-xl font-display text-2xl leading-snug italic">{daily.style[lang]}</p>
          <p className="mt-6 flex flex-wrap gap-2">{daily.keywords[lang].map((k) => <span key={k} className="border border-hairline px-3 py-1 text-[10px] tracking-[0.2em] uppercase">{k}</span>)}</p>
          {sky?.sign && <Link href={`/shop?venus=${sky.sign}`} className="mt-8 inline-block border-b border-gold pb-1 text-[11px] tracking-[0.24em] uppercase">{t("shopSign", { sign: signs[sky.sign] ?? sky.sign })} →</Link>}
          {deck && <p className="mt-6 text-[10px] tracking-[0.2em] text-muted uppercase">{deck.name[lang] || deck.name.en}</p>}
        </div>
      </section>

      <TarotReading onOpen={setOpen} signs={signs} />

      <section className="mx-auto mt-28 max-w-[1440px] hov-x">
        <p className="mb-10 text-center text-[11px] tracking-[0.32em] text-muted uppercase">{t("deck")}{deck ? ` · ${deck.name[lang] || deck.name.en}` : ""}</p>
        <div className="grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6" data-stagger>
          {ARCANA.map((a) => (
            <button key={a.n} type="button" onClick={() => setOpen(a)} className="text-left" data-cursor="view">
              <ArcanumCard a={a} lang={lang} sizes="(min-width:1024px) 16vw, (min-width:640px) 30vw, 45vw" />
              <p className="mt-3 text-center font-display text-base leading-tight">{a.title[lang]}</p>
              <p className="mt-1 text-center font-mono text-[9px] tracking-[0.2em] text-muted uppercase">{a.mark ?? a.numeral}{a.title[lang] !== a.name[lang] ? ` · ${a.name[lang]}` : ""}</p>
            </button>
          ))}
        </div>
      </section>
      {open && <Detail a={open} onClose={() => setOpen(null)} />}
    </>
  );
}
