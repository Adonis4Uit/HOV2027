"use client";
import type { Sign } from "@hov/astro/zodiac";
import { useTranslations } from "next-intl";
import { useAuth } from "@/components/auth/AuthProvider";
import { Icon } from "@/components/icons/Icon";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { Link } from "@/i18n/navigation";

const btn = "inline-flex h-12 items-center gap-3 px-8 text-[11px] tracking-[0.24em] uppercase transition-colors";

/** The personal block of the Astrology page: guests are invited in, members see their own sky. */
export function MyAstroCard() {
  const t = useTranslations("Astrology");
  const ts = useTranslations("Signs");
  const { user, profile, loading } = useAuth();
  if (loading) return <div className="mx-auto mt-10 h-12 w-64 animate-pulse bg-hairline" />;
  if (!user)
    return (
      <>
        <h2 className="mt-6 font-display text-[clamp(2.2rem,4.5vw,3.8rem)] leading-tight">{t("meTitle")}</h2>
        <p className="mx-auto mt-5 max-w-xl text-[15px] leading-relaxed text-muted">{t("meText")}</p>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <Link href="/register" className={`${btn} bg-ink text-bg hover:bg-plum`}>{t("guestCta")}</Link>
          <Link href="/login" className={`${btn} border border-ink hover:bg-ink hover:text-bg`}>{t("meLogin")}</Link>
        </div>
      </>
    );
  const name = (profile?.full_name ?? "").split(" ")[0];
  const venus = profile?.venus_sign as Sign | null | undefined;
  const sun = profile?.sun_sign as Sign | null | undefined;
  if (!venus)
    return (
      <>
        <h2 className="mt-6 font-display text-[clamp(2.2rem,4.5vw,3.8rem)] leading-tight">{t("meHello", { name: name || "✦" })}</h2>
        <p className="mx-auto mt-5 max-w-xl text-[15px] leading-relaxed text-muted">{t("meNoChart")}</p>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <Link href="/account/profile" className={`${btn} bg-ink text-bg hover:bg-plum`}><Icon name="star" className="h-4 w-4" /> {t("meAdd")}</Link>
          <Link href="/calculator" className={`${btn} border border-ink hover:bg-ink hover:text-bg`}>{t("meCalc")}</Link>
        </div>
      </>
    );
  return (
    <>
      <h2 className="mt-6 font-display text-[clamp(2.2rem,4.5vw,3.8rem)] leading-tight">{t("meHello", { name: name || "✦" })}</h2>
      <div className="mx-auto mt-10 grid max-w-2xl grid-cols-1 gap-3 sm:grid-cols-2">
        {[
          ["venus", venus],
          ["sun", sun],
        ].filter(([, s]) => s).map(([k, s]) => (
          <Link key={k} href={`/venus/${s}`} className="group flex items-center gap-5 border border-hairline p-5 text-left transition-colors hover:border-gold">
            <SignGlyph sign={s as Sign} variant="emblem" className="h-16 w-16 transition-transform duration-700 group-hover:rotate-12 group-hover:scale-110" />
            <span>
              <span className="block text-[10px] tracking-[0.24em] text-muted uppercase">{t(`bodies.${k === "venus" ? "Venus" : "Sun"}`)}</span>
              <span className="block font-display text-3xl leading-tight">{ts(s as Sign)}</span>
            </span>
          </Link>
        ))}
      </div>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/account/profile" className={`${btn} bg-ink text-bg hover:bg-plum`}>{t("meCta")}</Link>
        <Link href="/calculator#dossier" className={`${btn} border border-ink hover:bg-ink hover:text-bg`}>{t("meDossier")}</Link>
      </div>
    </>
  );
}
