"use client";
// HOV APP › SOS card (22/12): «I don't know what to wear». Pick what is going on, turn the card, three moves. Everything is in the
// program and in the messages (`Sos`), so it also works without internet. A different card each time, never the same twice in a row.
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { DeckFace } from "@/components/matrix/DeckBits";
import { useFeature } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import { chime } from "@/lib/chime";
import { cn } from "@/lib/cn";
import { PALETTES } from "@/lib/style";
import { track } from "@/lib/track";
import { useMyChart } from "../useMyChart";
import { CardBack } from "./Flip3D";

/** Each situation and the arcanum on its card: Justice (the fit), the Chariot (speed), Strength, the Wheel, the Star. */
const CASES = [["nothing", 8], ["rush", 7], ["important", 11], ["weather", 10], ["low", 17]] as const;
type Case = (typeof CASES)[number][0];
type Card = { t: string; s: Record<string, string> };

export function SosCard() {
  const t = useTranslations("Sos");
  const on = useFeature("sosCard"), planOn = useFeature("plan30"), sound = useFeature("cards3d");
  const { chart } = useMyChart();
  const [c, setC] = useState<Case>("nothing");
  const [n, setN] = useState(1);
  const [open, setOpen] = useState(false);
  // The first card changes with the day, not at every visit.
  useEffect(() => setN((new Date().getDate() % 3) + 1), []);
  if (!on) return <p className="text-center text-sm opacity-70">{t("off")}</p>;

  const card = (t.raw(`cases.${c}.c` as "cases.low.c") as Record<string, Card>)[n]!;
  const arc = CASES.find((x) => x[0] === c)![1];
  const pal = chart ? PALETTES[chart.venus.sign] : null;
  const pick = (k: Case) => { setC(k); setOpen(false); };
  const turn = () => { if (open) return; setOpen(true); if (sound) chime(); track("sosCard"); };
  // Turned back first, then changed: the new text is never seen on the way.
  const another = () => { setOpen(false); setTimeout(() => setN((x) => (x % 3) + 1), 420); };
  const face = "col-start-1 row-start-1 [backface-visibility:hidden] [-webkit-backface-visibility:hidden]";
  return (
    <div className="space-y-6">
      <div role="radiogroup" aria-label={t("pick")} className="flex flex-wrap justify-center gap-2">
        {CASES.map(([k]) => (
          <button key={k} type="button" role="radio" aria-checked={k === c} onClick={() => pick(k)} className={cn("min-h-11 rounded-full border px-4 text-[14px] transition-colors", k === c ? "border-[color:var(--app-gold)] bg-[color:var(--app-gold)] text-[color:var(--app-bg)]" : "border-white/20 hover:border-[color:var(--app-gold)]")}>{t(`cases.${k}.name`)}</button>
        ))}
      </div>

      <div className="mx-auto w-full max-w-[20rem] [perspective:1400px]">
        <div className="grid transition-transform duration-[900ms] ease-[cubic-bezier(.3,.9,.3,1.05)] [transform-style:preserve-3d] motion-reduce:transition-none" style={{ transform: open ? "rotateY(180deg)" : "none" }}>
          <button type="button" onClick={turn} aria-label={t("turn")} tabIndex={open ? -1 : 0} className={cn(face, "block min-h-[27rem] w-full")}><CardBack label={t("turn")} /></button>
          <article aria-live="polite" aria-hidden={!open} className={cn(face, "flex min-h-[27rem] flex-col overflow-hidden rounded-[10px] border border-[color:var(--app-gold)]/60 bg-[color:var(--app-panel)] [transform:rotateY(180deg)]")}>
            <div className="relative h-32 shrink-0 overflow-hidden">
              <DeckFace n={arc} sizes="320px" className="object-[50%_22%]" />
              <span aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,transparent_35%,var(--app-panel))]" />
            </div>
            <div className="flex flex-1 flex-col px-5 pb-5">
              <h2 className="font-display text-3xl leading-tight text-[color:var(--app-glow)]">{card.t}</h2>
              <ol className="mt-4 space-y-3">
                {Object.values(card.s).map((x, i) => (
                  <li key={i} className="flex gap-3 text-[15px] leading-snug">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[color:var(--app-gold)]/60 font-display text-[color:var(--app-gold)]">{i + 1}</span>
                    <span className="pt-0.5">{x}</span>
                  </li>
                ))}
              </ol>
              <p className="mt-auto flex items-center gap-3 border-t border-white/10 pt-4 text-[13px] opacity-90">
                {pal && <span aria-hidden className="h-8 w-8 shrink-0 rounded-full ring-1 ring-white/30" style={{ background: pal[(n - 1) % pal.length] }} />}
                {t(pal ? "colour" : "colourAny")}
              </p>
            </div>
          </article>
        </div>
      </div>

      <p className="flex h-11 justify-center">{open && <button type="button" onClick={another} className="min-h-11 rounded-full border border-[color:var(--app-gold)] px-6 text-[14px] text-[color:var(--app-glow)]">{t("another")}</button>}</p>

      {planOn && (
        <Link href="/hovapp/plan" className="flex items-center justify-between gap-4 rounded-3xl border border-white/10 bg-[color:var(--app-panel)] p-5 transition-colors hover:border-[color:var(--app-gold)]/60">
          <span><span className="block font-display text-xl leading-tight">{t("plan")}</span><span className="mt-1 block text-[13px] opacity-75">{t("planText")}</span></span>
          <span aria-hidden className="text-[color:var(--app-gold)]">→</span>
        </Link>
      )}
    </div>
  );
}
