"use client";
// New idea 57 (22/12): the nine personal years as a spiral staircase. You stand on this year's step; a tap, a turn or the numbers below take you to the others.
import { useTranslations } from "next-intl";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { offerBirth, useBirth } from "@/components/auth/useBirth";
import { cn } from "@/lib/cn";
import { personalCycles } from "@/lib/numerology";

const StairsStage = dynamic(() => import("./StairsStage").then((m) => m.StairsStage), { ssr: false });
const HUE = ["#B4442F", "#C98A3C", "#E3BE74", "#6F8F5C", "#3F7F8A", "#C57B93", "#5B5C9C", "#7A2A45", "#D9D2C3"];

export function NineSteps() {
  const t = useTranslations("NineSteps");
  const birth = useBirth();
  const [date, setDate] = useState("");
  const [now, setNow] = useState<Date | null>(null);
  const [pick, setPick] = useState<number | null>(null);
  const [touched, setTouched] = useState(false);
  useEffect(() => setNow(new Date()), []);
  useEffect(() => { if (birth.ready && birth.date) setDate((d) => d || birth.date); }, [birth.ready, birth.date]);
  const ok = /^(19|20)\d{2}-\d{2}-\d{2}$/.test(date), y = now?.getFullYear() ?? 2026;
  const mine = ok && now ? personalCycles(date, now).year : null, on = pick ?? mine ?? 1;
  const yearOf = (n: number) => (mine ? y + ((n - mine + 9) % 9) : null);
  const go = (n: number) => { setPick(((n - 1 + 9) % 9) + 1); setTouched(true); };
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:items-center lg:gap-14">
      <div>
        <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{t("kicker")}</p>
        <h2 className="mt-3 font-display text-[clamp(2.2rem,4.5vw,3.6rem)] leading-[0.95]">{t("title")}</h2>
        <p className="mt-4 max-w-md text-[15px] leading-relaxed text-muted">{t("lead")}</p>
        <label className="mt-6 block max-w-xs"><span className="block text-sm text-muted">{t("date")}</span>
          <input type="date" min="1900-01-01" value={date} onChange={(e) => { setDate(e.target.value); setPick(null); }} onBlur={(e) => offerBirth(e.target.value)} className="h-12 w-full border-b border-ink bg-transparent text-lg focus:outline-none" />
        </label>
      </div>
      <div className="overflow-hidden rounded-[22px] bg-[radial-gradient(80%_60%_at_50%_30%,#3a2149,#0C0912)] text-[#F6EBD2]">
        <div className="relative h-[430px] sm:h-[500px]">
          <StairsStage hues={HUE} mine={mine} picked={on} onPick={go} label={t("title")} />
          <p className={cn("pointer-events-none absolute inset-x-0 top-4 text-center text-[14px] transition-opacity duration-700", touched ? "opacity-0" : "opacity-100")}><span className="mx-4 inline-block max-w-[calc(100%-2rem)] rounded-3xl bg-black/45 px-4 py-2 leading-snug text-balance backdrop-blur-sm">{t("tap")}</span></p>
        </div>
        <ol className="grid grid-cols-9 gap-1 px-3 sm:gap-2 sm:px-6">
          {HUE.map((c, i) => {
            const n = i + 1, active = n === on;
            return (
              <li key={n} className="min-w-0">
                <button type="button" onClick={() => go(n)} aria-pressed={active} aria-label={`${t("step", { n })}${yearOf(n) ? `, ${yearOf(n)}` : ""}${mine === n ? `, ${t("here")}` : ""}`} className="group flex min-h-12 w-full flex-col items-center gap-1">
                  <span className={cn("grid aspect-square w-full max-w-[42px] place-items-center rounded-full border font-display text-[17px] leading-none transition duration-300 group-hover:brightness-125 group-active:scale-90", active ? "scale-110 border-[#FFE3A3] text-white shadow-[0_0_20px_2px_var(--c)]" : "border-white/25 text-white/85")} style={{ "--c": c, background: active ? c : `color-mix(in srgb, ${c} 38%, #120b18)` } as React.CSSProperties}>{n}</span>
                  <span className={cn("text-[11px] leading-none tabular-nums", mine === n ? "text-[#FFD98A]" : "text-white/55")}>{yearOf(n) ? `’${String(yearOf(n)).slice(2)}` : ""}</span>
                </button>
              </li>
            );
          })}
        </ol>
        <article aria-live="polite" className="mt-4 border-t border-white/10 bg-black/25 px-5 py-5 sm:min-h-[172px] sm:px-8">
          <div key={on} className="animate-[hov-fade-in_.5s_both]">
            <p className="text-[14px] text-[#E8C27A]">{t("step", { n: on })}{yearOf(on) ? ` · ${yearOf(on)}` : ""}{mine === on ? ` · ${t("here")}` : ""}</p>
            <p className="mt-1 font-display text-2xl leading-tight">{t(`y.${on}.t` as "y.1.t")}</p>
            <p className="mt-2 text-[16px] leading-relaxed text-white/85">{t(`y.${on}.d` as "y.1.d")}</p>
          </div>
        </article>
      </div>
    </div>
  );
}
