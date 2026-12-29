"use client";
import { ELEMENT_OF, SIGNS, type Sign } from "@hov/astro/zodiac";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useFeature } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import { isoWeek } from "@/lib/extras";
import { useLiveSky } from "@/lib/offline/live";
import { cn } from "@/lib/cn";
import { track } from "@/lib/track";
import { Gated } from "../Gate";
import { useMyChart } from "../useMyChart";

export type WeekEvent = { kind: "new" | "full" | "quarter1" | "quarter3" | "ingress"; date: string; body?: string; sign?: Sign };
const VOICE: Record<string, string> = { pl: "pl-PL", en: "en-GB", it: "it-IT" };
const house = (from: Sign, to: Sign) => ((SIGNS.indexOf(to) - SIGNS.indexOf(from) + 12) % 12) + 1;

/** Your week read aloud: the sky of the next seven days seen from your Venus and your Sun. */
type Week = { events: WeekEvent[]; venusSign: Sign; sunSign: Sign; week: string };
export function WeeklyAudio({ rate, at, ...made }: Week & { rate: number; at?: string }) {
  const { events, venusSign, sunSign, week } = useLiveSky<Week>(made, at, (m, now) => { const s = m.skyNow(now), of = (b: string) => s.planets.find((p) => p.body === b)!.sign; return { events: m.weekAhead(now, 7) as WeekEvent[], venusSign: of("Venus"), sunSign: of("Sun"), week: isoWeek(now) }; });
  const t = useTranslations("Extras.audio");
  const tSign = useTranslations("Signs");
  const tSignIn = useTranslations("SignsIn");
  const tp = useTranslations("Extras.wheel.p");
  const locale = useLocale();
  const on = useFeature("weeklyAudio");
  const { profile } = useAuth();
  const { chart, loading } = useMyChart();
  const [state, setState] = useState<"idle" | "play" | "pause">("idle");
  const [speed, setSpeed] = useState(rate);
  const [line, setLine] = useState(-1);
  const stop = useRef(false);
  const lines = useMemo(() => {
    if (!chart) return [];
    const myV = chart.venus.sign, myS = chart.sun.sign;
    const name = (profile?.full_name ?? "").split(" ")[0];
    const day = (iso: string) => new Date(iso).toLocaleDateString(locale, { weekday: "long" });
    const out = [name ? t("introName", { name }) : t("intro")];
    out.push(t("venusHouse", { sign: tSignIn(venusSign), text: t(`house.${house(myV, venusSign)}`) }));
    out.push(t("sunHouse", { sign: tSignIn(sunSign), text: t(`house.${house(myS, sunSign)}`) }));
    for (const e of events) {
      const s = e.sign ? tSignIn(e.sign) : "";
      const mine = e.sign && (e.sign === myS || e.sign === myV) ? ` ${t("yourSign")}` : "";
      if (e.kind === "ingress" && e.body) out.push(t("ingress", { day: day(e.date), body: tp(e.body.toLowerCase()), sign: s }) + mine);
      else out.push(t(`phase.${e.kind}`, { day: day(e.date), sign: s }) + mine);
    }
    out.push(t(`tip.${ELEMENT_OF[venusSign]}`));
    out.push(t("outro"));
    return out;
  }, [chart, events, venusSign, sunSign, locale, profile, t, tSignIn, tp]);
  useEffect(() => () => { stop.current = true; window.speechSynthesis?.cancel(); }, []);
  const speak = (from = 0) => {
    const ss = window.speechSynthesis;
    if (!ss) return;
    ss.cancel();
    stop.current = false;
    setState("play");
    track("weeklyAudio");
    const voice = ss.getVoices().find((v) => v.lang.startsWith(locale)) ?? null;
    const go = (i: number) => {
      if (stop.current || i >= lines.length) { setState("idle"); setLine(-1); return; }
      setLine(i);
      const u = new SpeechSynthesisUtterance(lines[i]);
      u.lang = VOICE[locale] ?? "en-GB";
      if (voice) u.voice = voice;
      u.rate = speed;
      u.onend = () => go(i + 1);
      u.onerror = () => go(i + 1);
      ss.speak(u);
    };
    go(from);
  };
  if (!on) return <p className="text-center text-sm opacity-70">{t("off")}</p>;
  if (loading) return <div className="h-40 animate-pulse rounded-3xl bg-white/5" />;
  if (!chart)
    return (
      <div className="rounded-3xl border border-white/10 p-6 text-center">
        <p className="text-sm opacity-80">{t("noBirth")}</p>
        <Link href="/hovapp/me" className="mt-4 inline-flex min-h-11 items-center rounded-full bg-[color:var(--app-gold)] px-6 text-[11px] tracking-[0.16em] text-[color:var(--app-bg)] uppercase">{t("addBirth")}</Link>
      </div>
    );
  return (
    <Gated kind="weeklyAudio" keyId={week}>
      <div className="space-y-5">
        <section className="flex flex-col items-center gap-4 rounded-3xl border border-white/10 bg-[radial-gradient(100%_100%_at_50%_0%,rgb(var(--app-tint)/.45),transparent_65%)] p-6 text-center">
          <p className="text-[11px] tracking-[0.24em] text-[color:var(--app-gold)] uppercase">{t("forSigns", { venus: tSign(chart.venus.sign), sun: tSign(chart.sun.sign) })}</p>
          <div className="flex items-end gap-1" aria-hidden>{Array.from({ length: 14 }, (_, i) => <span key={i} className={cn("w-1.5 rounded-full bg-[color:var(--app-gold)] transition-all", state === "play" ? "animate-[hov-eq_1s_ease-in-out_infinite]" : "")} style={{ height: `${10 + ((i * 7) % 23)}px`, animationDelay: `${i * 0.07}s` }} />)}</div>
          <div className="flex flex-wrap justify-center gap-2">
            {state !== "play" ? (
              <button type="button" onClick={() => (state === "pause" ? (window.speechSynthesis.resume(), setState("play")) : speak())} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[color:var(--app-gold)] px-7 text-[11px] tracking-[0.2em] text-[color:var(--app-bg)] uppercase">▶︎ {state === "pause" ? t("resume") : t("play")}</button>
            ) : (
              <button type="button" onClick={() => { window.speechSynthesis.pause(); setState("pause"); }} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[color:var(--app-gold)] px-7 text-[11px] tracking-[0.2em] text-[color:var(--app-bg)] uppercase">❚❚ {t("pause")}</button>
            )}
            {state !== "idle" && <button type="button" onClick={() => { stop.current = true; window.speechSynthesis.cancel(); setState("idle"); setLine(-1); }} className="inline-flex min-h-12 items-center rounded-full border border-white/20 px-5 text-[11px] tracking-[0.2em] uppercase">■ {t("stop")}</button>}
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="opacity-70">{t("speed")}</span>
            {[0.8, 0.95, 1.1].map((v) => <button key={v} type="button" onClick={() => setSpeed(v)} className={cn("min-h-8 rounded-full border px-3", Math.abs(speed - v) < 0.01 ? "border-[color:var(--app-gold)] text-[color:var(--app-glow)]" : "border-white/15")}>{v}×</button>)}
          </div>
          {typeof window !== "undefined" && !window.speechSynthesis && <p className="text-xs opacity-70">{t("noVoice")}</p>}
        </section>
        <ol className="space-y-2">
          {lines.map((l, i) => (
            <li key={i}><button type="button" onClick={() => speak(i)} className={cn("w-full rounded-2xl border px-4 py-3 text-left text-sm leading-relaxed transition-colors", line === i ? "border-[color:var(--app-gold)] bg-[color:var(--app-gold)]/10" : "border-white/10")}>{l}</button></li>
          ))}
        </ol>
      </div>
    </Gated>
  );
}
