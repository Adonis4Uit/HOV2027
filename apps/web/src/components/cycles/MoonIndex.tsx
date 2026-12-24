import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { getTranslations } from "next-intl/server";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { Link } from "@/i18n/navigation";
import { H2 } from "./look";

/** The twelve Moons, each with her page. */
export async function MoonIndex({ signsIn, here }: { signsIn: Record<Sign, string>; here?: Sign }) {
  const t = await getTranslations("MoonIn");
  return (
    <section>
      <h2 className={H2}>{t("all")}</h2>
      {!here && <p className="mt-4 max-w-2xl text-[17px] leading-relaxed opacity-80">{t("allLead")}</p>}
      <ul className="mt-7 grid gap-x-12 border-b border-hairline md:grid-cols-2">{SIGNS.filter((x) => x !== here).map((x) => (
        <li key={x} className="border-t border-hairline"><Link href={`/astrology/moon/${x}`} className="group grid h-full grid-cols-[2rem_minmax(0,1fr)_1rem] items-start gap-4 py-5"><SignGlyph sign={x} variant="line" className="mt-1 h-7 w-7 text-gold" /><span className="min-w-0"><span className="block font-display text-2xl leading-tight transition-colors group-hover:text-gold">{t("ofSign", { sign: signsIn[x] })}</span><span className="mt-1.5 block text-[16px] leading-relaxed opacity-80">{t(`signs.${x}.gift`)}</span></span><span aria-hidden className="mt-2 opacity-50 transition-transform group-hover:translate-x-1">→</span></Link></li>
      ))}</ul>
    </section>
  );
}
