"use client";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { useFeature } from "@/components/ui/SiteUi";
import { cn } from "@/lib/cn";
import { Eclipse3D } from "./Eclipse3D";
import { eclipseIcs, type Eclipse } from "@/lib/eclipses";
import { ELEMENT_OF } from "@hov/astro/zodiac";

/** The coming eclipses: kind, sign, how many days to go, what it means for the wardrobe, a reminder for the calendar. */
export function EclipseCalendar({ list, signs }: { list: Eclipse[]; signs: Record<string, string> }) {
  const t = useTranslations("Eclipses");
  const locale = useLocale();
  const ts = useTranslations("Scenes.eclipse");
  const on3d = useFeature("eclipse3d");
  const [sel, setSel] = useState(0);
  const day = (e: Eclipse) => new Date(e.at).toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const days = (e: Eclipse) => Math.max(0, Math.ceil((Date.parse(e.at) - Date.now()) / 86400_000));
  const name = (e: Eclipse) => `${t(`kind.${e.kind}`)} · ${signs[e.sign] ?? e.sign}`;
  const desc = (e: Eclipse) => `${t(e.solar ? "solar" : "lunar")} ${t(`el.${ELEMENT_OF[e.sign]}`)}`;
  const ics = (xs: Eclipse[], file: string) => {
    const url = URL.createObjectURL(new Blob([eclipseIcs(xs, name, desc)], { type: "text/calendar" }));
    const a = document.createElement("a");
    a.href = url; a.download = file; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
  };
  const e = list[sel];
  if (!e) return null;
  return (
    <div className="relative overflow-hidden rounded-3xl bg-[#0C0B0D] text-[#EDE6DA]">
      <span aria-hidden className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-[radial-gradient(circle,#C9A46A55,transparent_65%)]" />
      <div className="relative grid gap-10 p-7 md:p-12 lg:grid-cols-[1fr_1.1fr]">
        <div>
          <p className="text-[11px] tracking-[0.24em] text-[#C9A46A] uppercase">{t("kicker")}</p>
          <h2 className="mt-3 max-w-xl font-display text-[clamp(2rem,4vw,3.2rem)] leading-[0.95]">{t("title")}</h2>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#EDE6DA]/70">{t("lead")}</p>
          <ul className="mt-8 space-y-1.5">
            {list.map((x, i) => (
              <li key={x.at}>
                <button type="button" onClick={() => setSel(i)} className={cn("flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left transition", i === sel ? "border-[#C9A46A]/70 bg-white/[0.06]" : "border-white/10 hover:border-white/30")}>
                  <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-full", x.solar ? "bg-[#C9A46A] text-[#17151A]" : "border border-[#C9A46A] text-[#C9A46A]")}><Icon name={x.solar ? "sun" : "moon"} className="h-4 w-4" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm leading-snug">{t(`kind.${x.kind}`)}</span>
                    <span className="block text-[11px] text-[#EDE6DA]/55">{new Date(x.at).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })} · {signs[x.sign]}</span>
                  </span>
                  <span className="shrink-0 font-mono text-[11px] text-[#C9A46A]">{days(x) === 0 ? t("today") : t("in", { n: days(x) })}</span>
                </button>
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => ics(list, "house-of-venus-eclipses.ics")} className="mt-5 inline-flex h-11 items-center gap-2 border border-[#EDE6DA]/40 px-5 text-[11px] tracking-[0.2em] uppercase hover:border-[#C9A46A] hover:text-[#C9A46A]"><Icon name="plus" className="h-4 w-4" />{t("addAll")}</button>
        </div>
        <div key={e.at} className="animate-[hov-fade-in_.4s_both] self-start rounded-2xl border border-white/10 bg-white/[0.03] p-6 md:p-8">
          <p className="text-[11px] tracking-[0.24em] text-[#C9A46A] uppercase">{day(e)}</p>
          <h3 className="mt-3 flex items-center gap-3 font-display text-3xl leading-tight"><Icon name={ZODIAC_ICONS[e.sign]} className="h-7 w-7 text-[#C9A46A]" />{name(e)}</h3>
          <p className="mt-1 text-sm text-[#EDE6DA]/55">~{e.degree}° {signs[e.sign]} · {t(`elName.${ELEMENT_OF[e.sign]}`)}</p>
          {on3d && <Eclipse3D className="mt-6 -mx-2 sm:mx-0" kind={e.kind} labels={Object.fromEntries(["play", "stop", "slider", "sun", "earth", "moon", "seen", "scale", "hint"].map((k) => [k, ts(k)])) as never} />}
          <p className="mt-5 text-[15px] leading-relaxed">{t(e.solar ? "solar" : "lunar")}</p>
          <p className="mt-3 text-[15px] leading-relaxed text-[#EDE6DA]/80">{t(`el.${ELEMENT_OF[e.sign]}`)}</p>
          <p className="mt-5 rounded-xl bg-[#6E2340]/30 p-4 text-sm leading-relaxed">{t(e.solar ? "doSolar" : "doLunar")}</p>
          <button type="button" onClick={() => ics([e], `house-of-venus-eclipse-${e.at.slice(0, 10)}.ics`)} className="mt-6 inline-flex h-11 items-center gap-2 bg-[#EDE6DA] px-5 text-[11px] tracking-[0.2em] text-[#0C0B0D] uppercase transition-transform hover:scale-[1.03]"><Icon name="plus" className="h-4 w-4" />{t("add")}</button>
          <p className="mt-3 text-[11px] text-[#EDE6DA]/45">{t("note")}</p>
        </div>
      </div>
    </div>
  );
}
