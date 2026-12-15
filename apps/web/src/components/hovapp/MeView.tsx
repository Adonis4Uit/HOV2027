"use client";
import { useLocale, useTranslations } from "next-intl";
import { useAuth } from "@/components/auth/AuthProvider";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import type { Sign } from "@hov/astro/zodiac";
import { AppWallet, type PayInfo, type WalletPlans } from "./AppWallet";
import { useMyChart } from "./useMyChart";

type Reading = { kind: string; price: string };

/** HOV app › Me: your profile and sky, Premium, credit packs, the paid readings, language and the boutique. */
export function MeView({ plans, readings, pay }: { plans: WalletPlans; readings: Reading[]; pay: PayInfo }) {
  const t = useTranslations("HovApp.me");
  const tr = useTranslations("Readings");
  const ts = useTranslations("Signs");
  const locale = useLocale();
  const router = useRouter();
  const path = usePathname();
  const { user, profile, signOut } = useAuth();
  const { chart } = useMyChart();
  const name = profile?.full_name || t("guest");
  return (
    <div className="space-y-8">
      <section className="rounded-[2rem] border border-white/10 bg-[linear-gradient(160deg,rgba(122,30,78,.4),rgba(20,10,26,.7))] p-6">
        <div className="flex items-center gap-4">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#E39BCB,#7A1E4E_60%,#2A0B1D)] font-display text-2xl text-[#FFE2A8] shadow-[0_0_30px_rgba(196,80,150,.5)]">{name[0]}</span>
          <div className="min-w-0">
            <p className="font-display text-2xl leading-tight">{name}</p>
            <p className="text-xs text-[#EDE6DA]/60">{user ? profile?.email : t("guestLead")}</p>
          </div>
        </div>
        {chart && (
          <div className="mt-5 flex flex-wrap gap-2">
            {(["venus", "sun", "moon"] as const).map((k) => (
              <span key={k} className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 text-[10px] tracking-[0.16em] uppercase">
                <Icon name={ZODIAC_ICONS[chart[k].sign as Sign]} className="h-3.5 w-3.5 text-[#FFE2A8]" /> {t(`pos.${k}`)} · {ts(chart[k].sign)}
              </span>
            ))}
          </div>
        )}
        <div className="mt-5 flex flex-wrap gap-2">
          {user ? (
            <>
              <Link href="/account/profile" className="inline-flex h-10 items-center rounded-full border border-white/20 px-4 text-[10px] tracking-[0.2em] uppercase">{t("editProfile")}</Link>
              <button type="button" onClick={() => void signOut()} className="inline-flex h-10 items-center rounded-full border border-white/10 px-4 text-[10px] tracking-[0.2em] text-[#EDE6DA]/60 uppercase">{t("signOut")}</button>
            </>
          ) : (
            <>
              <Link href={`/register?next=${encodeURIComponent("/hovapp/me")}`} className="inline-flex h-10 items-center rounded-full bg-[#EDE6DA] px-5 text-[10px] tracking-[0.2em] text-[#0C0B0D] uppercase">{t("join")}</Link>
              <Link href={`/login?next=${encodeURIComponent("/hovapp/me")}`} className="inline-flex h-10 items-center rounded-full border border-white/20 px-5 text-[10px] tracking-[0.2em] uppercase">{t("signIn")}</Link>
            </>
          )}
        </div>
      </section>

      <AppWallet plans={plans} pay={pay} />

      {/* Readings */}
      <section id="readings" className="scroll-mt-24">
        <p className="text-[10px] tracking-[0.3em] text-[#C9A46A] uppercase">{t("readingsKicker")}</p>
        <h2 className="mt-2 font-display text-3xl">{t("readingsTitle")}</h2>
        <ul className="mt-4 space-y-2">
          {readings.map((r) => (
            <li key={r.kind}>
              <Link href={`/readings/${r.kind}`} className="flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4 transition-colors hover:border-[#C9A46A]/60">
                <span className="flex items-center gap-3"><Icon name="reading" className="h-5 w-5 text-[#FFE2A8]" /> <span className="font-display text-lg">{tr(`kinds.${r.kind}.title`)}</span></span>
                <span className="font-mono text-sm text-[#EDE6DA]/70">{r.price} →</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Language and the boutique */}
      <section className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-6">
        <div className="flex gap-2">
          {(["pl", "en", "it"] as const).map((l) => (
            <button key={l} type="button" onClick={() => router.replace(path, { locale: l })} className={cn("h-10 w-12 rounded-full border text-[11px] uppercase", l === locale ? "border-[#C9A46A] text-[#FFE2A8]" : "border-white/15 text-[#EDE6DA]/60")}>{l}</button>
          ))}
        </div>
        <Link href="/" className="inline-flex h-10 items-center gap-2 rounded-full border border-white/15 px-4 text-[10px] tracking-[0.2em] uppercase">{t("boutique")} ↗</Link>
      </section>
    </div>
  );
}
