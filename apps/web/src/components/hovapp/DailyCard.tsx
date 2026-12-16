"use client";
import { useAuth } from "@/components/auth/AuthProvider";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { ArcanumCard } from "@/components/matrix/ArcanumCard";
import { useOracle } from "@/components/matrix/OracleProvider";
import { pickLang } from "@/lib/tarot";
import { useFeature } from "@/components/ui/SiteUi";
import { Flip3D } from "./extras/Flip3D";

/** The card of the day: face down until you turn it; the same card all day for the same person. */
export function DailyCard({ seed }: { seed: string }) {
  const t = useTranslations("HovApp.daily");
  const lang = pickLang(useLocale());
  const { arcanum } = useOracle();
  const today = new Date().toISOString().slice(0, 10);
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const fancy = useFeature("cards3d");
  useEffect(() => {
    try {
      setOpen(localStorage.getItem("hov.app.daily") === `${today}|${seed}`);
    } catch { /* storage blocked */ }
  }, [today, seed]);
  let h = 2166136261;
  for (const c of `${today}|${seed}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const a = arcanum((Math.abs(h) % 22) + 1);
  const turn = () => {
    setOpen(true);
    try {
      localStorage.setItem("hov.app.daily", `${today}|${seed}`);
    } catch { /* storage blocked */ }
    // Signed in: the day's card is kept in the app's own diary.
    if (user) void supabaseBrowser().from("app_daily_cards").upsert({ user_id: user.id, day: today, card: (Math.abs(h) % 22) + 1 }, { onConflict: "user_id,day", ignoreDuplicates: true }).then(() => {}, () => {});
  };
  return (
    <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 backdrop-blur">
      <p className="text-[10px] tracking-[0.3em] text-[color:var(--app-gold)] uppercase">{t("kicker")}</p>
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
              <span className="absolute inset-x-0 bottom-3 text-center text-[9px] tracking-[0.3em] text-[color:var(--app-glow)]/80 uppercase animate-pulse">{t("turn")}</span>
            </button>
          )}
        </div>
        <div className="min-w-0">
          {open ? (
            <div className="animate-[hov-app-in_.7s_.25s_backwards]">
              <p className="font-mono text-[11px] text-[color:var(--app-gold)]">{a.numeral}</p>
              <p className="mt-1 font-display text-2xl leading-tight">{a.title[lang]}</p>
              <p className="mt-3 text-sm leading-relaxed text-[color:var(--app-ink)]/75">{a.style[lang]}</p>
              <p className="mt-3 flex flex-wrap gap-1.5">{a.keywords[lang].slice(0, 3).map((k) => <span key={k} className="rounded-full border border-white/15 px-2.5 py-1 text-[9px] tracking-[0.16em] uppercase">{k}</span>)}</p>
            </div>
          ) : (
            <>
              <p className="font-display text-2xl leading-tight">{t("title")}</p>
              <p className="mt-2 text-sm text-[color:var(--app-ink)]/65">{t("lead")}</p>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
