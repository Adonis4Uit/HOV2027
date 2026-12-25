import Image, { type StaticImageData } from "next/image";
import { getFormatter, getTranslations } from "next-intl/server";
import type { Sign } from "@hov/astro/zodiac";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { TiltCard } from "@/components/ui/TiltCard";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { signNames } from "@/lib/i18n-helpers";
import { getSiteImages } from "@/lib/site-media";
import { styleIcons, type StyleIcon } from "@/lib/style-icons";

/** The card of one icon: the emblem of her Venus (never a photo of a real person), dates, signs and her mark on fashion. */
export async function StyleIconCard({ x, link = true, dark }: { x: StyleIcon; link?: boolean; dark?: boolean }) {
  const [t, { signs }, { emblems }, fmt] = await Promise.all([getTranslations("Icons"), signNames(), getSiteImages(), getFormatter()]);
  const em = emblems[x.venus] as string | StaticImageData | undefined;
  const line = dark ? "border-white/15" : "border-hairline", soft = dark ? "text-white/65" : "text-muted";
  return (
    <article className={cn("flex h-full flex-col rounded-[24px] border p-6", line, dark && "bg-white/[0.03]")}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] leading-snug tracking-[0.12em] text-gold uppercase">{x.role}</p>
          <h3 className="mt-1.5 font-display text-2xl leading-tight">{x.name}</h3>
          <p className={cn("mt-1 font-mono text-[11px]", soft)}>{t("born", { date: fmt.dateTime(new Date(`${x.date}T12:00:00Z`), { dateStyle: "long", timeZone: "UTC" }) })}</p>
        </div>
        <span className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-gold/50 bg-[#0C0B0D]">{em ? <Image src={em} alt="" fill sizes="56px" className="object-cover" /> : <Icon name={ZODIAC_ICONS[x.venus]} className="h-6 w-6 text-gold" />}</span>
      </div>
      <dl className={cn("mt-4 grid grid-cols-2 gap-2 border-y py-3 text-center", line)}>
        {([["sun", x.sun], ["venus", x.venus]] as const).map(([k, s]) => (
          <div key={k}><dt className={cn("text-[11px] tracking-[0.16em] uppercase", soft)}>{t(k)}</dt><dd className="mt-1 flex items-center justify-center gap-1.5 text-sm"><Icon name={ZODIAC_ICONS[s]} className="h-4 w-4 text-gold" /> {signs[s]}</dd></div>
        ))}
      </dl>
      <p className={cn("mt-4 text-[15px] leading-relaxed", soft)}>{x.style}</p>
      {link && <Link href={`/venus/${x.venus}`} className="mt-auto pt-5 text-[11px] tracking-[0.16em] uppercase hover:text-gold">{t("yours")} →</Link>}
    </article>
  );
}

/** The two icons of a Venus sign: on the sign's page (`sign`) and in the Journal (`journal`: today's Venus). */
export async function StyleIconsBlock({ sign, journal, allOn, className }: { sign: Sign; journal?: boolean; allOn: boolean; className?: string }) {
  const [t, { signsIn }] = await Promise.all([getTranslations("Icons"), signNames()]);
  const two = styleIcons(t.raw("list")).filter((x) => x.venus === sign);
  if (!two.length) return null;
  const name = signsIn[sign] ?? sign;
  return (
    <section id="icons" className={cn("mx-auto max-w-[1440px] scroll-mt-32 hov-x", className)}>
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div className="max-w-2xl">
          <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{t("signKicker")}</p>
          <h2 className="mt-3 font-display text-[clamp(1.9rem,4vw,3.2rem)] leading-[1.02]">{journal ? t("journalTitle") : t("signTitle", { sign: name })}</h2>
          <p className="mt-3 text-[15px] leading-relaxed text-muted">{journal ? t("journalLead", { sign: name }) : t("signLead")}</p>
        </div>
        {allOn && <Link href="/astrology/icons" className="inline-flex min-h-11 items-center rounded-full border border-hairline px-5 text-[11px] tracking-[0.16em] uppercase hover:border-gold hover:text-gold">{t("all")} →</Link>}
      </div>
      <ul className="mt-8 grid gap-4 md:grid-cols-2">
        {two.map((x) => <li key={x.k}><TiltCard className="h-full"><StyleIconCard x={x} link={!!journal} /></TiltCard></li>)}
      </ul>
    </section>
  );
}
