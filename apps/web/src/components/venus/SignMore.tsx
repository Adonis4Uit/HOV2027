"use client";
import type { Sign } from "@hov/astro/zodiac";
import { useTranslations } from "next-intl";
import { Icon, type IconName } from "@/components/icons/Icon";
import { useFeature, useSiteUi } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";

/**
 * Under the passport: the rituals of your Venus and doors that open the right spot of the page of your sign (stone, icons, affinity,
 * pieces…), never just its top (owner's request 22/12).
 */
export function SignMore({ sign, className, shop }: { sign: Sign; className?: string; shop?: boolean }) {
  const t = useTranslations("Traits");
  const tsp = useTranslations("SignPage");
  const tr = useTranslations("SignRitual");
  const tIn = useTranslations("SignsIn");
  const ts = useTranslations("Scenes");
  const { sections } = useSiteUi();
  const gem = useFeature("signGem"), icons = useFeature("iconsVenus");
  const rituals = (["love", "beauty", "scent", "stone", "focus"] as const).map((k) => [k, tsp(k), tr(`${sign}.${k}`)] as const);
  const at = (h: string) => `/venus/${sign}#${h}`;
  const doors: [string, string, IconName, boolean][] = [
    [at("wardrobe"), tsp("nav.wardrobe"), "atelier", true],
    [at("gem"), ts("gem.kicker"), "star", gem],
    [at("icons"), tsp("icons"), "eye", icons],
    [at("affinity"), tsp("nav.affinity"), "heart", true],
    [at("oracle"), tsp("nav.oracle"), "tarot", true],
    [shop ? at("pieces") : `/shop?venus=${sign}`, t("shop"), "shop", !!shop],
  ];
  if (sections?.venus === false) return null;
  return (
    <section className={className}>
      <h2 className="font-display text-[clamp(2rem,4vw,3.4rem)] leading-none">{t("more")}</h2>
      <dl className="mt-8 grid grid-cols-1 gap-px overflow-hidden border border-hairline bg-hairline sm:grid-cols-2 lg:grid-cols-5">
        {rituals.map(([k, title, text]) => <div key={k} className="bg-bg p-6"><dt className="text-sm text-gold">{title}</dt><dd className="mt-2 font-display text-lg leading-snug">{text}</dd></div>)}
      </dl>
      <p className="mt-8 text-sm text-muted">{t("moreLead")}</p>
      <ul className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        {doors.filter((d) => d[3]).map(([href, label, icon]) => (
          <li key={href}><Link href={href} className="group flex h-full min-h-24 flex-col justify-between gap-3 rounded-[14px] border border-hairline p-4 transition-colors hover:border-gold"><Icon name={icon} className="h-5 w-5 text-gold" /><span className="font-display text-lg leading-tight">{label}</span></Link></li>
        ))}
      </ul>
      <Link href={`/venus/${sign}`} className="mt-6 inline-flex min-h-12 items-center gap-3 rounded-full bg-ink px-6 text-sm text-bg hover:bg-plum">{t("full", { sign: tIn(sign) })} →</Link>
    </section>
  );
}
