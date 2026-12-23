// Idea 11 (23/12, approved by the owner at 17:33): what the studies say on second-hand clothes. Only general averages, each with its source and with its limits:
// no promise on a single piece (EU rules on environmental claims, in force from 27/9/2026). Figures checked in the sources on 23/12/2026.
import { getTranslations } from "next-intl/server";

const EURIC = "https://circulareconomy.europa.eu/platform/en/node/7127", UU = "https://research-portal.uu.nl/en/publications/do-we-save-the-environment-by-buying-second-hand-clothes-the-envi/", WRAP = "https://transition-pathways.europa.eu/textiles/library-and-support-resources/wrap-report-publishes-results-calculating-displacement-rates";
const FACTS = [["co2", EURIC], ["water", EURIC], ["climate", UU], ["buy", WRAP]] as const;

export async function SecondLife({ className }: { className?: string }) {
  const t = await getTranslations("SecondLife");
  return (
    <section id="second" className={className}>
      <div className="grid gap-10 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] md:gap-16">
        <div>
          <h2 className="font-display text-[clamp(2.2rem,5vw,4rem)] leading-[0.96]">{t("title")}</h2>
          <p className="mt-5 max-w-md text-[16px] leading-relaxed text-muted">{t("lead")}</p>
          <p className="mt-6 max-w-md border-l-2 border-gold pl-5 text-[16px] leading-relaxed">{t("but")}</p>
        </div>
        <ul className="grid gap-x-10 sm:grid-cols-2">
          {FACTS.map(([k, href]) => (
            <li key={k} className="border-t border-hairline py-6">
              <p className="font-display text-[clamp(2.4rem,5vw,3.6rem)] leading-none text-gold">{t(`f.${k}.n`)}</p>
              <p className="mt-3 text-[16px] leading-relaxed">{t(`f.${k}.d`)}</p>
              <a href={href} target="_blank" rel="noreferrer" className="mt-2 inline-flex min-h-11 items-center text-[14px] text-muted underline underline-offset-4">{t(`f.${k}.s`)}</a>
            </li>
          ))}
        </ul>
      </div>
      <p className="mt-6 max-w-3xl text-[14px] leading-relaxed text-muted">{t("note")}</p>
    </section>
  );
}
