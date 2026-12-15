"use client";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { rememberBirth } from "@/components/auth/useBirth";
import { saveAstroProfile } from "@/lib/actions/account";

/** First step in the app: a birth date (and time if known), kept in the astral profile or this browser. */
export function BirthSetup() {
  const t = useTranslations("HovApp.setup");
  const { user, refresh } = useAuth();
  const [date, setDate] = useState("");
  const [pending, start] = useTransition();
  const save = () => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
    start(async () => {
      rememberBirth({ date });
      if (user) {
        await saveAstroProfile({ date });
        await refresh();
      } else window.location.reload();
    });
  };
  return (
    <div className="rounded-3xl border border-[#C9A46A]/30 bg-white/[0.04] p-6 backdrop-blur">
      <p className="text-[10px] tracking-[0.3em] text-[#C9A46A] uppercase">{t("kicker")}</p>
      <p className="mt-2 font-display text-2xl leading-snug">{t("title")}</p>
      <p className="mt-2 text-sm text-[#EDE6DA]/65">{t("lead")}</p>
      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
        <input type="date" min="1900-01-01" max={new Date().toISOString().slice(0, 10)} value={date} onChange={(e) => setDate(e.target.value)} className="h-12 flex-1 rounded-xl border border-white/15 bg-black/30 px-4 text-lg [color-scheme:dark] focus:border-[#C9A46A] focus:outline-none" />
        <button type="button" onClick={save} disabled={pending || !date} className="h-12 rounded-xl bg-[linear-gradient(135deg,#E3C27E,#B98A3E)] px-6 text-[11px] font-medium tracking-[0.24em] text-[#1A0410] uppercase disabled:opacity-40">{pending ? "…" : t("cta")}</button>
      </div>
      <p className="mt-3 text-xs text-[#EDE6DA]/45">{user ? t("savedProfile") : t("savedBrowser")}</p>
    </div>
  );
}
