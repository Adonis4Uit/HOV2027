import { pageMeta } from "@/lib/page-meta";
import { PageTitle } from "@/components/ui/InnerHead";
import { NextPages } from "@/components/ui/NextPages";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { eclipticLongitude, toZodiac } from "@hov/astro";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { HoroThree } from "@/components/cycles/HoroThree";
import { Say, VoiceSwitch } from "@/components/mine/Voice";
import { PiecesRail } from "@/components/guide/PiecesRail";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { available } from "@/lib/catalog";
import { brightDays, houseOf, monthKey, monthSky, parseMonth, shiftMonth } from "@/lib/horoscope";
import { priceFormatter, productCardLabels, signNames } from "@/lib/i18n-helpers";
import { getSettings } from "@/lib/settings";
import { getSiteImages } from "@/lib/site-media";
import { COLOURS, PALETTES } from "@/lib/style";

const isSign = (s: string): s is Sign => (SIGNS as readonly string[]).includes(s);

export async function generateMetadata({ params }: { params: Promise<{ locale: string; sign: string }> }): Promise<Metadata> {
  const { locale, sign } = await params;
  if (!isSign(sign)) return {};
  const [t, s] = await Promise.all([getTranslations({ locale, namespace: "Horoscope" }), getTranslations({ locale, namespace: "Signs" })]);
  return pageMeta(`${t("forSign", { sign: s(sign) })} · House of Venus`, t("lead"), locale, { own: true });
}

type Ev = { at: string; key: string; icon: "moon" | "star" | "sun" | "planet"; title: string; text: string; /** The same sentence in the voice she chose (namespace Voice). */ say: string; sign: Sign };

