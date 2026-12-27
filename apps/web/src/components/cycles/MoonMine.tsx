"use client";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { Link } from "@/i18n/navigation";
import { bornAt, instantOf, moonShape, signAt } from "@/lib/born";
import { cn } from "@/lib/cn";
import { BirthPhase } from "./BirthPhase";
import { H2, lineOf, MoonDisc, Night, Rows, useBorn } from "./kit";

export const MOON_ROWS = ["calm", "home", "wear", "night", "storm", "gift"] as const;
type Mine = { sign: Sign; degree: number; angle: number; venus: Sign; turn: { at: Date; first: Sign; after: Sign } | null };

/** Idea 13: the Moon of the birth and what calms her. `links` = the twelve pages exist (site); in the app they open here. */
export function MoonMine({ signs, signsIn, app }: { signs: Record<Sign, string>; signsIn: Record<Sign, string>; app?: boolean }) {
  const t = useTranslations("MoonIn"), fmt = useFormatter(), b = useBorn(), [me, setMe] = useState<Mine | null>(null), [pick, setPick] = useState<Sign | null>(null);
  useEffect(() => {
    if (!b.born) return setMe(null);
    let off = false; const q = b.born;
    void import("@hov/astro").then(({ eclipticLongitude, moonPhase }) => {
      if (off) return;
      const at = bornAt(q), lon = eclipticLongitude("Moon", at), angle = moonPhase(at).angle; let turn: Mine["turn"] = null;
      if (!q.time) {
        // Without the hour: does the Moon change sign that day?
        const zone = q.city?.timeZone, a = instantOf(q.date, "00:00", zone).getTime(), z = a + 86_400_000 - 60_000, s0 = signAt(eclipticLongitude("Moon", new Date(a))), s1 = signAt(eclipticLongitude("Moon", new Date(z)));
        if (s0 !== s1) { let lo = a, hi = z; while (hi - lo > 60_000) { const m = (lo + hi) / 2; if (signAt(eclipticLongitude("Moon", new Date(m))) === s0) lo = m; else hi = m; } turn = { at: new Date(hi), first: s0, after: s1 }; }
      }
      setMe({ sign: signAt(lon), degree: Math.floor(lon % 30), angle, venus: signAt(eclipticLongitude("Venus", at)), turn }); setPick(null);
    });
    return () => { off = true; };
  }, [b.born]);
  const s = me ? (pick ?? me.sign) : null, time = me?.turn ? fmt.dateTime(me.turn.at, { hour: "2-digit", minute: "2-digit", timeZone: b.born?.city?.timeZone ?? "UTC" }) : "";
  return (
    <div className="space-y-16 md:space-y-24">
      <Night b={b} title={t("title")} lead={t("lead")} button={t("go")} glow="#24304f" art={<MoonDisc angle={me?.angle ?? 128} label={me ? t(`phases.${moonShape(me.angle)}`) : ""} className="mx-auto w-[min(62vw,340px)] lg:w-full lg:max-w-[400px]" />}>
        {me && s && <>
          <p className="mt-4 flex items-center gap-4"><SignGlyph sign={s} variant="line" className="h-10 w-10 shrink-0 text-[#D9B36A]" /><span className="min-w-0 font-display text-[clamp(2.3rem,7.4vw,4.2rem)] leading-[0.98]">{t("yours", { sign: signsIn[s] })}</span></p>
          <p className="mt-4 text-[16.5px] text-white/75">{!me.turn && <>{t("degree", { deg: me.degree })} · </>}{t("born", { phase: t(`phases.${moonShape(me.angle)}`) })}</p>
          {me.turn && <div className="mt-6 rounded-2xl border border-white/15 p-5"><p className="text-[16.5px] leading-relaxed text-white/85">{t("either", { time })}</p><div className="mt-4 grid gap-2.5 sm:grid-cols-2">{([[me.turn.first, "first"], [me.turn.after, "after"]] as const).map(([x, k]) => <button key={k} type="button" aria-pressed={s === x} onClick={() => setPick(x)} className={cn("min-h-14 rounded-2xl border px-4 py-2.5 text-left transition-colors", s === x ? "border-[#C9A46A] bg-[#C9A46A] text-[#1A0A14]" : "border-white/25 hover:border-[#C9A46A]")}><span className="block text-[14.5px] opacity-80">{t(k, { time })}</span><span className="block text-[17px]">{signs[x]}</span></button>)}</div></div>}
          <p className="mt-7 max-w-lg font-display text-[clamp(1.35rem,3.4vw,1.75rem)] leading-snug text-white/90">{t(`signs.${s}.calm`)}</p>
          {!app && <Link href={`/astrology/moon/${s}`} className="mt-5 mr-9 inline-flex min-h-12 items-center gap-2.5 text-[17px] text-[#E8CB8F] underline underline-offset-[6px]">{t("read")}<Icon name="arrow" className="h-4 w-4" /></Link>}
        </>}
      </Night>
      {me && s && <>
        <Rows app={app} rows={MOON_ROWS.slice(1).map((k) => [t(k), t(`signs.${s}.${k}`)])} />
        <div className={cn("rounded-[22px] border p-6 sm:p-9", lineOf(app))}><h2 className="font-display text-[clamp(1.7rem,4.6vw,2.5rem)] leading-tight">{t("with")}</h2><p className="mt-3 max-w-2xl text-[17px] leading-relaxed opacity-85">{t("withText", { venus: signsIn[me.venus], moon: signsIn[s] })}</p></div>
      </>}
      <BirthPhase mine={me ? moonShape(me.angle) : null} app={app} />
      {app && <section><h2 className={H2}>{t("all")}</h2><p className="mt-4 text-[17px] leading-relaxed opacity-80">{t("allLead")}</p>
        <div className={cn("mt-6 border-b", lineOf(app))}>{SIGNS.map((x) => <details key={x} name="moons" className={cn("group border-t", lineOf(app))}><summary className="flex min-h-16 cursor-pointer list-none items-center gap-4 [&::-webkit-details-marker]:hidden"><SignGlyph sign={x} variant="line" className="h-6 w-6 shrink-0 text-[color:var(--app-gold)]" /><span className="min-w-0 flex-1 font-display text-xl">{t("ofSign", { sign: signsIn[x] })}</span><Icon name="arrow" className="h-4 w-4 rotate-90 opacity-60 transition-transform group-open:-rotate-90" /></summary><dl className="space-y-4 pb-7">{MOON_ROWS.map((k) => <div key={k}><dt className="text-[14.5px] opacity-70">{t(k)}</dt><dd className="mt-0.5 text-[16.5px] leading-relaxed">{t(`signs.${x}.${k}`)}</dd></div>)}</dl></details>)}</div></section>}
    </div>
  );
}
