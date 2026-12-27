"use client";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import type { Sign } from "@hov/astro/zodiac";
import { VenusPerfume } from "@/components/astrology/VenusPerfume";
import { useFeature } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { shopDay } from "@/lib/lunar-shop";
import { markBadge, trackVisit } from "@/lib/app-badges";
import { COLOURS } from "@/lib/style";
import type { TodaySky } from "./TodayView";
import { useMyChart } from "./useMyChart";
import { SiteLink } from "@/components/hovapp/SiteLink";

const card = "rounded-3xl border border-white/10 bg-white/[0.03] p-6 backdrop-blur";
const kicker = "text-[11px] tracking-[0.24em] text-[color:var(--app-gold)] uppercase";
const btn = "inline-flex min-h-10 items-center justify-center gap-2 rounded-full border px-4 text-center text-[11px] tracking-[0.14em] uppercase";
const WATCH = "hov.app.venusWatch";
const VOICE_LANG: Record<string, string> = { pl: "pl-PL", en: "en-GB", it: "it-IT" };

/** The question of the week in the Salon; null when its page is closed. */
export type TodayQuestion = { q: string; dates: string } | null;

/** HOV app › Today, the extras with their own switches (Admin › HOV APP › Features): Venus changes sign, outfit of the day, voice, lunar shopping, perfume. */
export function TodayExtras({ sky, question }: { sky: TodaySky; question?: TodayQuestion }) {
  const on = { question: useFeature("weekQuestion"),  alert: useFeature("venusAlerts"), voice: useFeature("voiceReading"), shop: useFeature("lunarShop"), perfume: useFeature("perfume") };
  const { chart } = useMyChart();
  const myVenus = (chart?.venus.sign ?? null) as Sign | null;
  useEffect(() => trackVisit(sky.moon.step), [sky.moon.step]);
  return (
    <div className="space-y-6">
      {on.question && question && <WeekCard {...question} />}
      {on.voice && <VoiceReading sky={sky} myVenus={myVenus} />}
      {on.alert && <VenusChange sky={sky} />}
      {on.shop && <LunarToday sky={sky} />}
      {on.perfume && <VenusPerfume sign={myVenus ?? sky.venus.sign} whose={myVenus ? "mine" : "now"} dark />}
    </div>
  );
}

/** The question of the week, one tap from the answers. */
function WeekCard({ q, dates }: { q: string; dates: string }) {
  const t = useTranslations("WeekQuestion"), x = useTranslations("HovApp.todayX");
  return (
    <Link href="/hovapp/question" className="group block rounded-3xl bg-[radial-gradient(120%_140%_at_100%_0%,#6E2340_0%,#2a1120_55%,#190c14_100%)] p-6 pt-7 text-[#F3E9DD]">
      <span className="block text-[15px] text-[#E7CB93]">{t("kicker")}, <span className="whitespace-nowrap">{dates}</span></span>
      <span className="mt-3 block font-display text-[31px] leading-[1.08] text-balance">{q}</span>
      <span className="mt-6 inline-flex min-h-11 items-center gap-2.5 rounded-full border border-[#C9A46A]/60 px-5 text-[16px]">{x("question.go")}<span aria-hidden className="transition-transform group-hover:translate-x-1">→</span></span>
    </Link>
  );
}

function useNotify() {
  return async (title: string, body: string) => {
    try {
      const reg = "serviceWorker" in navigator ? await navigator.serviceWorker.getRegistration() : undefined;
      if (reg) await reg.showNotification(title, { body, icon: "/brand/icon-192.png", tag: "hov-venus" });
      else new Notification(title, { body, icon: "/brand/icon-192.png" });
    } catch { /* notifications unavailable */ }
  };
}