/** The horoscope of one sign for one month: moons, planets changing sign, retrogrades, eclipses, style and bright days. */
export default async function HoroscopeSign({ params, searchParams }: { params: Promise<{ locale: string; sign: string }>; searchParams: Promise<{ m?: string }> }) {
  const { locale, sign } = await params;
  setRequestLocale(locale);
  if (!isSign(sign)) notFound();
  const settings = await getSettings();
  if (!settings.lab.horoscope) notFound();
  const { m } = await searchParams;
  const { year, month } = parseMonth(m);
  const sky = monthSky(year, month);
  const [t, ta, tst, { signs, signsIn }, { emblems }, fmt, products, labels] = await Promise.all([
    getTranslations("Horoscope"),
    getTranslations("Astrology"),
    getTranslations("Style"),
    signNames(),
    getSiteImages(),
    getFormatter(),
    settings.shopEnabled ? available(locale) : Promise.resolve([]),
    productCardLabels(),
  ]);
  const day = (iso: string) => fmt.dateTime(new Date(iso), { day: "numeric", month: "long" });
  const planet = (b: string) => ta(`bodies.${b}` as "bodies.Sun");
  const theme = (s: Sign) => t(`houses.${houseOf(sign, s)}` as "houses.1");
  const houseChip = (s: Sign) => t("house", { n: houseOf(sign, s), theme: theme(s) });

  const events: Ev[] = [
    ...sky.lunations.map((l) => ({ at: l.date, key: `${l.kind}${l.date}`, icon: "moon" as const, title: t(l.kind === "new" ? "newT" : "fullT", { sign: signsIn[l.sign] }), text: t(l.kind === "new" ? "newTxt" : "fullTxt"), say: `horo.${l.kind === "new" ? "newTxt" : "fullTxt"}`, sign: l.sign })),
    ...sky.eclipses.map((e) => ({ at: e.at, key: `ecl${e.at}`, icon: "sun" as const, title: t(e.solar ? "eclS" : "eclL", { sign: signsIn[e.sign] }), text: t(e.solar ? "eclSTxt" : "eclLTxt"), say: `horo.${e.solar ? "eclSTxt" : "eclLTxt"}`, sign: e.sign })),
    ...sky.ingresses.map((i) => ({ at: i.date, key: `${i.body}${i.date}`, icon: (i.body === "Sun" ? "sun" : "planet") as Ev["icon"], title: t(i.back ? "backT" : "ingT", { planet: planet(i.body), sign: signsIn[i.sign] }), text: i.back ? t("backTxt") : t(`gift.${i.body}` as "gift.Sun"), say: i.back ? "horo.backTxt" : `horo.gift.${i.body}`, sign: i.sign })),
  ].sort((a, b) => a.at.localeCompare(b.at));

  const sunSign = toZodiac(eclipticLongitude("Sun", new Date(Date.UTC(year, month, 15)))).sign;
  const bright = brightDays(sky, sign);
  const em = emblems[sign];
  const prev = shiftMonth(year, month, -1);
  const next = shiftMonth(year, month, 1);
  const now = new Date();
  const isNow = year === now.getUTCFullYear() && month === now.getUTCMonth();
  const monthName = fmt.dateTime(new Date(Date.UTC(year, month, 15)), { month: "long", year: "numeric" });

  const price = priceFormatter(locale);
  const pieces = products.filter((p) => p.venus.includes(sign) || p.venus.includes(sky.venus)).slice(0, 10);
  const prices = Object.fromEntries(pieces.map((p) => [p.slug, price.format(p.price)]));
  const was = Object.fromEntries(pieces.filter((p) => p.onSale && p.was).map((p) => [p.slug, price.format(p.was!)]));
  const pill = "inline-flex min-h-10 items-center justify-center gap-2 rounded-full border px-4 text-[11px] tracking-[0.16em] uppercase transition-colors";

  return (
    <div>
      <section className="relative overflow-hidden bg-[#0F0C16] text-[#F3ECE0]">
        <div aria-hidden className="absolute inset-0 opacity-60" style={{ background: `radial-gradient(60% 80% at 85% 20%, ${PALETTES[sign][1]}, transparent 65%)` }} />
        <div className="relative mx-auto grid max-w-[1440px] items-center gap-8 hov-x pt-6 pb-12 md:grid-cols-[1fr_auto] md:pt-8 md:pb-16">
          <div className="min-w-0">
            <PageTitle
              tone="dark"
              up={["horoscope"]}
              kicker={<>{t("kicker")} · {monthName}</>}
              title={<span className="inline-flex items-center gap-3"><Icon name={ZODIAC_ICONS[sign]} className="h-[0.7em] w-[0.7em] shrink-0 text-[#C6A15B]" /> <span className="min-w-0 break-words">{signs[sign]}</span></span>}
              lead={t("focus", { n: houseOf(sign, sunSign), theme: theme(sunSign) })}
            />
            <nav className="mt-7 flex flex-wrap gap-2" aria-label={monthName}>
              <Link href={`/horoscope/${sign}?m=${monthKey(prev.year, prev.month)}`} className={`${pill} border-white/25 hover:border-[#C6A15B] hover:text-[#C6A15B]`}>← {t("prev")}</Link>
              {!isNow && <Link href={`/horoscope/${sign}`} className={`${pill} border-white/25 hover:border-[#C6A15B] hover:text-[#C6A15B]`}>{t("now")}</Link>}
              <Link href={`/horoscope/${sign}?m=${monthKey(next.year, next.month)}`} className={`${pill} border-white/25 hover:border-[#C6A15B] hover:text-[#C6A15B]`}>{t("next")} →</Link>
            </nav>
          </div>
          {em && (
            <span className="relative mx-auto block h-44 w-44 shrink-0 overflow-hidden rounded-full border border-[#C6A15B]/50 md:h-64 md:w-64">
              <Image src={em} alt="" fill sizes="256px" className="object-cover" priority />
            </span>
          )}
        </div>
      </section>

      <div className="mx-auto max-w-[1440px] space-y-16 hov-x pt-14 md:pt-20">
        <HoroThree signs={signs} here={sign} />
        <section>
          <h2 className="font-display text-[clamp(1.8rem,4vw,2.8rem)] leading-none">{t("secMonth")}</h2>
          <VoiceSwitch className="mt-6" />
          <ul className="mt-6 grid gap-3 md:grid-cols-3">
            {([["Sun", sunSign, t("gift.Sun"), "horo.gift.Sun"], ["Venus", sky.venus, t("gift.Venus"), "horo.gift.Venus"], ["Mars", sky.mars, t("marsTxt"), "horo.marsTxt"]] as const).map(([b, s, txt, say]) => (
              <li key={b} className="rounded-2xl border border-hairline p-5">
                <p className="text-[11px] tracking-[0.21em] text-gold uppercase">{planet(b)} · {signs[s]}</p>
                <p className="mt-2 font-display text-xl leading-tight">{houseChip(s)}</p>
                <p className="mt-2 text-sm leading-relaxed text-muted"><Say k={say}>{txt}</Say></p>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="font-display text-[clamp(1.8rem,4vw,2.8rem)] leading-none">{t("secPlanets")}</h2>
          {events.length === 0 ? (
            <p className="mt-5 text-sm text-muted"><Say k="horo.noIngress">{t("noIngress")}</Say></p>
          ) : (
            <ol className="mt-6 space-y-3 border-l border-hairline pl-5">
              {events.map((e) => (
                <li key={e.key} className="relative rounded-2xl border border-hairline p-4 sm:p-5">
                  <span aria-hidden className="absolute top-6 -left-[27px] h-3 w-3 rounded-full border-2 border-bg bg-gold" />
                  <p className="font-mono text-[11px] tracking-[0.13em] text-muted uppercase">{day(e.at)}</p>
                  <p className="mt-1 flex items-start gap-2 font-display text-[1.35rem] leading-tight"><Icon name={e.icon === "planet" ? "star" : e.icon} className="mt-1 h-4 w-4 shrink-0 text-gold" /> <span className="min-w-0">{e.title}</span></p>
                  <p className="mt-2 inline-flex max-w-full rounded-full bg-gold/10 px-3 py-1 text-[11px] leading-snug text-[#6E5420] dark:text-[#E3C98F]">{houseChip(e.sign)}</p>
                  <p className="mt-2 text-sm leading-relaxed text-muted"><Say k={e.say}>{e.text}</Say></p>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section>
          <h2 className="font-display text-[clamp(1.8rem,4vw,2.8rem)] leading-none">{t("secRetro")}</h2>
          {sky.retro.length === 0 ? (
            <p className="mt-5 text-sm text-muted"><Say k="horo.noRetro">{t("noRetro")}</Say></p>
          ) : (
            <ul className="mt-6 grid gap-3 md:grid-cols-2">
              {sky.retro.map((r) => (
                <li key={r.body + r.start} className="rounded-2xl border border-hairline p-5">
                  <p className="font-mono text-[11px] tracking-[0.13em] text-muted uppercase">{day(r.start)} – {day(r.end)}</p>
                  <p className="mt-1 font-display text-[1.35rem] leading-tight">{t("retroT", { planet: planet(r.body), sign: signsIn[r.sign] })}</p>
                  <p className="mt-2 inline-flex max-w-full rounded-full bg-gold/10 px-3 py-1 text-[11px] leading-snug text-[#6E5420] dark:text-[#E3C98F]">{houseChip(r.sign)}</p>
                  <p className="mt-2 text-sm leading-relaxed text-muted"><Say k="horo.retroTxt">{t("retroTxt")}</Say></p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-[28px] bg-[#0F0C16] p-6 text-[#F3ECE0] md:p-10">
            <p className="text-[11px] tracking-[0.24em] text-[#C6A15B] uppercase">{t("secStyle")}</p>
            <h2 className="mt-3 font-display text-[clamp(1.8rem,4vw,2.6rem)] leading-tight">{t("venus", { sign: signsIn[sky.venus] })}</h2>
            <p className="mt-4 text-[15px] leading-relaxed text-white/80">{tst(`${sky.venus}.essence` as "aries.essence")}</p>
            <p className="mt-4 font-display text-xl leading-tight text-[#C6A15B]">{tst(`${sky.venus}.signature` as "aries.signature")}</p>
            <p className="mt-6 text-[11px] tracking-[0.18em] text-white/50 uppercase">{t("palette")}</p>
            <div className="mt-2 flex gap-2">{COLOURS[sky.venus].map((c) => <span key={c} className="h-9 w-9 rounded-full ring-1 ring-white/15" style={{ background: c }} />)}</div>
          </div>
          <div className="rounded-[28px] border border-hairline p-6 md:p-10">
            <p className="text-[11px] tracking-[0.24em] text-gold uppercase">{t("secDays")}</p>
            <p className="mt-3 text-sm leading-relaxed text-muted"><Say k="horo.daysLead">{t("daysLead")}</Say></p>
            <ul className="mt-5 flex flex-wrap gap-2">
              {bright.map((b) => (
                <li key={b.day} className={`flex min-w-16 flex-col items-center rounded-2xl border px-3 py-2 ${b.own ? "border-gold bg-gold/10" : "border-hairline"}`}>
                  <span className="font-display text-2xl leading-none">{b.day}</span>
                  <span className="mt-1 text-[11px] tracking-[0.08em] text-muted uppercase">{signs[sky.moonDays[b.day - 1]!]}</span>
                </li>
              ))}
            </ul>
            {bright.some((b) => b.own) && <p className="mt-3 flex items-center gap-2 text-[11px] text-muted"><span className="h-3 w-3 rounded-full border border-gold bg-gold/20" /> {t("own")}</p>}
          </div>
        </section>

        {pieces.length > 0 && (
          <section>
            <h2 className="mb-8 font-display text-[clamp(1.8rem,4vw,2.8rem)] leading-none">{t("secPieces")}</h2>
            <PiecesRail pieces={pieces} prices={prices} was={was} signsIn={signsIn} labels={labels} extras={[]} hint={t("railHint")} forYou={t("forYou")} />
          </section>
        )}

        <section className="flex flex-col items-start gap-4 rounded-[28px] border border-hairline p-6 md:flex-row md:items-center md:justify-between md:p-10">
          <p className="max-w-xl font-display text-2xl leading-tight">{t("cta")}</p>
          <Link href="/reports" className="inline-flex min-h-12 shrink-0 items-center gap-2 bg-ink px-6 text-[11px] tracking-[0.22em] text-bg uppercase transition-colors hover:bg-plum">{t("ctaBtn")} →</Link>
        </section>
        <p className="max-w-2xl text-xs leading-relaxed text-muted">{t("note")}</p>
      </div>
      <NextPages page="horoscope" />
    </div>
  );
}
