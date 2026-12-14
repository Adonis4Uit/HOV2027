import { getTranslations } from "next-intl/server";

export async function Manifesto() {
  const t = await getTranslations("Home.manifesto");
  return (
    <section className="mx-auto max-w-[1440px] px-6 py-32 md:py-44">
      <p className="hov-reveal mx-auto max-w-[22ch] text-center font-display text-[clamp(2.2rem,4.6vw,4.4rem)] leading-[1.06] tracking-[-0.015em]">
        {t("line1")} <em className="italic text-plum dark:text-gold">{t("line2")}</em> {t("line3")}
      </p>
      <p className="hov-reveal mx-auto mt-10 max-w-md text-center text-[15px] leading-relaxed text-muted">{t("lead")}</p>
    </section>
  );
}
