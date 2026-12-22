import { PassportBook } from "@/components/account/PassportBook";
import type { Sign } from "@hov/astro/zodiac";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SavedCharts, type SavedChart } from "@/components/account/SavedCharts";
import { Icon } from "@/components/icons/Icon";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { Link } from "@/i18n/navigation";
import { cityById } from "@/lib/cities";
import { signNames } from "@/lib/i18n-helpers";
import { getSiteImages } from "@/lib/site-media";
import { getSession } from "@/lib/supabase/server";
import { PassportTools } from "@/components/account/PassportTools";
import { OpenPassport, PrintPassport } from "@/components/account/PassportExtras";
import { skyNow } from "@/lib/sky";
import { passportQs } from "@/lib/passports";
import { computeChart, eclipticLongitude, toZodiac } from "@hov/astro";
import type { FullPassport } from "@/components/account/PassportExtras";
import { formatDegree } from "@/lib/style";

export const dynamic = "force-dynamic";

type Card = { id: string; name: string; relation: string; date: string; time: string | null; cityId: number | null; venus: string | null; sun: string | null; moon: string | null; asc: string | null; me?: boolean };

/** Mercury and Mars of a birth date (at the hour if known, else noon UTC): they move slowly, the sign is right almost always. */
function inner(date: string, time: string | null): { mercury: string; mars: string } | null {
  const d = new Date(`${date}T${time && /^\d{2}:\d{2}/.test(time) ? time.slice(0, 5) : "12:00"}:00Z`);
  if (Number.isNaN(d.getTime())) return null;
  return { mercury: toZodiac(eclipticLongitude("Mercury", d)).sign, mars: toZodiac(eclipticLongitude("Mars", d)).sign };
}

const qs = (c: Card) => passportQs(c);