function VenusChange({ sky }: { sky: TodaySky }) {
  const t = useTranslations("HovApp.todayX");
  const tin = useTranslations("SignsIn");
  const tst = useTranslations("Style");
  const notify = useNotify();
  const [watch, setWatch] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const days = sky.venus.next ? Math.max(1, Math.round((Date.parse(sky.venus.next.date) - Date.now()) / 86_400_000)) : null;
  const soon = !!sky.venus.next && days !== null && days <= 3;
  useEffect(() => {
    const w = localStorage.getItem(WATCH);
    setWatch(w);
    // Venus has entered the sign you were waiting for: tell it once, the first time the app opens.
    if (w && w === sky.venus.sign) {
      localStorage.removeItem(WATCH);
      setWatch(null);
      if ("Notification" in window && Notification.permission === "granted") void notify(t("arrived.title", { sign: tin(sky.venus.sign) }), t("arrived.text"));
      setMsg(t("arrived.title", { sign: tin(sky.venus.sign) }));
    }
  }, [sky.venus.sign, notify, t, tin]);
  const ask = async () => {
    if (!sky.venus.next) return;
    localStorage.setItem(WATCH, sky.venus.next.sign);
    setWatch(sky.venus.next.sign);
    if ("Notification" in window && Notification.permission === "default") {
      const p = await Notification.requestPermission().catch(() => "denied");
      setMsg(p === "granted" ? t("notifyOn") : t("notifyNoPerm"));
    } else setMsg(t("notifyOn"));
  };
  const sign = soon ? sky.venus.next!.sign : sky.venus.sign;
  return (
    <section className={cn(card, soon && "border-[color:var(--app-gold)]/50")}>
      {soon ? (
        <>
          <p className={kicker}>{t("alert.kicker")}</p>
          <h2 className="mt-2 font-display text-3xl leading-tight">{t("alert.title", { sign: tin(sky.venus.next!.sign), n: days! })}</h2>
          <p className="mt-2 text-sm text-[color:var(--app-ink)]/70">{t("alert.text")}</p>
        </>
      ) : (
        <>
          <p className={kicker}>{t("outfit.kicker")}</p>
          <h2 className="mt-2 font-display text-3xl leading-tight">{t("outfit.title", { sign: tin(sign) })}</h2>
        </>
      )}
      <div className="mt-5 grid grid-cols-[auto_1fr] items-start gap-4">
        <span className="flex flex-col gap-1.5">{COLOURS[sign].map((h) => <span key={h} className="h-7 w-7 rounded-full border border-white/20" style={{ background: h }} />)}</span>
        <div className="min-w-0">
          <p className="font-display text-xl leading-tight">{tst(`${sign}.archetype`)}</p>
          <p className="mt-1 text-sm leading-relaxed text-[color:var(--app-ink)]/75">{tst(`${sign}.essence`)}</p>
          <p className="mt-3 text-[11px] tracking-[0.16em] text-[color:var(--app-ink)]/55 uppercase">{t("outfit.piece")}</p>
          <p className="mt-1 text-sm">{tst(`${sign}.signature`)}</p>
          <p className="mt-2 text-xs text-[color:var(--app-ink)]/60">{tst(`${sign}.fabrics`)}</p>
        </div>
      </div>
      <div className="mt-5 flex flex-wrap gap-2">
        {soon && !watch && <button type="button" onClick={() => void ask()} className={cn(btn, "border-[color:var(--app-gold)] bg-[color:var(--app-gold)]/15 text-[color:var(--app-glow)]")}>{t("notify")}</button>}
        {soon && watch && <span className={cn(btn, "border-white/15 text-[color:var(--app-ink)]/70")}>✓ {t("notifyOn")}</span>}
        <SiteLink href={`/shop?venus=${sign}`} className={cn(btn, "border-white/20")}>{t("outfit.shop")} →</SiteLink>
      </div>
      {msg && <p className="mt-3 text-xs text-[color:var(--app-ink)]/65">{msg}</p>}
    </section>
  );
}

