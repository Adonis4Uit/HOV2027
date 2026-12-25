"use client";
import { useTranslations } from "next-intl";
import { useAuth } from "./AuthProvider";

/** A paused account sees one quiet page instead of the shop (Admin › Users › Pause). */
export function BlockedGate() {
  const { profile, signOut } = useAuth();
  const t = useTranslations("Blocked");
  if (!profile?.blocked) return null;
  const joined = profile.blocked_reason === "joined";
  return (
    <div role="alertdialog" aria-modal="true" aria-labelledby="hov-blocked" className="fixed inset-0 z-[120] grid place-items-center bg-bg/95 p-6 backdrop-blur-md">
      <div className="max-w-md text-center">
        <p className="font-display text-5xl text-gold">♀</p>
        <h2 id="hov-blocked" className="mt-6 font-display text-4xl">{t(joined ? "joined" : "title")}</h2>
        <p className="mt-4 text-muted">{t(joined ? "joinedX" : "lead")}</p>
        <p className="mt-6 text-sm">{t("contact")} <a href="mailto:hov@houseofvenus.pl" className="border-b border-ink">hov@houseofvenus.pl</a></p>
        <button type="button" onClick={() => void signOut()} className="mt-8 inline-flex h-12 items-center bg-ink px-8 text-[11px] tracking-[0.25em] text-bg uppercase">{t("signOut")}</button>
      </div>
    </div>
  );
}
