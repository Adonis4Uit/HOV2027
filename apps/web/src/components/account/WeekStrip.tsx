"use client";
// H46 (switch «weekStrip»): the week in a strip. Seven days, each with its Moon, her number and her card; one touch and the day speaks.
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import type { Sign } from "@hov/astro/zodiac";
import { useBirth } from "@/components/auth/useBirth";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { MiniCard, useCardName } from "@/components/mine/kit";
import { MoonGlyph } from "@/components/sky/MoonGlyph";
import { useFeature } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { dayCard, dayKey } from "@/lib/day-card";
import { personalCycles } from "@/lib/numerology";
import { pickLang } from "@/lib/tarot";

type Day = { at: Date; key: string; sign: Sign; angle: number; step: number; n: number | null; card: number };
export function WeekStrip({ app, birth: given, className }: { app?: boolean; /** The account's date of birth, when the server already knows it. */ birth?: string | null; className?: string }) {
  const t = useTranslations("WeekStrip"), ts = useTranslations("SignsIn"), ty = useTranslations("YourDay.day"), ta = useTranslations("Astrology"), fmt = useFormatter(), lang = pickLang(useLocale()), on = useFeature("weekStrip"), b = useBirth(), birth = given || b.date, { arcanum } = useCardName(), [days, setDays] = useState<Day[] | null>(null), [i, setI] = useState(0);
  useEffect(() => {
    if (!on || (!given && !b.ready)) return;
    let off = false;
    void import("@/lib/sky").then(({ skyNow }) => { if (off) return; const now = new Date(); setDays(Array.from({ length: 7 }, (_, k) => { const at = new Date(now); at.setDate(now.getDate() + k); at.setHours(12, 0, 0, 0); const s = skyNow(at), key = dayKey(at); return { at, key, sign: s.planets.find((p) => p.body === "Moon")!.sign, angle: s.moon.angle, step: s.moon.step, n: birth ? personalCycles(birth, at).day : null, card: dayCard(key, birth || "guest") }; })); });
    return () => { off = true; };
  }, [on, birth, given, b.ready]);
  const phases = useMemo(() => ta.raw("phases") as string[], [ta]);
  if (!on) return null;
  const line = app ? "border-white/15" : "border-hairline", d = days?.[i];
  return (
    <section aria-label={t("title")} className={cn("overflow-hidden rounded-[26px] border", line, app && "bg-white/[0.03]", className)}>
      <h2 className="px-5 pt-6 font-display text-[1.6rem] leading-tight sm:px-7">{t("title")}</h2>
      <div role="tablist" aria-label={t("title")} className="mt-4 grid grid-cols-7 px-2 sm:px-5">
        {(days ?? Array.from({ length: 7 }, () => null)).map((x, k) => x ? (
          <button key={x.key} type="button" role="tab" aria-selected={i === k} onClick={() => setI(k)} aria-label={`${fmt.dateTime(x.at, { weekday: "long", day: "numeric", month: "long" })}, ${t("moon", { sign: ts(x.sign) })}`} className={cn("flex min-w-0 flex-col items-center gap-2 rounded-2xl py-3 transition-colors", i === k ? (app ? "bg-white/10" : "bg-gold/15") : "hover:bg-current/[.04]")}>
            <span className="text-[13.5px] leading-none opacity-70 sm:text-[15px]">{fmt.dateTime(x.at, { weekday: "short" }).replace(".", "")}</span>
            <span className="font-display text-[1.35rem] leading-none tabular-nums">{x.at.getDate()}</span>
            <MoonGlyph angle={x.angle} className="h-7 w-7 sm:h-9 sm:w-9" />
            <Icon name={ZODIAC_ICONS[x.sign]} className="h-4.5 w-4.5 text-gold" />
            <span className="font-display text-[1.25rem] leading-none text-gold tabular-nums">{x.n ?? "·"}</span>
          </button>
        ) : <span key={k} aria-hidden className="m-1 h-36 animate-pulse rounded-2xl bg-current/5" />)}
      </div>
      {d && (
        <div role="tabpanel" key={d.key} className={cn("mt-3 grid grid-cols-[84px_minmax(0,1fr)] items-start gap-5 border-t p-5 motion-safe:animate-[hov-fade-in_.4s_both] sm:grid-cols-[112px_minmax(0,1fr)] sm:gap-8 sm:p-7", line)}>
          <MiniCard c={{ n: d.card }} sizes="112px" alt={false} />
          <div className="min-w-0">
            <p className="font-display text-[1.45rem] leading-tight first-letter:uppercase">{fmt.dateTime(d.at, { weekday: "long", day: "numeric", month: "long" })}</p>
            <dl className="mt-3 space-y-2.5 text-[16.5px] leading-relaxed">
              <div><dt className="inline opacity-65">{t("theMoon")} </dt><dd className="inline">{t("moon", { sign: ts(d.sign) })}, {phases[d.step]?.toLocaleLowerCase(lang)}</dd></div>
              {d.n ? <div><dt className="inline opacity-65">{t("number")} </dt><dd className="inline">{d.n}, {ty(String(d.n) as "1").toLocaleLowerCase(lang)}</dd></div> : <div><Link href={app ? "/hovapp/me" : "/account/profile"} className="inline-flex min-h-11 items-center underline decoration-gold underline-offset-[6px]">{t("needBirth")}</Link></div>}
              <div><dt className="inline opacity-65">{t("card")} </dt><dd className="inline">{arcanum(d.card).full[lang]}: {arcanum(d.card).keywords[lang].join(", ")}</dd></div>
            </dl>
          </div>
        </div>
      )}
    </section>
  );
}
