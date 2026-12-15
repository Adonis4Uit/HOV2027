import Image from "next/image";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { getSettings } from "@/lib/settings";
import { arcanum, pickLang } from "@/lib/tarot";

/** The paid readings, introduced as an editorial spread. */
export async function ReadingsBand() {
  const t = await getTranslations("Home.readings");
  const fmt = await getFormatter();
  const lang = pickLang(await getLocale());
  const { readingPrices } = await getSettings();
  const from = fmt.number(Math.min(...Object.values(readingPrices).map((p) => p.PLN)), { style: "currency", currency: "PLN", maximumFractionDigits: 0 });
  const cards = [21, 3, 17, 9, 1].map(arcanum);
  return (
    <section className="mt-32 overflow-hidden bg-[#141117] py-24 text-[#EDE8E0]">
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-16 px-6 lg:grid-cols-2">
        <div data-reveal="rise">
          <p className="text-[11px] tracking-[0.32em] text-[#C6A15B] uppercase">{t("kicker")}</p>
          <h2 className="mt-6 font-display text-[clamp(2.6rem,5vw,4.8rem)] leading-[0.95] tracking-[-0.02em]">{t("title")}</h2>
          <p className="mt-6 max-w-lg text-[16px] leading-relaxed text-white/65">{t("lead")}</p>
          <ul className="mt-8 space-y-3 text-[15px]">
            {(t.raw("points") as string[]).map((p) => (
              <li key={p} className="flex gap-3"><Icon name="star" className="mt-0.5 h-4 w-4 shrink-0 text-[#C6A15B]" />{p}</li>
            ))}
          </ul>
          <div className="mt-10 flex flex-wrap items-center gap-6">
            <Link href="/readings" data-magnetic className="inline-flex h-14 items-center gap-3 bg-[#C6A15B] px-8 text-[11px] font-medium tracking-[0.28em] text-[#141117] uppercase transition-colors hover:bg-[#E3C98F]">
              {t("cta")} <Icon name="arrow" className="h-4 w-4" />
            </Link>
            <span className="font-mono text-xs text-white/50">{t("from", { price: from })}</span>
          </div>
        </div>
        <div className="relative h-[420px] md:h-[480px]" aria-hidden>
          {cards.map((a, i) => (
            <div
              key={a.n}
              className="absolute top-1/2 left-1/2 w-[160px] md:w-[190px]"
              style={{ transform: `translate(-50%, -50%) translateX(${(i - 2) * 70}px) rotate(${(i - 2) * 8}deg) translateY(${Math.abs(i - 2) * 18}px)`, zIndex: 5 - Math.abs(i - 2) }}
              data-parallax={String(0.04 * (i - 2))}
            >
              <div className="relative aspect-[2/3] overflow-hidden rounded-[8px] shadow-[0_30px_60px_-20px_rgba(0,0,0,0.8)] ring-1 ring-[#C6A15B]/30">
                <Image src={a.image} alt={a.title[lang]} fill sizes="190px" placeholder="blur" className="object-cover" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