/** Every Venus Passport of the account: yours first, then the people you keep. Open, edit, add. */
export default async function PassportsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { supabase, user, profile } = await getSession();
  const t = await getTranslations("Passports");
  const ts = await getTranslations("Account.saved");
  const tst = await getTranslations("Style");
  const { signs, signsIn } = await signNames();
  const { emblems } = await getSiteImages();
  const { data } = user
    ? await supabase.from("saved_charts").select("id, label, relation, birth_date, birth_time, birth_city_id, birth_city_name, sun_sign, moon_sign, venus_sign, ascendant_sign").order("created_at", { ascending: false })
    : { data: [] };
  const charts = (data ?? []) as SavedChart[];
  const chart = (profile?.chart ?? null) as Record<string, { sign: string } | null> | null;
  const cards: Card[] = [
    ...(profile?.birth_date
      ? [{ id: "me", me: true, name: profile.full_name?.split(" ")[0] || t("you"), relation: "me", date: profile.birth_date, time: profile.birth_time, cityId: profile.birth_city_id, venus: profile.venus_sign, sun: chart?.sun?.sign ?? null, moon: chart?.moon?.sign ?? null, asc: chart?.ascendant?.sign ?? null }]
      : []),
    ...charts.map((c) => ({ id: c.id, name: c.label, relation: c.relation, date: c.birth_date, time: c.birth_time, cityId: c.birth_city_id, venus: c.venus_sign, sun: c.sun_sign, moon: c.moon_sign, asc: c.ascendant_sign })),
  ];
  const cityOf = Object.fromEntries(
    charts.map((c) => {
      const x = c.birth_city_id ? cityById(c.birth_city_id) : null;
      return [c.id, x ? { id: x.id, name: x.name, country: x.country, region: x.region, timeZone: x.timeZone } : null];
    }),
  );
  const fmt = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric" });
  // The full (black) printed passport: degrees, decans, element and place, computed here for every card.
  const tc = await getTranslations("Calculator");
  const full = (c: Card): FullPassport | null => {
    try {
      const city = c.cityId ? cityById(c.cityId) : null;
      const ch = computeChart({ date: c.date, time: c.time ? String(c.time).slice(0, 5) : undefined, timeZone: city?.timeZone ?? "Europe/Warsaw", latitude: city?.latitude ?? 52.23, longitude: city?.longitude ?? 21.01 });
      const one = (p: { sign: string; degree: number } | null) => (p ? { sign: p.sign, deg: formatDegree(p.degree), decan: Math.min(3, Math.floor(p.degree / 10) + 1) } : null);
      const tr = (k: string) => tc(`result.${k}` as "result.holder");
      return {
        place: city ? `${city.name}, ${city.country}` : null,
        element: tc(`elements.${ch.dominantElement}` as "elements.fire"),
        elementKey: ch.dominantElement,
        venus: one(ch.venus), sun: one(ch.sun), moon: one(ch.moon), asc: c.time && city ? one(ch.ascendant) : null,
        labels: { passportTitle: tr("passportTitle"), holder: tr("holder"), born: tr("born"), place: tr("place"), issued: tr("issued"), venus: tr("venus"), sun: tr("sun"), moon: tr("moon"), asc: tr("ascendant"), element: tr("element"), timeUnknown: tr("timeUnknown"), venusIn: String(tc.raw("result.venusIn")), decan: String(tc.raw("result.decan")), venusRole: tr("venusRole"), sunRole: tr("sunRole"), moonRole: tr("moonRole"), ascRole: tr("ascRole"), archetype: tr("archetype"), palette: tr("palette") },
      };
    } catch {
      return null;
    }
  };
  return (
    <div className="space-y-12">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-xl">
          <p className="text-[11px] tracking-[0.32em] text-gold uppercase">{t("kicker")}</p>
          <h2 className="mt-3 font-display text-[clamp(2rem,4vw,3rem)] leading-[1]">{t("title")}</h2>
          <p className="mt-3 text-[14px] leading-relaxed text-muted">{t("lead")}</p>
        </div>
        <Link href="/calculator?for=other" className="inline-flex min-h-12 max-w-full shrink-0 items-center justify-center gap-3 bg-ink px-6 py-3 text-center text-[11px] leading-snug tracking-[0.2em] text-balance text-bg uppercase transition-colors hover:bg-plum sm:tracking-[0.24em]">
          <Icon name="plus" className="h-4 w-4 shrink-0" /> {t("new")}
        </Link>
      </div>

      {cards.length === 0 ? (
        <div className="border border-dashed border-hairline p-10 text-center">
          <p className="font-display text-2xl">{t("emptyTitle")}</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">{t("emptyLead")}</p>
          <Link href="/calculator" className="mt-6 inline-flex min-h-11 items-center justify-center bg-ink px-6 text-[11px] tracking-[0.2em] text-bg uppercase">{t("mine")}</Link>
        </div>
      ) : (
        <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {cards.map((c, i) => {
            const v = c.venus as Sign | null;
            const em = v ? emblems[v] : undefined;
            return (
              <li key={c.id} className="hov-rise" style={{ animationDelay: `${Math.min(i, 8) * 60}ms` }}>
                <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-hairline bg-[linear-gradient(160deg,#16131a,#0C0B0D_70%)] p-5 text-[#EDE6DA] transition duration-500 hover:-translate-y-1 hover:border-[#C9A46A]/60 hover:shadow-[0_24px_50px_-28px_rgba(201,164,106,0.6)]">
                  <span aria-hidden className="pointer-events-none absolute -top-20 -right-20 h-48 w-48 rounded-full bg-[#C9A46A]/10 blur-3xl transition-opacity duration-700 group-hover:opacity-100" />
                  <div className="relative flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[10px] tracking-[0.3em] text-[#C9A46A] uppercase">{c.me ? t("you") : ts(`relations.${c.relation}` as "relations.other")}</p>
                      <h3 className="mt-1 truncate font-display text-[1.7rem] leading-[1.05]">{c.name}</h3>
                      <p className="mt-1 font-mono text-[10px] tracking-[0.14em] text-[#EDE6DA]/50 uppercase">{fmt.format(new Date(`${c.date}T12:00:00`))}</p>
                    </div>
                    <span className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#C9A46A]/50 bg-[#0C0B0D]">
                      {em ? <Image src={em} alt="" fill sizes="64px" className="object-cover transition-transform duration-700 group-hover:scale-110" /> : v ? <SignGlyph sign={v} large className="h-8 w-8 text-[#C9A46A]" /> : null}
                    </span>
                  </div>
                  {v && <p className="relative mt-4 font-display text-xl italic text-[#C9A46A]">{t("venusIn", { sign: signsIn[v] ?? signs[v] ?? v })}</p>}
                  <dl className="relative mt-3 grid grid-cols-3 gap-x-2 gap-y-3 border-t border-[#EDE6DA]/10 pt-3 text-center">
                    {([["sun", c.sun], ["moon", c.moon], ["asc", c.asc], ["mercury", inner(c.date, c.time)?.mercury ?? null], ["mars", inner(c.date, c.time)?.mars ?? null]] as const).map(([k, s]) => (
                      <div key={k}>
                        <dt className="text-[9px] tracking-[0.24em] text-[#EDE6DA]/45 uppercase">{t(k)}</dt>
                        <dd className="mt-1 truncate text-[12px]">{s ? signs[s as Sign] ?? s : "—"}</dd>
                      </div>
                    ))}
                  </dl>
                  <div className="relative mt-auto flex flex-wrap gap-2 pt-5">
                    <OpenPassport href={`/${locale}/calculator?${qs(c)}`} card={c} signsIn={signsIn} emblem={em ? (typeof em === "string" ? em : em.src) : undefined} archetype={v ? tst(`${v}.archetype` as "aries.archetype") : undefined} essence={v ? tst(`${v}.essence` as "aries.essence") : undefined} className="inline-flex h-9 items-center gap-2 rounded-full bg-[#EDE6DA] px-4 text-[10px] tracking-[0.2em] text-[#0C0B0D] uppercase transition-colors hover:bg-[#C9A46A]">
                      {t("open")} <span aria-hidden>→</span>
                    </OpenPassport>
                    <PrintPassport card={c} signs={signs} full={full(c)} signsIn={signsIn} emblem={em ? (typeof em === "string" ? em : em.src) : undefined} archetype={v ? tst(`${v}.archetype` as "aries.archetype") : undefined} essence={v ? tst(`${v}.essence` as "aries.essence") : undefined} className="border-[#EDE6DA]/20 hover:border-[#C9A46A] hover:text-[#C9A46A]" />
                    <Link href={`/matrix?${qs(c)}`} className="inline-flex h-9 items-center rounded-full border border-[#EDE6DA]/20 px-3.5 text-[10px] tracking-[0.2em] uppercase transition hover:border-[#C9A46A] hover:text-[#C9A46A]">{ts("matrix")}</Link>
                    <Link href={`/numerology?${qs(c)}`} className="inline-flex h-9 items-center rounded-full border border-[#EDE6DA]/20 px-3.5 text-[10px] tracking-[0.2em] uppercase transition hover:border-[#C9A46A] hover:text-[#C9A46A]">{ts("numerology")}</Link>
                    {!c.me && <Link href={`/readings?${qs(c)}#order`} className="inline-flex h-9 items-center rounded-full border border-[#EDE6DA]/20 px-3.5 text-[10px] tracking-[0.2em] uppercase transition hover:border-[#C9A46A] hover:text-[#C9A46A]">{t("readingFor")}</Link>}
                    {v && <Link href={`/venus/${v}`} className="inline-flex h-9 items-center rounded-full border border-[#EDE6DA]/20 px-3.5 text-[10px] tracking-[0.2em] uppercase transition hover:border-[#C9A46A] hover:text-[#C9A46A]">{t("wardrobe")}</Link>}
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      )}

      <PassportBook cards={cards} emblems={Object.fromEntries(Object.entries(emblems).map(([k, v]) => [k, typeof v === "string" ? v : v.src]))} />

      <PassportTools
        cards={cards}
        signs={signs}
        signsIn={signsIn}
        locale={locale}
        moonSign={(skyNow().planets.find((p) => p.body === "Moon")?.sign ?? "aries") as Sign}
        emblems={Object.fromEntries(Object.entries(emblems).map(([k, v]) => [k, typeof v === "string" ? v : v.src]))}
      />

      <section className="border-t border-hairline pt-10">
        <h3 className="font-display text-2xl">{t("manage")}</h3>
        <p className="mt-2 mb-6 max-w-xl text-sm text-muted">{t("manageLead")}</p>
        <SavedCharts charts={charts} signNames={signs} cityOf={cityOf} />
      </section>
    </div>
  );
}
