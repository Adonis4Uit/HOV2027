import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { arcanum, pickLang } from "@/lib/tarot";
import { SectionHead } from "./SectionHead";

/** The three doors of the Oracle: Matrix, Tarot, Numbers. */
export async function OracleTrio() {
  const t = await getTranslations("Home.oracleTrio");
  const lang = pickLang(await getLocale());
  const fan = [18, 6, 19].map(arcanum);
  return (
    <section className="mx-auto max-w-[1440px] px-6 pt-32">
      <SectionHead kicker={t("kicker")} title={t("title")} href="/readings" cta={t("cta")} />
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3" data-stagger>
        <Link href="/matrix" className="group relative flex min-h-[460px] flex-col overflow-hidden bg-ink p-8 text-bg" data-cursor="view">
          <svg viewBox="0 0 200 200" className="absolute top-8 right-1/2 h-56 w-56 translate-x-1/2 text-[#C6A15B] transition-transform duration-[2000ms] ease-[var(--hov-ease)] group-hover:rotate-45" aria-hidden>
            <g fill="none" stroke="currentColor" strokeWidth="0.8">
              <path d="M100 20 180 100 100 180 20 100Z" />
              <path d="M43 43h114v114H43Z" />
              <circle cx="100" cy="100" r="92" strokeDasharray="1 4" opacity="0.6" />
            </g>
            {[[100, 20], [180, 100], [100, 180], [20, 100], [43, 43], [157, 43], [157, 157], [43, 157]].map(([x, y]) => (
              <circle key={`${x}${y}`} cx={x} cy={y} r="7" fill="#111014" stroke="currentColor" strokeWidth="0.8" />
            ))}
            <circle cx="100" cy="100" r="14" fill="currentColor" />
          </svg>
          <div className="mt-auto">
            <p className="flex items-center gap-2 text-[10px] tracking-[0.28em] text-bg/60 uppercase"><Icon name="matrix" className="h-4 w-4 text-[#C6A15B]" /> {t("matrix.tag")}</p>
            <h3 className="mt-3 font-display text-4xl leading-none">{t("matrix.title")}</h3>
            <p className="mt-3 text-sm leading-relaxed text-bg/70">{t("matrix.text")}</p>
            <p className="mt-6 text-[11px] tracking-[0.24em] uppercase transition-colors group-hover:text-[#C6A15B]">{t("matrix.cta")} →</p>
          </div>
        </Link>

        <Link href="/tarot" className="group relative flex min-h-[460px] flex-col overflow-hidden border border-hairline p-8" data-cursor="view">
          <div className="relative mx-auto mt-2 h-[240px] w-full">
            {fan.map((a, i) => (
              <div
                key={a.n}
                className="absolute top-0 left-1/2 w-[130px] origin-bottom overflow-hidden rounded-md shadow-xl transition-transform duration-700 ease-[var(--hov-ease)]"
                style={{ transform: `translateX(-50%) rotate(${(i - 1) * 9}deg) translateY(${i === 1 ? -6 : 6}px)` }}
              >
                <div className="relative aspect-[2/3] transition-transform duration-700 group-hover:scale-105">
                  <Image src={a.image} alt={a.title[lang]} fill sizes="130px" placeholder="blur" className="object-cover" />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-auto">
            <p className="flex items-center gap-2 text-[10px] tracking-[0.28em] text-muted uppercase"><Icon name="tarot" className="h-4 w-4 text-gold" /> {t("tarot.tag")}</p>
            <h3 className="mt-3 font-display text-4xl leading-none">{t("tarot.title")}</h3>
            <p className="mt-3 text-sm leading-relaxed text-muted">{t("tarot.text")}</p>
            <p className="mt-6 text-[11px] tracking-[0.24em] uppercase transition-colors group-hover:text-gold">{t("tarot.cta")} →</p>
          </div>
        </Link>

        <Link href="/numerology" className="group relative flex min-h-[460px] flex-col overflow-hidden bg-[#EDE4D6] p-8 text-ink dark:bg-[#1E1A22] dark:text-bg" data-cursor="view">
          <p aria-hidden className="absolute -top-10 right-4 font-display text-[18rem] leading-none text-gold/30 transition-transform duration-[1400ms] ease-[var(--hov-ease)] group-hover:-translate-y-3 group-hover:text-gold/50">6</p>
          <div className="mt-auto">
            <p className="flex items-center gap-2 text-[10px] tracking-[0.28em] text-muted uppercase"><Icon name="numerology" className="h-4 w-4 text-gold" /> 1 · 9 · 11 · 22 · 33</p>
            <h3 className="mt-3 font-display text-4xl leading-none">{t("numerology.title")}</h3>
            <p className="mt-3 text-sm leading-relaxed text-muted">{t("numerology.text")}</p>
            <p className="mt-6 text-[11px] tracking-[0.24em] uppercase transition-colors group-hover:text-gold">{t("numerology.cta")} →</p>
          </div>
        </Link>
      </div>
    </section>
  );
}
