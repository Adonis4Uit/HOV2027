import { NextPages } from "@/components/ui/NextPages";
import { DeckFace, DeckText } from "@/components/matrix/DeckBits";
import type { Metadata } from "next";
import Image from "next/image";
import { TiltCard } from "@/components/ui/TiltCard";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CopyCode } from "@/components/extras/CopyCode";
import { ExtrasHead } from "@/components/extras/ExtrasHead";
import { GiftBox } from "@/components/extras/GiftBox";
import { BirthdayStars } from "@/components/extras/BirthdayStars";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { personalCycles, yearArcanum } from "@/lib/numerology";
import { getSettings } from "@/lib/settings";
import { solarReturn } from "@/lib/sky";
import { eclipticLongitude } from "@hov/astro";
import { toZodiac, type Sign } from "@hov/astro/zodiac";
import { listProducts } from "@/lib/catalog";
import { FlowerLink } from "@/components/cycles/BirthFlower";
import { signNames } from "@/lib/i18n-helpers";
import { productImage } from "@/lib/media";
import { COLOURS } from "@/lib/style";
import { getSession } from "@/lib/supabase/server";
import { arcanum, pickLang } from "@/lib/tarot";

export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale, namespace: "Extras.birthday" });
  return { title: `${t("title")} · House of Venus`, robots: { index: false, follow: false } };
}

