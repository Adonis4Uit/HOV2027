"use client";
// New idea 57 (22/12): the nine personal years as a staircase in perspective. You stand on this year's step; the next is lit ahead.
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { offerBirth, useBirth } from "@/components/auth/useBirth";
import { cn } from "@/lib/cn";
import { personalCycles } from "@/lib/numerology";

const HUE = ["#B4442F", "#C98A3C", "#E3BE74", "#6F8F5C", "#3F7F8A", "#C57B93", "#5B5C9C", "#7A2A45", "#D9D2C3"];

export function NineSteps() {
  const t = useTranslations("NineSteps");
  const birth = useBirth();
  const [date, setDate] = useState("");
  const [now, setNow] = useState<Date | null>(null);
  const [pick, setPick] = useState<number | null>(null);
  useEffect(() => setNow(new Date()), []);
  useEffect(() => { if (birth.ready && birth.date) setDate((d) => d || birth.date); }, [birth.ready, birth.date]);
  const ok = /^(19|20)\d{2}-\d{2}-\d{2}$/.test(date), y = now?.getFullYear() ?? 2026;
  const mine = ok && now ? personalCycles(date, now).year : null, on = pick ?? mine ?? 1;
  const yearOf = (n: number) => (mine ? y + ((n - mine + 9) % 9) : null);
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:items-center lg:gap-14">
      <div>
        <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{t("kicker")}</p>
        <h2 className="mt-3 font-display text-[clamp(2.2rem,4.5vw,3.6rem)] leading-[0.95]">{t("title")}</h2>
        <p className="mt-4 max-w-md text-[15px] leading-relaxed text-muted">{t("lead")}</p>
        <label className="mt-6 block max-w-xs"><span className="block text-sm text-muted">{t("date")}</span>
          <input type="date" min="1900-01-01" value={date} onChange={(e) => { setDate(e.target.value); setPick(null); }} onBlur={(e) => offerBirth(e.target.value)} className="h-12 w-full border-b border-ink bg-transparent text-lg focus:outline-none" />
        </label>
        <article key={on} aria-live="polite" className="mt-7 animate-[hov-fade-in_.5s_both] border-l-2 pl-5" style={{ borderColor: HUE[on - 1] }}>
          <p className="text-[14px] text-gold">{t("step", { n: on })}{yearOf(on) ? ` · ${yearOf(on)}` : ""}{mine === on ? ` · ${t("here")}` : ""}</p>
          <p className="mt-1 font-display text-2xl leading-tight">{t(`y.${on}.t` as "y.1.t")}</p>
          <p className="mt-2 text-[16px] leading-relaxed">{t(`y.${on}.d` as "y.1.d")}</p>
        </article>
      </div>
      <div className="overflow-hidden rounded-[22px] bg-[radial-gradient(80%_70%_at_60%_15%,#2f1b3b,#0C0912)]">
        <ol className="relative mx-auto h-[430px] w-full max-w-[560px] [perspective:1000px] sm:h-[480px]" aria-label={t("title")}>
          {HUE.map((c, i) => {
            const n = i + 1, active = n === on, k = i / 8, w = 74 - k * 34;
            return (
              <li key={n} className="absolute" style={{ width: `${w}%`, left: `${8 + k * 44}%`, bottom: `${4 + k * 78}%`, zIndex: 20 - i }}>
                <button type="button" onClick={() => setPick(n)} aria-pressed={active} aria-label={t("step", { n })} className="group block w-full text-left">
                  {/* The tread, seen from above, and the riser under it. */}
                  <span aria-hidden className="block h-4 origin-bottom transition-[filter] sm:h-5" style={{ background: `linear-gradient(90deg, ${c}, color-mix(in srgb, ${c} 55%, #fff))`, clipPath: "polygon(5% 0, 95% 0, 100% 100%, 0 100%)", filter: active ? "brightness(1.35)" : "brightness(.72)" }} />
                  <span className="flex h-8 items-center justify-between px-4 sm:h-9" style={{ background: `linear-gradient(color-mix(in srgb, ${c} ${active ? 78 : 42}%, #120b18), color-mix(in srgb, ${c} ${active ? 45 : 20}%, #0b0710))`, boxShadow: active ? `0 0 40px -4px ${c}` : undefined }}>
                    <span className={cn("font-display leading-none text-white", active ? "text-2xl" : "text-lg opacity-85")}>{n}</span>
                    <span className="text-[13px] text-white/85">{yearOf(n) ?? ""}</span>
                  </span>
                  {mine === n && <span aria-hidden className="absolute -top-11 left-1/2 flex -translate-x-1/2 flex-col items-center"><span className="h-5 w-5 rounded-full bg-[radial-gradient(circle_at_40%_35%,#fffbe8,#ffcf73_55%,#c6892f)] shadow-[0_0_30px_8px_rgba(255,207,115,.55)] motion-safe:animate-[hov-float_4s_ease-in-out_infinite]" /></span>}
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
