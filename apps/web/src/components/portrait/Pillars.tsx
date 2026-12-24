import { useTranslations } from "next-intl";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";

/** Ascendant, Venus and Midheaven explained side by side: on the portrait, in the calculator, on the Venus pages, in the HOV APP. `cta` = the button to the portrait. */
export function Pillars({ cta, app, className }: { cta?: boolean; app?: boolean; className?: string }) {
  const t = useTranslations("Portrait"), line = app ? "border-white/15" : "border-hairline";
  return (
    <section className={className}>
      <h2 className="font-display text-[clamp(2rem,5.6vw,3.2rem)] leading-[1]">{t("pillarsT")}</h2>
      <p className="mt-4 max-w-2xl text-[17px] leading-relaxed opacity-80">{t("pillarsX")}</p>
      <ul className="mt-8 grid gap-8 md:grid-cols-3 md:gap-10">
        {([["rising", "ascendant"], ["venus", "venus"], ["mc", "star"]] as const).map(([k, ic]) => (
          <li key={k} className={cn("border-t pt-5", line)}>
            <h3 className="flex items-center gap-3 font-display text-[clamp(1.7rem,4vw,2.2rem)] leading-none"><Icon name={ic} className="h-6 w-6 shrink-0 text-gold" />{t(`p.${k}.name`)}</h3>
            <p className="mt-3 text-[16.5px] text-gold">{t(`p.${k}.ask`)}</p>
            <p className="mt-2 text-[16.5px] leading-relaxed">{t(`p.${k}.text`)}</p>
            <p className="mt-3 text-[15px] opacity-70">{t(`p.${k}.dresses`)}</p>
          </li>
        ))}
      </ul>
      {cta && <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-3"><Link href={app ? "/hovapp/portrait" : "/portrait"} className="inline-flex min-h-14 items-center gap-3 rounded-full bg-[#7A1E4E] px-8 text-[17px] text-[#FBEFE6] transition-colors hover:bg-[#8f255c]">{t("make")}<Icon name="arrow" className="h-4 w-4" /></Link><p className="max-w-sm text-[15px] leading-relaxed opacity-75">{t("makeX")}</p></div>}
    </section>
  );
}

/** Where the time of birth is written, in Poland, in Italy and elsewhere. */
export function FindHour({ app, className }: { app?: boolean; className?: string }) {
  const t = useTranslations("Portrait"), line = app ? "border-white/15" : "border-hairline";
  return (
    <section id="hour" className={cn("scroll-mt-32", className)}>
      <h2 className="font-display text-[clamp(2rem,5.6vw,3.2rem)] leading-[1]">{t("find.title")}</h2>
      <dl className="mt-7 grid gap-6 md:grid-cols-3 md:gap-10">{(["pl", "it", "other"] as const).map((k) => <div key={k} className={cn("border-t pt-4", line)}><dt className="font-display text-2xl">{t(`find.${k}.t`)}</dt><dd className="mt-2 text-[16.5px] leading-relaxed opacity-85">{t(`find.${k}.x`)}</dd></div>)}</dl>
      <p className="mt-7 max-w-2xl text-[16.5px] leading-relaxed opacity-80">{t("find.sun")}</p>
    </section>
  );
}