/** Your birthday at the house: the exact solar return, the card of your new year and the gift code. */
export default async function BirthdayPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ stars?: string }> }) {
  const [{ locale }, { stars }] = await Promise.all([params, searchParams]);
  setRequestLocale(locale);
  const settings = await getSettings("birthday");
  if (!settings.features.birthdaySurprise) notFound();
  const t = await getTranslations("Extras.birthday");
  const { supabase, user, profile } = await getSession();
  const head = <ExtrasHead icon="gift" kicker={t("kicker")} title={t("title")} lead={t("lead")} />;
  if (!user)
    return (
      <div className="pb-24">
        {head}
        <p className="mx-auto max-w-[1200px] hov-x"><Link href="/login?next=/birthday" className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-6 text-[11px] tracking-[0.16em] text-bg uppercase"><Icon name="lock" className="h-4 w-4" /> {t("signIn")}</Link></p>
      </div>
    );
  const birth = (profile?.birth_date as string | null) ?? null;
  if (!birth)
    return (
      <div className="pb-24">
        {head}
        <p className="mx-auto max-w-xl hov-x text-center text-muted">{t("noBirth")} <Link href="/account/settings" className="underline decoration-gold underline-offset-4">{t("addBirth")}</Link></p>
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
  const ts2 = await getTranslations("Scenes2");
  // The day itself, in Warsaw time.
  const isToday = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Warsaw" }).format(now).slice(5) === birth.slice(5);
  const inMonth = now.getMonth() + 1 === bm;
  const gift = inMonth ? ((await supabase.rpc("birthday_code")).data as { code: string; percent: number; ends_at: string } | null) : null;
  const name = String(profile?.full_name ?? "").split(" ")[0];
  // Idea 23 — birthday capsule (Admin › Venus Lab › «Birthday capsule»): the sky at the solar return (Venus and Moon),
  // the palette of the year from that Venus, and the pieces of the shop chosen for both Venuses.
  const cap = settings.lab.birthdayCapsule !== false && ret ? await (async () => {
    const vr = toZodiac(eclipticLongitude("Venus", ret)).sign as Sign;
    const mr = toZodiac(eclipticLongitude("Moon", ret)).sign as Sign;
    const natal = (profile?.venus_sign as Sign | null) ?? null;
    const all = (await listProducts(locale)).filter((p) => !p.sold && !p.reserved);
    const score = (p: { venus: Sign[] }) => (p.venus.includes(vr) ? 2 : 0) + (natal && p.venus.includes(natal) ? 1 : 0);
    const pieces = all.filter((p) => score(p) > 0).sort((a, b) => score(b) - score(a) || a.venus.indexOf(vr) - b.venus.indexOf(vr)).slice(0, 6);
    return { vr, mr, natal, pieces, score, names: (await signNames()).signs };
  })() : null;
  const fmt = (d: Date, time = false) => d.toLocaleString(locale, { day: "numeric", month: "long", year: "numeric", ...(time ? { hour: "2-digit", minute: "2-digit", timeZone: (profile?.birth_tz as string) || "Europe/Warsaw" } : {}) });
  return (
    <>
    <div>
      <ExtrasHead icon="gift" kicker={t("kicker")} title={name ? t("titleName", { name }) : t("title")} lead={days > 0 ? t("countdown", { days }) : days > -20 ? t("happy") : t("lead")} />
      {settings.features.birthdayStars !== false && name && (isToday || stars === "1") && <div className="hov-x"><BirthdayStars name={name} wish={ts2("stars.wish")} again={ts2("stars.again")} /></div>}
      <section className="mx-auto grid max-w-[1200px] gap-6 hov-x md:grid-cols-[1fr_1.2fr]">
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
            <div className="rounded-2xl border border-white/10 p-4"><p className="font-display text-4xl text-[#C9A46A]">{pYear}</p><p className="mt-1 text-[11px] tracking-[0.16em] uppercase">{t("personalYear")}</p></div>
            <div className="rounded-2xl border border-white/10 p-4"><p className="font-display text-4xl text-[#C9A46A]">{card.numeral}</p><p className="mt-1 text-[11px] tracking-[0.16em] uppercase">{t("cardYear")}</p></div>
          </div>
        </div>
        <div className="grid grid-cols-[110px_1fr] gap-5 rounded-3xl border border-hairline p-6 md:grid-cols-[150px_1fr] md:p-8">
          <TiltCard className="aspect-[2/3]"><div className="relative h-full overflow-hidden rounded-xl bg-ink/5">
            <DeckFace n={card.n} sizes="150px" />
          </div></TiltCard>
          <div className="min-w-0">
            <p className="text-[11px] tracking-[0.24em] text-gold uppercase">{t("cardOf", { year: yearOf })}</p>
            <h2 className="mt-2 font-display text-3xl leading-tight">{card.name[L]}</h2>
            <p className="mt-1 text-sm text-muted"><DeckText n={card.n} field="title" hideSame /></p>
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
              <Link href="/shop" className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-6 text-[11px] tracking-[0.16em] text-bg uppercase">{t("shop")} <Icon name="arrow" className="h-4 w-4" /></Link>
            </div>
          ) : (
            <p className="mt-3 text-sm leading-relaxed text-muted">{inMonth ? t("giftOff") : t("giftLater", { date: fmt(nextBirthday) })}</p>
          )}
        </div>
        <div className="flex flex-wrap gap-3 md:col-span-2">
          <Link href="/readings#order" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-hairline px-5 py-2 text-center text-[11px] leading-snug tracking-[0.16em] uppercase hover:border-ink"><Icon name="reading" className="h-4 w-4 shrink-0" /> {t("reading")}</Link>
          <Link href={`/matrix?d=${birth}&me=1`} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-hairline px-5 py-2 text-center text-[11px] leading-snug tracking-[0.16em] uppercase hover:border-ink"><Icon name="matrix" className="h-4 w-4 shrink-0" /> {t("matrix")}</Link>
        </div>
      </section>
      {cap && (
        <section id="capsule" className="mx-auto mt-10 max-w-[1200px] scroll-mt-24 hov-x">
          <div className="rounded-3xl border border-hairline p-6 md:p-10">
            <p className="flex items-center gap-2 text-[11px] tracking-[0.28em] text-gold uppercase"><Icon name="gift" className="h-4 w-4" /> {t("capTitle")}</p>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">{t("capLead", { venus: cap.names[cap.vr] ?? cap.vr, moon: cap.names[cap.mr] ?? cap.mr })}</p>
            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-hairline p-4">
                <p className="text-[11px] tracking-[0.16em] text-muted uppercase">{t("capVenus")}</p>
                <p className="mt-1 font-display text-2xl">{cap.names[cap.vr] ?? cap.vr}</p>
                <p className="mt-1 text-xs text-muted">{t("capVenusH")}</p>
              </div>
              <div className="rounded-2xl border border-hairline p-4">
                <p className="text-[11px] tracking-[0.16em] text-muted uppercase">{t("capMoon")}</p>
                <p className="mt-1 font-display text-2xl">{cap.names[cap.mr] ?? cap.mr}</p>
                <p className="mt-1 text-xs text-muted">{t("capMoonH")}</p>
              </div>
              <div className="rounded-2xl border border-hairline p-4">
                <p className="text-[11px] tracking-[0.16em] text-muted uppercase">{t("capPalette")}</p>
                <div className="mt-2 flex gap-2">
                  {COLOURS[cap.vr].map((c) => <span key={c} className="h-9 flex-1 rounded-lg border border-black/10" style={{ background: c }} title={c} />)}
                </div>
              </div>
            </div>
            <h3 className="mt-8 font-display text-2xl">{t("capPieces")}</h3>
            <p className="mt-1 text-xs text-muted">{t("capPiecesH")}</p>
            {settings.features.giftBox !== false && cap.pieces.length > 0 && <GiftBox pieces={cap.pieces.map((p) => ({ slug: p.slug, title: p.title, img: productImage(p) ?? undefined }))} colours={[...COLOURS[cap.vr]]} labels={{ open: ts2("gift.open"), close: ts2("gift.close"), hint: ts2("gift.hint") }} />}
            {cap.pieces.length ? (
              <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-3">
                {cap.pieces.map((p) => {
                  const img = productImage(p);
                  const sc = cap.score(p);
                  return (
                    <Link key={p.slug} href={`/shop/${p.slug}`} className="group block min-w-0">
                      <span className="relative block aspect-[3/4] overflow-hidden rounded-2xl bg-ink/5">
                        {img && <Image src={img} alt={p.title} fill sizes="(min-width: 768px) 30vw, 45vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />}
                        <span className="absolute top-2 left-2 rounded-full bg-black/55 px-2 py-0.5 text-[11px] tracking-[0.08em] text-white uppercase backdrop-blur-sm">{sc >= 3 ? t("capBoth") : sc === 2 ? t("capReturn") : t("capNatal")}</span>
                      </span>
                      <span className="mt-2 block truncate text-sm">{p.title}</span>
                      <span className="block truncate text-xs text-muted">{p.maker} · {p.era}</span>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <p className="mt-4 text-sm text-muted">{t("capEmpty")}</p>
            )}
            <Link href={`/shop?venus=${cap.vr}`} className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-full border border-hairline px-5 text-[11px] tracking-[0.16em] uppercase">{t("capShop", { sign: cap.names[cap.vr] ?? cap.vr })} <Icon name="arrow" className="h-4 w-4" /></Link>
          </div>
        </section>
      )}
    </div>
      {settings.features.birthFlower !== false && settings.sections.astrology && <div className="mx-auto max-w-[1200px] hov-x pt-16"><FlowerLink /></div>}
      <NextPages page="birthday" here="/birthday" />
    </>
  );
}
