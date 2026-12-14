import { SIGNS } from "@hov/astro";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { SectionHead } from "./SectionHead";

const NUMERALS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

export async function VenusSigns() {
  const t = await getTranslations("Home.signs");
  const s = await getTranslations("Signs");
  const d = await getTranslations("SignDNA");
  return (
    <section className="mx-auto max-w-[1440px] px-6 pt-32">
      <SectionHead kicker={t("kicker")} title={t("title")} href="/venus" cta={t("cta")} />
      <div className="grid grid-cols-2 border-t border-l border-hairline sm:grid-cols-3 lg:grid-cols-6">
        {SIGNS.map((sign, i) => (
          <Link
            key={sign}
            href={`/venus/${sign}`}
            className="group relative flex aspect-square flex-col justify-between border-r border-b border-hairline p-5 transition-colors duration-500 hover:bg-ink hover:text-bg"
          >
            <span className="font-mono text-[10px] tracking-widest text-muted group-hover:text-bg/60">{NUMERALS[i]}</span>
            <div>
              <p className="font-display text-2xl md:text-3xl">{s(sign)}</p>
              <p className="mt-1 text-[11px] tracking-[0.16em] text-muted uppercase group-hover:text-bg/60">{d(sign)}</p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
