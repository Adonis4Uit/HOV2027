"use client";
// New idea 25 (23/12): three minutes before sleeping. One card a minute, a circle to breathe with, nothing to write and nothing kept.
import { CardName } from "@/components/matrix/CardName";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { lightImg } from "@/lib/light-img";
import { pickLang } from "@/lib/tarot";
import { drawCards, useFullDeck } from "@/components/tarot/useFullDeck";

const STEPS = ["leave", "keep", "dream"] as const, MIN = 60;

export function NightSpread() {
  const t = useTranslations("NightSpread"), lang = pickLang(useLocale());
  const { arcanum, load } = useFullDeck(lang);
  const [cards, setCards] = useState<number[] | null>(null), [i, setI] = useState(0), [left, setLeft] = useState(MIN), [stay, setStay] = useState(false);
  const run = !!cards && i < 3 && !stay;
  useEffect(() => { if (!run) return; const id = setInterval(() => setLeft((s) => s - 1), 1000); return () => clearInterval(id); }, [run]);
  useEffect(() => { if (left <= 0) { setLeft(MIN); setI((x) => x + 1); } }, [left]);
  const start = async () => { const all = await load(); setCards(drawCards(all ? 78 : 22, 3).map((c) => c.n)); setI(0); setLeft(MIN); setStay(false); };
  const a = cards && i < 3 ? arcanum(cards[i]!) : null, src = (x: ReturnType<typeof arcanum>) => (typeof x.image === "string" ? x.image : x.image.src);
  return (
    <div className="relative overflow-hidden rounded-[22px] bg-[radial-gradient(90%_80%_at_50%_0%,#232a56,#090A16_75%)] px-5 py-10 text-center text-[#E9EAFB] md:px-12 md:py-14">
      <h2 className="font-display text-[clamp(2.1rem,4.4vw,3.4rem)] leading-[0.98]">{t("title")}</h2>
      {!cards && <><p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-white/75">{t("lead")}</p><button type="button" onClick={() => void start()} className="mt-7 min-h-12 rounded-full bg-[#DDE1FF] px-8 text-[16px] text-[#14173A]">{t("start")}</button></>}
      {a && (
        <div key={i} className="mx-auto mt-7 max-w-md animate-[hov-fade-in_1.4s_both]">
          <div className="relative mx-auto grid h-[330px] w-full place-items-center">
            <span aria-hidden className={cn("absolute h-[300px] w-[300px] rounded-full bg-[radial-gradient(circle,rgba(190,198,255,.42),rgba(120,130,255,.1)_60%,transparent_70%)]", !stay && "motion-safe:[animation:hov-breathe_10s_ease-in-out_infinite]")} />
            <img {...lightImg(src(a), 190)} alt={a.full[lang]} className="relative aspect-[2/3] w-[180px] rounded-xl object-cover shadow-[0_24px_60px_-10px_#000] ring-1 ring-white/25" />
          </div>
          <p className="mt-4 text-[15px] text-[#B9C0FF]">{t(`${STEPS[i]!}.t`)}</p>
          <p className="mt-1 font-display text-2xl leading-tight"><CardName t={a.full[lang]} /></p>
          <p className="mt-1 text-[15px] text-white/70">{a.keywords[lang].slice(0, 3).join(" · ")}</p>
          <p className="mt-3 text-[16px] leading-relaxed text-white/85">{t(`${STEPS[i]!}.d`)}</p>
          <div className="mt-6 flex justify-center gap-2"><button type="button" onClick={() => setStay((v) => !v)} className="min-h-12 rounded-full border border-white/35 px-6 text-[15px]">{t(stay ? "go" : "stay")}</button><button type="button" onClick={() => { setLeft(MIN); setI((x) => x + 1); }} className="min-h-12 rounded-full border border-white/35 px-6 text-[15px]">{t(i < 2 ? "next" : "close")}</button></div>
          <div aria-hidden className="mx-auto mt-6 flex max-w-[220px] gap-2">{STEPS.map((s, k) => <span key={s} className="h-1 flex-1 overflow-hidden rounded-full bg-white/15"><span className="block h-full bg-[#DDE1FF] transition-[width] duration-1000 ease-linear" style={{ width: k < i ? "100%" : k === i ? `${((MIN - left) / MIN) * 100}%` : "0%" }} /></span>)}</div>
        </div>
      )}
      {cards && i >= 3 && (
        <div aria-live="polite" className="mx-auto mt-6 max-w-lg animate-[hov-fade-in_1.6s_both]">
          <p className="font-display text-2xl leading-tight">{t("end")}</p>
          <div className="mt-6 grid grid-cols-3 gap-3">{cards.map((n, k) => { const c = arcanum(n); return <div key={n}><img {...lightImg(src(c), 128)} alt={c.full[lang]} className="mx-auto aspect-[2/3] w-full max-w-[120px] rounded-lg object-cover opacity-90" /><p className="mt-2 text-[13px] leading-snug text-white/75">{t(`${STEPS[k]!}.t`)}</p></div>; })}</div>
          <button type="button" onClick={() => setCards(null)} className="mt-7 min-h-12 rounded-full border border-white/35 px-7 text-[15px]">{t("again")}</button>
        </div>
      )}
    </div>
  );
}
