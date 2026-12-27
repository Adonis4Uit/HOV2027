import { pageMeta } from "@/lib/page-meta";
import { Trail } from "@/components/ui/Trail";
import { LabStrip } from "@/components/lab/LabStrip";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Icon, type IconName } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { getSettings } from "@/lib/settings";
import { getUiMedia } from "@/lib/site-media";

export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Extra" });
  return pageMeta(`${t("title").replace(/\.$/, "")} · House of Venus`, t("lead"), locale);
}

/** Extra: the house's special tools in one place (3D fitting room, scanners, the HOV APP, calculators). */
export default async function ExtraPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, tn, tl, s, ui] = await Promise.all([getTranslations("Extra"), getTranslations("Nav"), getTranslations("Lab.cards"), getSettings(), getUiMedia()]);
  const on = (k: keyof typeof s.sections) => s.sections[k] !== false;
  type Card = { key: string; href: string; icon: IconName; show: boolean; big?: boolean };
  const list: Card[] = [
    { key: "fitting", href: "/fitting", icon: "atelier", show: on("fitting"), big: true },
    { key: "wardrobe", href: "/scanner", icon: "search", show: on("scanner") },
    { key: "self", href: "/hovapp/self", icon: "eye", show: true },
    { key: "app", href: "/hovapp", icon: "venus", show: true, big: true },
    { key: "calculator", href: "/calculator", icon: "calculator", show: on("calculator") },
    { key: "numerology", href: "/numerology", icon: "numerology", show: on("numerology") },
    { key: "tarot", href: "/tarot", icon: "tarot", show: on("tarot") },
    { key: "salon", href: "/salon", icon: "users", show: on("community") },
    { key: "zine", href: "/zine", icon: "journal", show: on("zine") },
    { key: "help", href: "/help", icon: "reading", show: on("help") },
    { key: "auctions", href: "/auctions", icon: "star", show: s.features.auction },
    { key: "looks", href: "/looks", icon: "users", show: s.features.lookOfWeek || s.features.challenges },
    { key: "care", href: "/care", icon: "atelier", show: s.features.careGuide },
    { key: "birthday", href: "/birthday", icon: "gift", show: s.features.birthdaySurprise },
  ];
  if (s.clientNews.on) list.push({ key: "news", href: "/whats-new", icon: "star", show: true });
  const cards = list.filter((c) => c.show);
  // «With pictures» theme (Admin › Extra › Settings): each tile's picture (Admin › Images › Extra page) appears from the
  // middle of the tile, fading in from left to right; «classic» keeps the plain tiles.
  const pics = s.extras.theme === "images";
  const FADE = "linear-gradient(to right, transparent 0%, rgba(0,0,0,.35) 22%, rgba(0,0,0,.85) 50%, #000 70%)";
  return (
    <div className="mx-auto max-w-[1440px] hov-x pt-6 pb-24 md:pt-8">
      <Trail to={[{ href: "/", label: tn("home") }]} label={tn("back")} className="mb-5" />
      <header className="relative overflow-hidden rounded-[28px] bg-[#170b16] px-7 py-14 text-[#F3ECE0] sm:px-14 sm:py-20">
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(120%_90%_at_85%_10%,#5b1f47_0%,transparent_55%),radial-gradient(90%_80%_at_5%_100%,#6E1F2B_0%,transparent_60%)]" />
        {s.features.headPics !== false && ui["open.extra"] ? <div aria-hidden className="hov-head-pic absolute inset-0 opacity-45 [mask-image:none] sm:left-auto sm:w-[58%] sm:opacity-100 sm:[mask-image:linear-gradient(90deg,transparent,#000_46%)]"><Image src={ui["open.extra"]} alt="" fill priority sizes="(min-width: 640px) 58vw, 100vw" className="hov-desk-zoom object-cover object-[80%_50%]" /></div> : <div aria-hidden className="absolute -right-6 -bottom-24 font-display text-[22rem] leading-none text-[#C6A15B]/10 select-none">+</div>}
        <div className="relative max-w-2xl md:max-w-[54%]">
          <p className="text-[11px] tracking-[0.27em] text-[#C6A15B] uppercase">{t("kicker")}</p>
          <h1 className="mt-4 font-display hov-h1">{t("title")}</h1>
          <p className="mt-5 text-[15px] leading-relaxed text-[#F3ECE0]/75">{t("lead")}</p>
        </div>
      </header>
      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c, i) => (
          <li key={c.key} className={c.big ? "sm:col-span-2" : undefined} style={{ animation: `hov-card .7s ${i * 70}ms both` }}>
            <Link href={c.href} className="group relative flex h-full min-h-48 flex-col justify-between gap-5 overflow-hidden rounded-[24px] border border-hairline bg-surface/70 p-5 transition-[transform,box-shadow,border-color] duration-500 sm:min-h-52 sm:p-7 hover:-translate-y-1 hover:border-gold/60 hover:shadow-[0_30px_60px_-40px_rgba(0,0,0,.5)]">
              {pics && ui[`extra.${c.key}`] && (
                <span aria-hidden className="pointer-events-none absolute inset-y-0 right-0" style={{ left: `${Math.max(0, s.extras.picStart - 14)}%`, maskImage: FADE, WebkitMaskImage: FADE }}>
                  <Image src={ui[`extra.${c.key}`]!} alt="" fill sizes="(min-width: 1024px) 30vw, 70vw" className="object-cover transition-transform duration-[1600ms] ease-[var(--hov-ease)] group-hover:scale-105" />
                </span>
              )}
              {/* The veil: the tile colour behind the text, fading out where the picture is fully visible. */}
              {pics && s.extras.picVeil && ui[`extra.${c.key}`] && (
                <span aria-hidden className="pointer-events-none absolute inset-0" style={{ background: `linear-gradient(to right, color-mix(in srgb, var(--color-surface) 78%, transparent) 0%, color-mix(in srgb, var(--color-surface) 72%, transparent) ${s.extras.picStart - 6}%, transparent ${s.extras.picStart + 18}%)` }} />
              )}
              <span className="relative flex h-11 w-11 items-center justify-center rounded-full border border-gold/50 bg-surface/60 text-gold backdrop-blur-sm transition-transform duration-500 group-hover:scale-110"><Icon name={c.icon} className="h-5 w-5" /></span>
              <span className="relative" style={pics ? { maxWidth: `calc(${s.extras.picStart}% + 1rem)` } : undefined}>
                <span className="block text-[11px] tracking-[0.22em] text-gold uppercase">{t(`${c.key}.kicker`)}</span>
                <span className="mt-2 block font-display text-2xl leading-tight sm:text-3xl">{t(`${c.key}.title`)}</span>
                <span className="mt-2 block text-sm leading-relaxed text-muted">{t(`${c.key}.text`)}</span>
                <span className="mt-4 inline-flex items-center gap-2 text-[11px] tracking-[0.19em] uppercase">{t("open")} <Icon name="arrow" className="h-3.5 w-3.5 transition-transform duration-500 group-hover:translate-x-1" /></span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <LabStrip className="hov-bleed mt-16" more={false} />
    </div>
  );
}
