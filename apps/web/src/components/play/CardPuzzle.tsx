"use client";
// New idea I6 (23/12): a card in twelve pieces. Two taps swap two pieces; when it is whole, the card speaks.
import { CardName } from "@/components/matrix/CardName";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { lightUrl } from "@/lib/light-img";
import { pickLang } from "@/lib/tarot";
import { useFullDeck } from "@/components/tarot/useFullDeck";

const C = 3, R = 4, N = C * R;
const shuffle = () => { const a = Array.from({ length: N }, (_, i) => i); do { for (let i = N - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j]!, a[i]!]; } } while (a.some((v, i) => v === i)); return a; };

export function CardPuzzle() {
  const t = useTranslations("CardPuzzle");
  const lang = pickLang(useLocale());
  const { arcanum, load } = useFullDeck(lang);
  const [n, setN] = useState<number | null>(null), [tiles, setTiles] = useState<number[]>([]), [sel, setSel] = useState<number | null>(null), [moves, setMoves] = useState(0), [full, setFull] = useState(false);
  const deal = useCallback(() => { setN(1 + Math.floor(Math.random() * (full ? 78 : 22))); setTiles(shuffle()); setSel(null); setMoves(0); }, [full]);
  useEffect(() => { void load().then(setFull); }, [load]);
  useEffect(() => { if (n === null) deal(); }, [n, deal]);
  if (!n) return <div className="h-[420px]" />;
  const a = arcanum(n), src = lightUrl(typeof a.image === "string" ? a.image : a.image.src, 640), won = tiles.every((v, i) => v === i);
  const tap = (i: number) => { if (won) return; if (sel === null) return setSel(i); if (sel === i) return setSel(null); const x = [...tiles]; [x[i], x[sel]] = [x[sel]!, x[i]!]; setTiles(x); setSel(null); setMoves((m) => m + 1); };
  return (
    <div className="grid items-center gap-8 md:grid-cols-2 md:gap-14">
      <div className={cn("relative mx-auto grid w-full max-w-[330px] grid-cols-3 overflow-hidden rounded-2xl bg-[#1b1020] p-1.5 transition-[gap,box-shadow] duration-700", won ? "gap-0 shadow-[0_0_44px_4px_rgba(232,194,122,.55)]" : "gap-1 shadow-[0_30px_60px_-24px_rgba(0,0,0,.6)]")}>
        {tiles.map((v, i) => <button key={i} type="button" onClick={() => tap(i)} aria-label={t("piece", { n: i + 1 })} aria-pressed={sel === i} disabled={won} className={cn("aspect-[8/9] bg-no-repeat transition-[transform,box-shadow] duration-200", sel === i && "z-10 scale-[1.07] shadow-[0_0_0_3px_#FFE3A3,0_12px_24px_#000]", v === i && !won && "brightness-110")} style={{ backgroundImage: `url("${src}")`, backgroundSize: `${C * 100}% ${R * 100}%`, backgroundPosition: `${((v % C) / (C - 1)) * 100}% ${(Math.floor(v / C) / (R - 1)) * 100}%` }} />)}
      </div>
      <div>
        <h2 className="font-display text-[clamp(2.1rem,4.4vw,3.4rem)] leading-[0.98]">{t("title")}</h2>
        <p className="mt-3 max-w-md text-[15px] leading-relaxed text-muted">{t("lead")}</p>
        {won ? <div aria-live="polite" className="mt-6 animate-[hov-fade-in_.6s_both] border-l-2 border-gold pl-5"><p className="text-[14px] text-gold">{t("won", { n: moves })}</p><p className="mt-1 font-display text-2xl leading-tight"><CardName t={a.full[lang]} /></p><p className="mt-2 max-w-md text-[16px] leading-relaxed">{a.style[lang]}</p></div> : <p className="mt-6 text-[16px]">{t("moves", { n: moves })} · {t("placed", { n: tiles.filter((v, i) => v === i).length })}</p>}
        <button type="button" onClick={deal} className="mt-6 min-h-12 rounded-full border border-ink px-7 text-[15px] hover:bg-ink hover:text-bg">{won ? t("again") : t("other")}</button>
      </div>
    </div>
  );
}
