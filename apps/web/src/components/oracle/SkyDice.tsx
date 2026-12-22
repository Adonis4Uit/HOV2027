"use client";
// New idea 54 (22/12): three gold-edged dice, a planet (what), a sign (how) and a house (where). Thrown with a tap or a gesture; together
// they make one sentence. Site (/astrology#dice) and HOV APP (Oracle).
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { SIGNS } from "@hov/astro/zodiac";
import { cn } from "@/lib/cn";
import { PALETTES } from "@/lib/style";
import { track } from "@/lib/track";

const DiceStage = dynamic(() => import("./DiceStage").then((m) => m.DiceStage), { ssr: false });
const die = () => { const b = new Uint32Array(1); crypto.getRandomValues(b); return b[0]! % 12; };

export function SkyDice() {
  const t = useTranslations("SkyDice");
  const [roll, setRoll] = useState(0);
  const [f, setF] = useState<[number, number, number]>([3, 1, 4]);
  const [still, setStill] = useState(true);
  const go = () => { if (!still) return; setStill(false); setF([die(), die(), die()]); setRoll((r) => r + 1); track("skyDice"); };
  const [a, b, c] = f, sign = SIGNS[b]!, show = roll > 0 && still;
  return (
    <div>
      <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{t("kicker")}</p>
      <h2 className="mt-3 font-display text-[clamp(2.2rem,4.5vw,3.6rem)] leading-[0.95]">{t("title")}</h2>
      <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-muted">{t("lead")}</p>
      <div className="mt-8 overflow-hidden rounded-[22px] bg-[radial-gradient(90%_80%_at_50%_10%,#2B1631,#0C0912)] text-[#EDE6DA]">
        <div className="relative aspect-square w-full sm:aspect-[16/7]"><DiceStage roll={roll} faces={f} onStop={() => setStill(true)} onThrow={go} label={t("alt")} /></div>
        <div className="border-t border-white/10 p-6 md:p-9">
          <div aria-live="polite" className="min-h-[9.5rem] md:min-h-[7.5rem]">
            {show ? (
              <div className="animate-[hov-fade-in_.7s_both]">
                <p className="font-display text-[clamp(1.6rem,3.2vw,2.6rem)] leading-snug">{t(`p.${a}` as "p.0")} {t(`s.${b}` as "s.0")}, {t(`h.${c}` as "h.0")}.</p>
                <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[14px] text-white/70">
                  <span>{t("wear")}</span>
                  <span className="flex overflow-hidden rounded-full ring-1 ring-white/20">{PALETTES[sign].map((x) => <span key={x} className="h-7 w-10" style={{ background: x }} />)}</span>
                </p>
              </div>
            ) : <p className="text-[16px] leading-relaxed text-white/70">{roll ? t("rolling") : t("ask")}</p>}
          </div>
          <button type="button" onClick={go} disabled={!still} className={cn("mt-5 min-h-12 rounded-full bg-[#E3BE74] px-8 text-[15px] text-[#1B1020] transition hover:bg-[#F0D79A]", !still && "opacity-60")}>{roll ? t("again") : t("go")}</button>
          <p className="mt-4 text-[13px] text-white/50">{t("note")}</p>
        </div>
      </div>
    </div>
  );
}
