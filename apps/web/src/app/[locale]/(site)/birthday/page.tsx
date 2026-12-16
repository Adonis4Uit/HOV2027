import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CopyCode } from "@/components/extras/CopyCode";
import { ExtrasHead } from "@/components/extras/ExtrasHead";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { personalCycles, yearArcanum } from "@/lib/numerology";
import { getSettings } from "@/lib/settings";
import { solarReturn } from "@/lib/sky";
import { getSession } from "@/lib/supabase/server";
import { arcanum, pickLang } from "@/lib/tarot";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

/** Your birthday at the house: the exact solar return, the card of your new year and the gift code. */
export default async function BirthdayPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const settings = await getSettings();
  if (!settings.features.birthdaySurprise) notFound();
  const t = await getTranslations("Extras.birthday");
  const { supabase, user, profile } = await getSession();
  const head = <ExtrasHead icon="gift" kicker={t("kicker")} title={t("title")} lead={t("lead")} />;
  if (!user)
    return (
      <div className="pb-24">
        {head}
        <p className="mx-auto max-w-xl px-6 text-center"><Link href="/login?next=/birthday" className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-6 text-[10px] tracking-[0.2em] text-bg uppercase"><Icon name="lock" className="h-4 w-4" /> {t("signIn")}</Link></p>
      </div>
    );
  const birth = (profile?.birth_date as string | null) ?? null;
  if (!birth)
    return (
      <div className="pb-24">
        {head}
        <p className="mx-auto max-w-xl px-6 text-center text-muted">{t("noBirth")} <Link href="/account/settings" className="underline decoration-gold underline-offset-4">{t("addBirth")}</Link></p>
      </div>
    );
  const now = new Date();
  const lon = Number((profile?.chart as { sun?: { longitude?: number } } | null)?.sun?.longitude);
  const [, bm, bd] = birth.split("-").map(Number) as [number, number, number];
  const nextBirthday = new Date(now.getFullYear(), bm - 1, bd);
  if (nextBirthday.getTime() < now.getTime() - 86_400_000 * 20) nextBirthday.setFullYear(now.getFullYear() + 1);
  const ret = Number.isFinite(lon) ? solarReturn(lon, new Date(nextBirthday.getTime() - 86_400_000 * 3)) : null;
  const yearOf = nextBirthday.getFullYear();
  const card = arcanum(yearArcanum(birth, yearOf));
  const L = pickLang(locale);
  const pYear = personalCycles(birth, nextBirthday).year;
  const days = Math.ceil((nextBirthday.getTime() - now.getTime()) / 86_400_000);
  const inMonth = now.getMonth() + 1 === bm;
  const gift = inMonth ? ((await supabase.rpc("birthday_code")).data as { code: string; percent: number; ends_at: string } | null) : null;
  const name = String(profile?.full_name ?? "").split(" ")[0];
  const fmt = (d: Date, time = false) => d.toLocaleString(locale, { day: "numeric", month: "long", year: "numeric", ...(time ? { hour: "2-digit", minute: "2-digit", timeZone: (profile?.birth_tz as string) || "Europe/Warsaw" } : {}) });
  return (
    <div className="pb-24">
      <ExtrasHead icon="gift" kicker={t("kicker")} title={name ? t("titleName", { name }) : t("title")} lead={days > 0 ? t("countdown", { days }) : days > -20 ? t("happy") : t("lead")} />
      <section className="mx-auto grid max-w-[1100px] gap-6 px-6 md:grid-cols-[1fr_1.2fr]">
        <div className="rounded-3xl bg-[#0C0B0D] p-6 text-[#EDE6DA] md:p-8">
          <p className="text-[11px] tracking-[0.28em] text-[#C9A46A] uppercase">{t("returnTitle")}</p>
          {ret ? (
            <>
              <p className="mt-3 font-display text-3xl leading-tight md:text-4xl">{fmt(ret, true)}</p>
              <p className="mt-3 text-sm leading-relaxed text-[#EDE6DA]/70">{t("returnText")}</p>
            </>
          ) : (
            <p className="mt-3 text-sm text-[#EDE6DA]/70">{t("returnMissing")}</p>
          )}
          <div className="mt-6 grid grid-cols-2 gap-3 text-center">
            <div className="rounded-2xl border border-white/10 p-4"><p className="font-display text-4xl text-[#C9A46A]">{pYear}</p><p className="mt-1 text-[10px] tracking-[0.2em] uppercase">{t("personalYear")}</p></div>
            <div className="rounded-2xl border border-white/10 p-4"><p className="font-display text-4xl text-[#C9A46A]">{card.numeral}</p><p className="mt-1 text-[10px] tracking-[0.2em] uppercase">{t("cardYear")}</p></div>
          </div>
        </div>
        <div className="grid grid-cols-[110px_1fr] gap-5 rounded-3xl border border-hairline p-6 md:grid-cols-[150px_1fr] md:p-8">
          <div className="relative aspect-[2/3] overflow-hidden rounded-xl bg-ink/5">
            <Image src={card.image} alt={card.name[L]} fill sizes="150px" className="object-cover" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] tracking-[0.24em] text-gold uppercase">{t("cardOf", { year: yearOf })}</p>
            <h2 className="mt-2 font-display text-3xl leading-tight">{card.name[L]}</h2>
            <p className="mt-1 text-sm text-muted">{card.title[L]}</p>
            <p className="mt-4 text-sm leading-relaxed">{card.style[L]}</p>
            <p className="mt-3 text-xs leading-relaxed text-muted"><b className="font-medium text-ink">{t("shadow")}</b> {card.shadow[L]}</p>
          </div>
        </div>
        <div className="rounded-3xl border border-gold/40 bg-gold/[0.06] p-6 md:col-span-2 md:p-8">
          <p className="flex items-center gap-2 text-[11px] tracking-[0.28em] text-gold uppercase"><Icon name="gift" className="h-4 w-4" /> {t("giftTitle")}</p>
          {gift ? (
            <div className="mt-4 flex flex-wrap items-center gap-4">
              <CopyCode code={gift.code} />
              <p className="text-sm leading-relaxed">{t("giftText", { percent: gift.percent, date: fmt(new Date(gift.ends_at)) })}</p>
              <Link href="/shop" className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-6 text-[10px] tracking-[0.2em] text-bg uppercase">{t("shop")} <Icon name="arrow" className="h-4 w-4" /></Link>
            </div>
          ) : (
            <p className="mt-3 text-sm leading-relaxed text-muted">{inMonth ? t("giftOff") : t("giftLater", { date: fmt(nextBirthday) })}</p>
          )}
        </div>
        <div className="flex flex-wrap gap-3 md:col-span-2">
          <Link href="/readings#order" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-hairline px-5 py-2 text-center text-[10px] leading-snug tracking-[0.2em] uppercase hover:border-ink"><Icon name="reading" className="h-4 w-4 shrink-0" /> {t("reading")}</Link>
          <Link href={`/matrix?d=${birth}&me=1`} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-hairline px-5 py-2 text-center text-[10px] leading-snug tracking-[0.2em] uppercase hover:border-ink"><Icon name="matrix" className="h-4 w-4 shrink-0" /> {t("matrix")}</Link>
        </div>
      </section>
    </div>
  );
}
