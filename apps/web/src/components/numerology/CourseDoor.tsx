import { getTranslations } from "next-intl/server";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { DIGIT_TINT, NUM_LESSONS } from "@/lib/numbers-course";

/** The way in to the numbers course, from the numerology page and the oracle of the app: seven beads on a thread. */
export async function CourseDoor({ app }: { app?: boolean }) {
  const t = await getTranslations("NumbersCourse");
  return (
    <section className={cn(!app && "mx-auto max-w-[1440px] hov-x pt-20 md:pt-28")}>
      <Link href={app ? "/hovapp/course/numbers" : "/numerology/course"} className="group block overflow-hidden rounded-[26px] bg-[radial-gradient(120%_120%_at_90%_0%,#3a1230_0%,#160d14_62%)] px-6 py-9 text-[#F6EBD2] sm:px-10 md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] md:items-center md:gap-12 md:py-12">
        <div><h2 className="font-display text-[clamp(2rem,6.4vw,3.2rem)] leading-[1]">{t("door.t")}</h2><p className="mt-3 max-w-md text-[17px] leading-relaxed text-white/80">{t("door.x")}</p></div>
        <div className="relative mt-8 flex items-center justify-between before:absolute before:inset-x-3 before:h-px before:bg-[#E8CB8F]/60 md:mt-0">
          {NUM_LESSONS.map((k, i) => <span key={k} aria-hidden className="relative grid h-[clamp(2.2rem,9.5vw,3.4rem)] w-[clamp(2.2rem,9.5vw,3.4rem)] place-items-center rounded-full border border-[#E8CB8F]/70 font-display text-[clamp(1.1rem,4.6vw,1.6rem)] leading-none text-white transition-transform duration-500 group-hover:-translate-y-2" style={{ background: DIGIT_TINT[i], transitionDelay: `${i * 45}ms` }}>{i + 1}</span>)}
          <span aria-hidden className="relative grid h-[clamp(2.2rem,9.5vw,3.4rem)] w-[clamp(2.2rem,9.5vw,3.4rem)] place-items-center rounded-full bg-[#E8CB8F] text-[#1A0A14]"><Icon name="arrow" className="h-4 w-4 transition-transform group-hover:translate-x-1" /></span>
        </div>
      </Link>
    </section>
  );
}
