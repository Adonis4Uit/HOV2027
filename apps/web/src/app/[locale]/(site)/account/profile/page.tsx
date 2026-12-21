import { PlanetNecklace } from "@/components/sky/PlanetNecklace";
import { getSettings } from "@/lib/settings";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AstroProfileForm } from "@/components/account/AstroProfileForm";
import { Panel } from "@/components/account/ui";
import { Link } from "@/i18n/navigation";
import { DateTime } from "luxon";
import { cityById } from "@/lib/cities";
import { getSession } from "@/lib/supabase/server";
import { SavedCharts, type SavedChart } from "@/components/account/SavedCharts";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { signNames } from "@/lib/i18n-helpers";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { BirthdayCard } from "@/components/account/BirthdayCard";
import { MyMeasures } from "@/components/lab/LabAccount";
import { SkyStageButton } from "@/components/sky/SkyStage";

export default async function ProfilePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { profile, supabase, user } = await getSession();
  const t = await getTranslations("Account.profile");
  const tmm = await getTranslations("MyMeasures");
  const tss = await getTranslations("SkyStage");
  const plusOn = (await getSettings()).plus.tools;
  const tfig = await getTranslations("HovApp.figure");
  const ts = await getTranslations("Account.saved");
  const { signs } = await signNames();
  const ta = await getTranslations("Astrology");
  const tn = await getTranslations("PlanetNecklace");
  const neckOn = (await getSettings()).features.planetNecklace !== false;
  const chart = (profile?.chart ?? null) as Record<string, { sign: Sign; degree: number } | null> | null;
  const placements = chart
    ? ([["Sun", "sun"], ["Moon", "moon"], ["Venus", "venus"], ["asc", "ascendant"], ["Mercury", "mercury"], ["Mars", "mars"]] as const)
        .map(([label, k]) => ({ k, label: label === "asc" ? t("asc") : ta(`bodies.${label}`), pos: chart[k] ?? null }))
        .filter((x) => x.pos)
    : [];
  const { data: charts } = user ? await supabase.from("saved_charts").select("id, label, relation, birth_date, birth_time, birth_city_id, birth_city_name, sun_sign, moon_sign, venus_sign, ascendant_sign").order("created_at", { ascending: false }) : { data: [] };
  const cityOf = Object.fromEntries(
    ((charts ?? []) as SavedChart[]).map((c) => {
      const x = c.birth_city_id ? cityById(c.birth_city_id) : null;
      return [c.id, x ? { id: x.id, name: x.name, country: x.country, region: x.region, timeZone: x.timeZone } : null];
    }),
  );
  const city = profile?.birth_city_id ? cityById(profile.birth_city_id) : null;
  // The birth city for the 3D birth sky: the moment in UTC (with the city's time zone) and its coordinates → ascendant.
  const bt = profile?.birth_time ? String(profile.birth_time).slice(0, 5) : null;
  const birthLocal = city && profile?.birth_date ? DateTime.fromISO(`${profile.birth_date}T${bt ?? "12:00"}`, { zone: city.timeZone }) : null;
  const skyPlace = city && birthLocal?.isValid ? { lat: city.latitude, lon: city.longitude, name: `${city.name}, ${city.country}`, utc: birthLocal.toUTC().toISO()!, timeKnown: !!bt } : null;
  return (
    <div className="space-y-6">
      <Panel title={t("title")} className="relative overflow-hidden">
        {/* The Venus sign floats between the title and the text, never over the text. */}
        {profile?.venus_sign && (
          <div className="-mt-2 mb-6 flex justify-center">
            <SignGlyph sign={profile.venus_sign as Sign} variant="emblem" className="hov-float pointer-events-none h-32 w-32 opacity-90 md:h-40 md:w-40" />
          </div>
        )}
        <p className="mb-8 max-w-xl text-[15px] leading-relaxed text-muted">{t("lead")}</p>
        <AstroProfileForm
          initial={{
            date: profile?.birth_date ?? "",
            time: profile?.birth_time ? String(profile.birth_time).slice(0, 5) : "",
            city: city ? { id: city.id, name: city.name, country: city.country, region: city.region, timeZone: city.timeZone } : null,
            cityName: profile?.birth_city_name ?? "",
          }}
          updatedAt={profile?.chart_updated_at ?? null}
        />
        {placements.length > 0 && (
          <div className="mt-10 border-t border-hairline pt-8">
            <p className="text-[11px] tracking-[0.28em] text-muted uppercase">{t("placements")}</p>
            <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6" data-stagger>
              {placements.map((x, i) => (
                <li key={x.k} style={{ ["--i" as string]: i }} className={x.k === "venus" ? "border border-gold/60 bg-gold/[0.06] p-4" : "border border-hairline p-4"}>
                  <p className="text-[9px] tracking-[0.24em] text-muted uppercase">{x.label}</p>
                  <p className="mt-2 flex items-center gap-2 font-display text-xl leading-tight">
                    <SignGlyph sign={x.pos!.sign} className="h-5 w-5 text-gold" />
                    {signs[x.pos!.sign]}
                  </p>
                  <p className="mt-1 font-mono text-[10px] text-muted">{Math.floor(x.pos!.degree)}°</p>
                </li>
              ))}
            </ul>
            {!chart?.mars && <p className="mt-4 text-xs text-muted">{t("recalcHint")}</p>}
          </div>
        )}
      </Panel>
      {profile?.birth_date && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-[24px] bg-[#0F0C16] p-6 text-[#F3ECE0] md:p-8">
          <span><span className="block text-[10px] tracking-[0.3em] text-[#C6A15B] uppercase">{tss("birthKicker")}</span><span className="mt-1 block font-display text-2xl">{tss("birthTitle")}</span></span>
          {plusOn.sky3d && <SkyStageButton label={tss("openBirth")} birth={profile.birth_date ? `${profile.birth_date}${profile.birth_time ? `T${String(profile.birth_time).slice(0, 5)}` : ""}` : null} signs={signs} place={skyPlace} className="inline-flex min-h-12 items-center rounded-full bg-[#C6A15B] px-6 text-[11px] tracking-[0.22em] text-[#0F0C16] uppercase" />}
        </div>
      )}
      {neckOn && placements.length > 2 && (
        <PlanetNecklace
          pearls={placements.map((x) => ({ key: x.k, name: x.label, sign: signs[x.pos!.sign] ?? x.pos!.sign, signKey: x.pos!.sign, degree: Math.floor(x.pos!.degree), lon: SIGNS.indexOf(x.pos!.sign) * 30 + x.pos!.degree, role: tn(`roles.${x.k}` as "roles.sun") }))}
          labels={{ title: tn("title"), lead: tn("lead"), hint: tn("hint"), at: tn.raw("at") as string }}
        />
      )}
      {profile?.birth_date && <BirthdayCard birthDate={profile.birth_date} sun={chart?.sun ?? null} locale={locale} />}
      {plusOn.sizeGuide && <MyMeasures labels={{ title: tmm("title"), lead: tmm("lead"), size: tmm("size"), shop: tmm("shop"), reset: tmm("reset"), saved: tmm("saved"), m: tfig.raw("m") as Record<string, string> }} />}
      <Panel title={ts("title")}>
        <p className="mb-6 max-w-xl text-[15px] leading-relaxed text-muted">{ts("lead")}</p>
        <SavedCharts charts={(charts ?? []) as SavedChart[]} signNames={signs} cityOf={cityOf} />
      </Panel>
      {profile?.birth_date && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {[
            ["/calculator?d=" + profile.birth_date + (profile.birth_time ? "&t=" + String(profile.birth_time).slice(0, 5) : "") + (profile.birth_city_id ? "&c=" + profile.birth_city_id : ""), "passport"],
            ["/matrix?d=" + profile.birth_date, "matrix"],
            ["/numerology?d=" + profile.birth_date, "numerology"],
          ].map(([href, key]) => (
            <Link key={key} href={href!} className="group border border-hairline p-6 transition-colors hover:border-gold">
              <p className="text-[10px] tracking-[0.24em] text-muted uppercase">{t(`links.${key}.kicker`)}</p>
              <p className="mt-3 font-display text-2xl leading-tight">{t(`links.${key}.title`)}</p>
              <p className="mt-6 text-[11px] tracking-[0.24em] uppercase transition-colors group-hover:text-gold">{t("open")} →</p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
