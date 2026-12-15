"use client";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/icons/Icon";
import { pickLang, type Arcanum } from "@/lib/tarot";
import { useOracle } from "./OracleProvider";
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
          <p className="font-mono text-[11px] tracking-[0.3em] text-gold">{a.numeral} · {a.name[lang]}</p>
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

/** Card of the day (same for everyone on a given date), a draw, and the whole deck. */
export function TarotDeck() {
  const t = useTranslations("Tarot");
  const { arcana: ARCANA } = useOracle();
  const lang = pickLang(useLocale());
  const [open, setOpen] = useState<Arcanum | null>(null);
  const [drawn, setDrawn] = useState<Arcanum | null>(null);
  const [flipped, setFlipped] = useState(false);
  const today = new Date();
  const seed = today.getFullYear() * 372 + today.getMonth() * 31 + today.getDate();
  const daily = ARCANA[seed % 22]!;
  const draw = () => {
    setFlipped(false);
    setTimeout(() => {
      setDrawn(ARCANA[Math.floor(Math.random() * 22)]!);
      setFlipped(true);
    }, 350);
  };
  return (
    <>
      <section className="mx-auto grid max-w-[1440px] grid-cols-1 gap-10 px-6 md:grid-cols-2">
        <div className="flex flex-col items-center border border-hairline p-8 text-center md:p-12">
          <p className="text-[11px] tracking-[0.32em] text-gold uppercase">{t("daily")}</p>
          <button type="button" onClick={() => setOpen(daily)} className="mt-8 w-[220px]"><ArcanumCard a={daily} lang={lang} sizes="220px" priority /></button>
          <p className="mt-6 max-w-sm font-display text-xl leading-snug italic">{daily.style[lang]}</p>
        </div>
        <div className="flex flex-col items-center border border-hairline p-8 text-center md:p-12">
          <p className="text-[11px] tracking-[0.32em] text-gold uppercase">{t("drawKicker")}</p>
          <div className="mt-8 h-[330px] w-[220px] [perspective:1200px]">
            <button
              type="button"
              onClick={() => (drawn && flipped ? setOpen(drawn) : draw())}
              className="relative h-full w-full transition-transform duration-700 [transform-style:preserve-3d]"
              style={{ transform: flipped ? "rotateY(180deg)" : "none" }}
              aria-label={t("draw")}
            >
              <span className="absolute inset-0 flex items-center justify-center overflow-hidden rounded-[10px] bg-[#1A1320] shadow-xl [backface-visibility:hidden]">
                <span className="absolute inset-3 rounded-[6px] border border-[#C6A15B]/60" />
                <Icon name="venus" className="h-16 w-16 text-[#C6A15B]" />
              </span>
              <span className="absolute inset-0 overflow-hidden rounded-[10px] [backface-visibility:hidden] [transform:rotateY(180deg)]">
                {drawn && <Image src={drawn.image} alt={drawn.title[lang]} fill sizes="220px" className="object-cover" />}
              </span>
            </button>
          </div>
          <p className="mt-6 min-h-[3.5rem] max-w-sm font-display text-xl leading-snug italic">{drawn && flipped ? `${drawn.numeral} · ${drawn.title[lang]}` : t("drawHint")}</p>
          <button type="button" onClick={draw} className="mt-4 inline-flex h-11 items-center gap-2 border border-ink px-6 text-[11px] tracking-[0.24em] uppercase hover:bg-ink hover:text-bg">
            <Icon name="star" className="h-4 w-4" /> {drawn ? t("again") : t("draw")}
          </button>
        </div>
      </section>

      <section className="mx-auto mt-28 max-w-[1440px] px-6">
        <p className="mb-10 text-[11px] tracking-[0.32em] text-muted uppercase">{t("deck")}</p>
        <div className="grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6" data-stagger>
          {ARCANA.map((a) => (
            <button key={a.n} type="button" onClick={() => setOpen(a)} className="text-left" data-cursor="view">
              <ArcanumCard a={a} lang={lang} sizes="(min-width:1024px) 16vw, (min-width:640px) 30vw, 45vw" />
              <p className="mt-3 text-[10px] tracking-[0.2em] text-muted uppercase">{a.name[lang]}</p>
            </button>
          ))}
        </div>
      </section>
      {open && <Detail a={open} onClose={() => setOpen(null)} />}
    </>
  );
}
