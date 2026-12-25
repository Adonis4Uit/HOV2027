import Image, { type StaticImageData } from "next/image";
import { getFormatter, getTranslations } from "next-intl/server";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import type { VenusNow as V } from "@/lib/sky";
import type { Sign } from "@hov/astro/zodiac";

/** Where Venus walks today: her sign, how far through it, and when she moves on. */
export async function VenusNow({ v, emblem, signs, signsIn }: { v: V; emblem?: string | StaticImageData; signs: Record<string, string>; signsIn: Record<string, string> }) {
  const t = await getTranslations("VenusNow");
  const fmt = await getFormatter();
  const days = v.next ? Math.max(0, Math.ceil((Date.parse(v.next.date) - Date.now()) / 86_400_000)) : null;
  return (
    <div className="relative grid items-center gap-8 overflow-hidden rounded-3xl border border-hairline bg-surface p-7 md:grid-cols-[auto_1fr_auto] md:p-10">
      <span aria-hidden className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(201,164,106,.22),transparent_65%)]" />
      <div className="relative mx-auto h-36 w-36 md:h-44 md:w-44">
        <svg viewBox="0 0 120 120" className="absolute inset-0 -rotate-90" aria-hidden>
          <circle cx="60" cy="60" r="54" fill="none" stroke="currentColor" strokeOpacity=".1" strokeWidth="3" />
          <circle cx="60" cy="60" r="54" fill="none" stroke="var(--color-gold)" strokeWidth="3" strokeLinecap="round" strokeDasharray={339.3} strokeDashoffset={339.3 * (1 - v.progress)} className="transition-[stroke-dashoffset] duration-1000" />
        </svg>
        {emblem ? <Image src={emblem} alt="" fill sizes="176px" className="rounded-full object-contain p-5" /> : <Icon name={ZODIAC_ICONS[v.sign as Sign]} className="absolute inset-0 m-auto h-14 w-14 text-gold" />}
      </div>
      <div className="relative text-center md:text-left">
        <p className="text-[11px] tracking-[0.24em] text-gold uppercase">{t("kicker")}</p>
        <p className="mt-2 font-display text-[clamp(2rem,4vw,3.2rem)] leading-[0.95]">{t("title", { sign: signsIn[v.sign] ?? signs[v.sign] ?? v.sign })}</p>
        <p className="mt-3 font-mono text-sm text-muted">{v.degree}° · {t("through", { n: Math.round(v.progress * 100) })}{v.retro ? ` · ${t("retro")}` : ""}</p>
        {v.next && <p className="mt-3 text-[15px]">{t("next", { sign: signsIn[v.next.sign] ?? signs[v.next.sign] ?? v.next.sign, date: fmt.dateTime(new Date(v.next.date), { day: "numeric", month: "long" }), n: days ?? 0 })}</p>}
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">{t(`mood.${v.sign}` as "mood.aries")}</p>
      </div>
      <Link href={`/venus/${v.sign}`} className="relative inline-flex h-12 items-center justify-center gap-2 bg-ink px-6 text-[11px] tracking-[0.22em] text-bg uppercase hover:bg-plum">{t("open")} →</Link>
    </div>
  );
}
