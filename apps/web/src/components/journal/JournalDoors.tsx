import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { PathView } from "@/lib/reading-paths";

/** Two doors on the first page of the Journal: the reading paths and the guide to vintage in Poland. */
export async function JournalDoors({ paths, near, img }: { paths: PathView[]; near: boolean; img?: string | null }) {
  const [t, v] = await Promise.all([getTranslations("ReadingPaths"), getTranslations("VintageNear")]);
  if (!paths.length && !near) return null;
  const more = "mt-7 inline-flex min-h-11 items-center text-[17px] underline decoration-[#C9A46A] underline-offset-[7px]";
  return (
    <section className="mx-auto mt-20 grid max-w-[1440px] gap-6 hov-x md:mt-28 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
      {paths.length > 0 && <Link href="/journal/paths" className="group flex flex-col justify-between overflow-hidden rounded-[26px] bg-[#1A0D16] p-6 pt-9 text-[#F3E9DD] sm:p-10">
        <span className="block"><span className="block max-w-xl font-display text-[clamp(2.2rem,5.6vw,3.7rem)] leading-[0.98] text-balance">{t("title")}</span><span className="mt-4 block max-w-lg text-[17px] leading-relaxed text-white/80">{t("lead")}</span></span>
        <span className="mt-9 flex" aria-hidden>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {paths[0]!.steps.slice(0, 5).map((s, i) => <span key={s.slug} className="relative block w-[23%] shrink-0 not-first:-ml-[4%]"><span className="block aspect-[4/5] overflow-hidden rounded-[12px] bg-black shadow-[0_18px_40px_-18px_rgba(0,0,0,.9)] ring-1 ring-[#C9A46A]/40 transition-transform duration-700 group-hover:-translate-y-2" style={{ transitionDelay: `${i * 60}ms` }}>{s.img && <img src={s.img} alt="" loading="lazy" className="h-full w-full object-cover" />}</span></span>)}
        </span>
        <span className={more}>{t("all")}</span>
      </Link>}
      {near && <Link href="/journal/vintage" className="group relative flex min-h-[420px] flex-col justify-end overflow-hidden rounded-[26px] bg-[#14100D] p-6 text-[#F3E9DD] sm:p-10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {img && <img src={img} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-75 transition-transform duration-[1600ms] ease-[var(--hov-ease)] group-hover:scale-[1.04]" />}
        <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#14100D] via-[#14100D]/55 to-transparent" />
        <span className="relative block"><span className="block font-display text-[clamp(2.2rem,5.6vw,3.4rem)] leading-[0.98] text-balance">{v("title")}</span><span className="mt-4 block text-[17px] leading-relaxed text-white/85">{v("short")}</span><span className={more}>{v("open")}</span></span>
      </Link>}
    </section>
  );
}
