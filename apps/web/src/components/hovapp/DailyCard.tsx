"use client";
import { CardName } from "@/components/matrix/CardName";
import { useAuth } from "@/components/auth/AuthProvider";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { ArcanumCard } from "@/components/matrix/ArcanumCard";
import { useOracle } from "@/components/matrix/OracleProvider";
import { cardHits } from "@/lib/card-hits";
import { dayCard, dayKey } from "@/lib/day-card";
import { pickLang } from "@/lib/tarot";
import { useFeature } from "@/components/ui/SiteUi";
import { SaveCard } from "@/components/mine/SaveCard";
import { CardVoice } from "@/components/mine/Voice";
import { Flip3D } from "./extras/Flip3D";
import { MorningCard } from "./MorningCard";

/** The card of the day: face down until you turn it; the same card all day for the same person. */
export function DailyCard({ seed }: { seed: string }) {
  const t = useTranslations("HovApp.daily"), rank = useFeature("cardRanking");
  const lang = pickLang(useLocale());
  const { arcanum } = useOracle();
  const today = dayKey();
  const { user, profile, loading } = useAuth();
  const [open, setOpen] = useState(false);
  const fancy = useFeature("cards3d"), morning = useFeature("cardPush"), phone = useFeature("phonePush"), bells = useFeature("reminders");
  // From the notification of the morning: `?card=open` turns it by itself, `?card=1` only brings it on the screen.
  const box = useRef<HTMLElement>(null), [asked, setAsked] = useState(false);
  useEffect(() => {
    const u = new URL(window.location.href), c = u.searchParams.get("card");
    if (!c) return;
    setAsked(c === "open");
    u.searchParams.delete("card");
    window.history.replaceState(window.history.state, "", u);
    // Twice: the opening curtain and the blocks above may still move the page.
    for (const ms of [500, 2600]) setTimeout(() => { const r = box.current?.getBoundingClientRect(); if (r && (r.top < 0 || r.bottom > window.innerHeight)) box.current?.scrollIntoView({ block: "center", behavior: "smooth" }); }, ms);
  }, []);
  useEffect(() => {
    try {
      setOpen(localStorage.getItem("hov.app.daily") === `${today}|${seed}`);
    } catch { /* storage blocked */ }
  }, [today, seed]);
  const n = dayCard(today, seed), a = arcanum(n);
  const turn = () => {
    setOpen(true);
    // One count a day for this device (E11).
    try { if (rank && localStorage.getItem("hov.app.daily") !== `${today}|${seed}`) cardHits("out", "day", [dayCard(today, seed)]); } catch { /* storage blocked */ }
    try {
      localStorage.setItem("hov.app.daily", `${today}|${seed}`);
    } catch { /* storage blocked */ }
    // Signed in: the day's card is kept in the app's own diary.
    if (user) void supabaseBrowser().from("app_daily_cards").upsert({ user_id: user.id, day: today, card: n }, { onConflict: "user_id,day", ignoreDuplicates: true }).then(() => {}, () => {});
  };
  // Only once the account is known: before, the card would be the one of a guest.
  useEffect(() => {
    if (!asked || loading) return;
    const id = setTimeout(turn, 900);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asked, loading, seed]);
  return (
    <section ref={box} className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 backdrop-blur">
      <p className="text-[11px] tracking-[0.24em] text-[color:var(--app-gold)] uppercase">{t("kicker")}</p>
      <div className="mt-4 grid grid-cols-[130px_1fr] items-center gap-5 sm:grid-cols-[160px_1fr]">
        <div className="[perspective:900px]">
          {fancy ? (
            <Flip3D a={a} lang={lang} open={open} onTurn={turn} label={t("turn")} sizes="160px" />
          ) : open ? (
            <div className="animate-[hov-flip-in_.8s_cubic-bezier(.2,.8,.2,1)_both] [transform-style:preserve-3d]">
              <ArcanumCard a={a} lang={lang} sizes="160px" />
            </div>
          ) : (
            <button type="button" onClick={turn} aria-label={t("turn")} className="group relative block aspect-[2/3] w-full overflow-hidden rounded-[10px] border border-[color:var(--app-gold)]/50 bg-[radial-gradient(circle_at_50%_40%,#7A1E4E,#2A0B1D_70%)] shadow-[0_20px_50px_-20px_rgba(0,0,0,.9)] transition-transform duration-500 hover:-translate-y-1 hover:rotate-[-1.5deg]">
              <span className="absolute inset-2 rounded-[6px] border border-[color:var(--app-gold)]/40" />
              <span className="absolute inset-0 flex items-center justify-center font-display text-5xl text-[color:var(--app-glow)] drop-shadow-[0_0_12px_rgba(255,226,170,.7)]">♀</span>
              <span className="absolute inset-x-0 bottom-3 text-center text-[11px] tracking-[0.17em] text-[color:var(--app-glow)]/80 uppercase animate-pulse">{t("turn")}</span>
            </button>
          )}
        </div>
        <div className="min-w-0">
          {open ? (
            <div className="animate-[hov-app-in_.7s_.25s_backwards]">
              <p className="font-mono text-[11px] text-[color:var(--app-gold)]">{a.numeral}</p>
              <p className="mt-1 font-display text-2xl leading-tight"><CardName t={a.full[lang]} /></p>
              <p className="mt-3 text-sm leading-relaxed text-[color:var(--app-ink)]/75">{a.style[lang]}</p>
              <CardVoice n={n} className="mt-3 border-t border-white/15 pt-3 font-display text-[1.15rem] leading-snug text-[color:var(--app-glow)]" />
              <p className="mt-3 flex flex-wrap gap-1.5">{a.keywords[lang].slice(0, 3).map((k) => <span key={k} className="rounded-full border border-white/15 px-2.5 py-1 text-[11px] tracking-[0.09em] uppercase">{k}</span>)}</p>
            </div>
          ) : (
            <>
              <p className="font-display text-2xl leading-tight">{t("title")}</p>
              <p className="mt-2 text-sm text-[color:var(--app-ink)]/65">{t("lead")}</p>
            </>
          )}
        </div>
      </div>
      {open && <SaveCard n={n} app className="mt-5" />}
      {morning && phone && bells && <div className="mt-5 border-t border-white/10 pt-2"><MorningCard born={!profile?.birth_date && seed !== "guest" ? seed : undefined} /></div>}
    </section>
  );
}
