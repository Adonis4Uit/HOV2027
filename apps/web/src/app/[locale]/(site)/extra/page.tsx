import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Icon, type IconName } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { getSettings } from "@/lib/settings";
import { getUiMedia } from "@/lib/site-media";

export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Extra" });
  return { title: t("title"), description: t("lead") };
}

/** Extra: the house's special tools in one place (3D fitting room, scanners, the HOV APP, calculators). */
export default async function ExtraPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, tl, s, ui] = await Promise.all([getTranslations("Extra"), getTranslations("Lab.cards"), getSettings(), getUiMedia()]);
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
  ];
  const cards = list.filter((c) => c.show);
  // Venus Lab: the house's styling experiments, each with its own switch in Admin › Venus Lab.
  const lab = s.lab;
  const labList: { key: "wardrobe" | "today" | "datenight" | "hunt" | "tradein" | "club" | "certificate"; href: string; show: boolean }[] = [
    { key: "wardrobe", href: "/wardrobe", show: lab.wheel || lab.tension || lab.decans || lab.scent || lab.palette || lab.sound || lab.light || lab.story },
    { key: "today", href: "/today", show: lab.today },
    { key: "datenight", href: "/date-night", show: lab.datenight },
    { key: "hunt", href: "/hunt", show: lab.hunt },
    { key: "tradein", href: "/trade-in", show: lab.tradein },
    { key: "club", href: "/account/club", show: lab.club },
    { key: "certificate", href: "/account/certificates", show: lab.certificate },
  ];
  const labCards = labList.filter((c) => c.show);
  return (
    <div className="mx-auto max-w-[1440px] px-4 pt-10 pb-24 sm:px-6 md:pt-16">
      <header className="relative overflow-hidden rounded-[28px] bg-[#170b16] px-7 py-14 text-[#F3ECE0] sm:px-14 sm:py-20">
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(120%_90%_at_85%_10%,#5b1f47_0%,transparent_55%),radial-gradient(90%_80%_at_5%_100%,#6E1F2B_0%,transparent_60%)]" />
        <div aria-hidden className="absolute -right-6 -bottom-24 font-display text-[22rem] leading-none text-[#C6A15B]/10 select-none">+</div>
        <div className="relative max-w-2xl">
          <p className="text-[10px] tracking-[0.34em] text-[#C6A15B] uppercase">{t("kicker")}</p>
          <h1 className="mt-4 font-display text-[clamp(2.6rem,7vw,5rem)] leading-[0.98]">{t("title")}</h1>
          <p className="mt-5 text-[15px] leading-relaxed text-[#F3ECE0]/75">{t("lead")}</p>
        </div>
      </header>
      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c, i) => (
          <li key={c.key} className={c.big ? "sm:col-span-2" : undefined} style={{ animation: `hov-card .7s ${i * 70}ms both` }}>
            <Link href={c.href} className="group relative flex h-full min-h-52 flex-col justify-between overflow-hidden rounded-[24px] border border-hairline bg-surface/70 p-7 transition-[transform,box-shadow,border-color] duration-500 hover:-translate-y-1 hover:border-gold/60 hover:shadow-[0_30px_60px_-40px_rgba(0,0,0,.5)]">
              <span className="flex h-12 w-12 items-center justify-center rounded-full border border-gold/50 text-gold transition-transform duration-500 group-hover:scale-110"><Icon name={c.icon} className="h-5 w-5" /></span>
              <span>
                <span className="block text-[10px] tracking-[0.28em] text-gold uppercase">{t(`${c.key}.kicker`)}</span>
                <span className="mt-2 block font-display text-3xl leading-tight">{t(`${c.key}.title`)}</span>
                <span className="mt-2 block text-sm leading-relaxed text-muted">{t(`${c.key}.text`)}</span>
                <span className="mt-4 inline-flex items-center gap-2 text-[10px] tracking-[0.24em] uppercase">{t("open")} <Icon name="arrow" className="h-3.5 w-3.5 transition-transform duration-500 group-hover:translate-x-1" /></span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {labCards.length > 0 && (
        <section className="mt-16">
          <p className="text-[10px] tracking-[0.34em] text-gold uppercase">{tl("kicker")}</p>
          <h2 className="mt-3 font-display text-[clamp(2rem,5vw,3.6rem)] leading-[0.98]">{tl("title")}</h2>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {labCards.map((c, i) => (
              <li key={c.key} className={i === 0 ? "sm:col-span-2 lg:col-span-2" : undefined} style={{ animation: `hov-card .7s ${i * 70}ms both` }}>
                <Link href={c.href} className="group relative flex h-full min-h-64 flex-col justify-end overflow-hidden rounded-[24px] bg-[#120d16] p-7 text-[#F3ECE0]">
                  {ui[`lab.${c.key}`] && <Image src={ui[`lab.${c.key}`]!} alt="" fill sizes="(min-width:1024px) 40vw, 100vw" className="object-cover opacity-70 transition duration-[1.2s] group-hover:scale-105 group-hover:opacity-90" />}
                  <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#0c0910] via-[#0c0910]/55 to-transparent" />
                  <span className="relative">
                    <span className="block font-display text-3xl leading-tight">{tl(`${c.key}.title`)}</span>
                    <span className="mt-2 block max-w-md text-sm leading-relaxed text-white/75">{tl(`${c.key}.text`)}</span>
                    <span className="mt-4 inline-flex items-center gap-2 text-[10px] tracking-[0.24em] text-[#C6A15B] uppercase">{tl("open")} <Icon name="arrow" className="h-3.5 w-3.5 transition-transform duration-500 group-hover:translate-x-1" /></span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
