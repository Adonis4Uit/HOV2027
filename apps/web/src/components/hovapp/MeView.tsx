"use client";
import { useLocale, useTranslations } from "next-intl";
import { useAuth } from "@/components/auth/AuthProvider";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import type { Sign } from "@hov/astro/zodiac";
import { useMyChart } from "./useMyChart";

type Plans = { monthly: string; yearly: string; packs: { credits: number; price: string }[]; payments: boolean };
type Reading = { kind: string; price: string };

/** HOV app › Me: your profile and sky, Premium, credit packs, the paid readings, language and the boutique. */
export function MeView({ plans, readings }: { plans: Plans; readings: Reading[] }) {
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

      {/* Premium */}
      <section id="premium" className="scroll-mt-24">
        <p className="text-[10px] tracking-[0.3em] text-[#C9A46A] uppercase">{t("premiumKicker")}</p>
        <h2 className="mt-2 font-display text-3xl">{t("premiumTitle")}</h2>
        <ul className="mt-4 space-y-2 text-sm text-[#EDE6DA]/80">
          {(t.raw("premiumPerks") as string[]).map((p) => <li key={p} className="flex gap-3"><span className="text-[#FFE2A8]">✦</span>{p}</li>)}
        </ul>
        <div className="mt-5 grid grid-cols-2 gap-3">
          {([["monthly", plans.monthly], ["yearly", plans.yearly]] as const).map(([k, price], i) => (
            <div key={k} className={cn("relative rounded-3xl border p-5", i ? "border-[#C9A46A] bg-[#C9A46A]/10" : "border-white/15 bg-white/[0.03]")}>
              {i === 1 && <span className="absolute -top-2.5 right-4 rounded-full bg-[#C9A46A] px-2.5 py-0.5 text-[9px] tracking-[0.16em] text-[#1A0410] uppercase">{t("best")}</span>}
              <p className="text-[10px] tracking-[0.2em] text-[#EDE6DA]/60 uppercase">{t(`plan.${k}`)}</p>
              <p className="mt-2 font-display text-3xl">{price}</p>
              <button type="button" disabled={!plans.payments} className="mt-4 h-11 w-full rounded-xl bg-[linear-gradient(135deg,#E3C27E,#B98A3E)] text-[10px] font-medium tracking-[0.2em] text-[#1A0410] uppercase disabled:opacity-40">{t("choose")}</button>
            </div>
          ))}
        </div>
        {!plans.payments && <p className="mt-3 text-xs text-[#EDE6DA]/50">{t("paymentsSoon")}</p>}
      </section>

      {/* Credits */}
      <section>
        <p className="text-[10px] tracking-[0.3em] text-[#C9A46A] uppercase">{t("creditsKicker")}</p>
        <h2 className="mt-2 font-display text-3xl">{t("creditsTitle")}</h2>
        <p className="mt-2 text-sm text-[#EDE6DA]/65">{t("creditsLead")}</p>
        <div className="mt-4 grid grid-cols-3 gap-2">
          {plans.packs.map((p) => (
            <div key={p.credits} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-center">
              <p className="font-display text-3xl text-[#FFE2A8]">{p.credits}</p>
              <p className="text-[9px] tracking-[0.2em] text-[#EDE6DA]/50 uppercase">{t("credits")}</p>
              <p className="mt-2 text-sm">{p.price}</p>
            </div>
          ))}
        </div>
      </section>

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