function LunarToday({ sky }: { sky: TodaySky }) {
  const tl = useTranslations("LunarShop");
  const tin = useTranslations("SignsIn");
  const sd = shopDay(sky.moon.step, sky.moon.sign);
  return (
    <section className={card}>
      <div className="flex items-center justify-between gap-3">
        <p className={cn(kicker, "min-w-0")}>{tl("kicker")}</p>
        <p className="shrink-0 text-[color:var(--app-gold)]" aria-label={`${tl("score")}: ${sd.score}/5`}>{"★".repeat(sd.score)}<span className="opacity-25">{"★".repeat(5 - sd.score)}</span></p>
      </div>
      <h2 className="mt-2 font-display text-2xl leading-tight">{tl(`kind.${sd.kind}.title`)}</h2>
      <p className="mt-1 text-sm leading-relaxed text-[color:var(--app-ink)]/75">{tl(`kind.${sd.kind}.text`)}</p>
      <p className="mt-2 text-xs text-[color:var(--app-ink)]/60">{tin(sky.moon.sign)} · {tl(`element.${sd.element}`)}</p>
    </section>
  );
}

function VoiceReading({ sky, myVenus }: { sky: TodaySky; myVenus: Sign | null }) {
  const t = useTranslations("HovApp.todayX");
  const tin = useTranslations("SignsIn");
  const tst = useTranslations("Style");
  const ta = useTranslations("Astrology");
  const tm = useTranslations("MoonCal");
  const tl = useTranslations("LunarShop");
  const fmt = useFormatter();
  const locale = useLocale();
  const [state, setState] = useState<"idle" | "play" | "none">("idle");
  const u = useRef<SpeechSynthesisUtterance | null>(null);
  useEffect(() => {
    if (!("speechSynthesis" in window)) setState("none");
    return () => { if ("speechSynthesis" in window) speechSynthesis.cancel(); };
  }, []);
  const read = () => {
    if (!("speechSynthesis" in window)) return setState("none");
    if (state === "play") { speechSynthesis.cancel(); setState("idle"); return; }
    const phases = ta.raw("phases") as string[];
    const tips = tm.raw("phaseTips") as string[];
    const sd = shopDay(sky.moon.step, sky.moon.sign);
    const v = myVenus ?? sky.venus.sign;
    const text = [
      t("voice.intro", { date: fmt.dateTime(new Date(), { weekday: "long", day: "numeric", month: "long" }) }),
      t("voice.venus", { sign: tin(sky.venus.sign) }),
      `${phases[sky.moon.step]}. ${tips[sky.moon.step]}`,
      `${tst(`${v}.archetype`)}. ${tst(`${v}.essence`)}`,
      tl(`kind.${sd.kind}.text`),
    ].join(" ");
    const x = new SpeechSynthesisUtterance(text);
    x.lang = VOICE_LANG[locale] ?? "en-GB";
    const voice = speechSynthesis.getVoices().find((vo) => vo.lang.toLowerCase().startsWith(locale));
    if (voice) x.voice = voice;
    x.rate = 0.95;
    x.onend = () => setState("idle");
    x.onerror = () => setState("idle");
    u.current = x;
    speechSynthesis.cancel();
    speechSynthesis.speak(x);
    setState("play");
    markBadge("voice");
  };
  if (state === "none") return null;
  return (
    <button type="button" onClick={read} className={cn("flex w-full items-center gap-4 rounded-3xl border border-white/10 bg-white/[0.03] p-4 text-left backdrop-blur transition-colors hover:border-[color:var(--app-gold)]/60", state === "play" && "border-[color:var(--app-gold)]/60")}>
      <span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[color:var(--app-gold)]/15 text-[color:var(--app-glow)]">
        {state === "play" ? (
          <span className="flex h-5 items-end gap-[3px]" aria-hidden>{[0, 1, 2, 3].map((i) => <span key={i} className="w-[3px] animate-[hov-eq_0.9s_ease-in-out_infinite] rounded-full bg-current" style={{ animationDelay: `${i * 0.15}s`, height: "100%" }} />)}</span>
        ) : (
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden><path d="M8 5v14l11-7z" /></svg>
        )}
      </span>
      <span className="min-w-0">
        <span className="block font-display text-xl leading-tight">{state === "play" ? t("voice.stop") : t("voice.title")}</span>
        <span className="block text-[11px] text-[color:var(--app-ink)]/60">{t("voice.text")}</span>
      </span>
    </button>
  );
}
