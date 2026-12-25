import Image from "next/image";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { SkySentence } from "@/components/oracle/SkySentence";
import { Link } from "@/i18n/navigation";
import { dayNumber } from "@/lib/numerology";
import { getOracleHelpers } from "@/lib/oracle";
import { getSiteImages, getUiMedia } from "@/lib/site-media";
import { skyNow } from "@/lib/sky";
import { pickLang } from "@/lib/tarot";

/** Home: today's sky in three medallions — the Moon's phase, the number of the day, where Venus stands. */
export async function SkyToday() {
  const [t, ta, ts, fmt, ui, imgs, { meaning }, locale] = await Promise.all([getTranslations("SkyToday"), getTranslations("Astrology"), getTranslations("SignsIn"), getFormatter(), getUiMedia(), getSiteImages(), getOracleHelpers(), getLocale()]);
  const sky = skyNow();
  const venus = sky.planets.find((p) => p.body === "Venus")!;
  const n = dayNumber();
  const lang = pickLang(locale);
  const phases = ta.raw("phases") as string[];
  const cards = [
    { img: ui[`moon.${sky.moon.step}`], kicker: t("moon"), title: phases[sky.moon.step], text: t("moonText", { n: Math.round(sky.moon.illumination * 100) }), href: "/astrology#sky" },
    { img: ui[`number.${n}`], kicker: t("number"), title: `${n} · ${meaning(n).title[lang]}`, text: meaning(n).style[lang], href: "/numerology" },
    { img: imgs.emblems[venus.sign] as string, kicker: t("venus"), title: t("venusIn", { sign: ts(venus.sign) }), text: t("venusText"), href: `/venus/${venus.sign}` },
  ];
  return (
    <section className="relative overflow-hidden border-y border-hairline bg-[radial-gradient(ellipse_at_top,rgba(201,164,106,.12),transparent_60%)] py-20 md:py-28">
      <div className="mx-auto max-w-[1440px] hov-x">
        <SkySentence className="mb-14 md:mb-20" />
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-[11px] tracking-[0.32em] text-muted uppercase" data-reveal="rise">{t("kicker")} · {fmt.dateTime(new Date(), { weekday: "long", day: "numeric", month: "long" })}</p>
            <h2 className="mt-4 font-display text-[clamp(2.4rem,5vw,4.6rem)] leading-[0.92]" data-reveal="mask">{t("title")}</h2>
          </div>
          <Link href="/astrology" className="border-b border-gold pb-1 text-[11px] tracking-[0.24em] uppercase">{t("more")} →</Link>
        </div>
        <div className="mt-14 grid gap-5 md:grid-cols-3" data-stagger>
          {cards.map((c, i) => (
            <Link key={c.href} href={c.href} className="group relative flex flex-col items-center overflow-hidden border border-hairline bg-bg px-6 py-10 text-center transition-colors hover:border-gold" style={{ ["--i" as string]: i }}>
              <span className="relative h-32 w-32 animate-[hov-float_7s_ease-in-out_infinite] transition-transform duration-700 group-hover:scale-110" style={{ animationDelay: `${i * 0.8}s` }}>
                {c.img && <Image src={c.img} alt="" fill sizes="128px" className="object-contain drop-shadow-[0_10px_26px_rgba(201,164,106,.35)]" />}
              </span>
              <p className="mt-6 text-[10px] tracking-[0.28em] text-gold uppercase">{c.kicker}</p>
              <p className="mt-2 font-display text-2xl leading-tight">{c.title}</p>
              <p className="mt-3 max-w-xs text-sm leading-relaxed text-muted">{c.text}</p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
