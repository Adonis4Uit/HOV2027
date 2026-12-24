import { getLocale, getTranslations } from "next-intl/server";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { linkOn } from "@/lib/places";
import { linkAllowed } from "@/lib/sections";
import { getSettings } from "@/lib/settings";
import { VENUS_GROUPS } from "@/lib/venus-world";

/** The index of everything about Venus (lib/venus-world.ts), by groups: open columns on the computer, folds on the phone. What is switched off does not show. */
export async function VenusWorld({ className }: { className?: string }) {
  const [t, s, loc] = await Promise.all([getTranslations("VenusWorld"), getSettings(), getLocale()]), L = (["pl", "en", "it"].includes(loc) ? loc : "en") as "pl" | "en" | "it";
  const groups = VENUS_GROUPS.map((g) => ({ ...g, items: g.items.filter((x) => (s.shopEnabled || !x.shopOnly) && linkAllowed(x.href, s.sections) && linkOn(x.href, s)) })).filter((g) => g.items.length);
  if (!groups.length) return null;
  const list = (g: (typeof groups)[number]) => <ul>{g.items.map((x) => <li key={x.href}><Link href={x.href} className="group/w flex min-h-12 items-center gap-3 border-t border-hairline py-2 text-[16px] leading-snug transition-colors hover:text-gold"><Icon name={x.icon} className="h-[18px] w-[18px] shrink-0 text-gold" /><span className="min-w-0 flex-1">{x.label[L]}</span><Icon name="arrow" className="h-3.5 w-3.5 shrink-0 opacity-40 transition-transform group-hover/w:translate-x-1" /></Link></li>)}</ul>;
  return (
    <section id="world" className={className}>
      <h2 className="font-display text-[clamp(2.3rem,6vw,4.4rem)] leading-[0.96]">{t("title")}</h2>
      <p className="mt-4 max-w-2xl text-[16px] leading-relaxed text-muted">{t("lead")}</p>
      <div className="mt-8 lg:hidden">
        {groups.map((g, i) => (
          <details key={g.id} open={i === 0} className="group border-t border-hairline last:border-b">
            <summary className="flex min-h-[72px] cursor-pointer list-none items-center gap-4 py-3 [&::-webkit-details-marker]:hidden"><Icon name={g.icon} className="h-7 w-7 shrink-0 text-gold" /><span className="min-w-0 flex-1"><span className="block font-display text-[26px] leading-tight">{g.label[L]}</span><span className="mt-0.5 block text-[14px] leading-snug text-muted">{g.lead[L]}</span></span><span aria-hidden className="text-gold transition-transform group-open:rotate-180">⌄</span></summary>
            <div className="pb-5 pl-11">{list(g)}</div>
          </details>
        ))}
      </div>
      <div className="mt-10 hidden gap-x-10 gap-y-12 lg:grid lg:grid-cols-2 xl:grid-cols-4">
        {groups.map((g) => <div key={g.id} className="min-w-0"><h3 className="flex items-center gap-3 font-display text-[28px] leading-tight"><Icon name={g.icon} className="h-7 w-7 shrink-0 text-gold" />{g.label[L]}</h3><p className="mt-2 mb-4 min-h-[2.8em] text-[14.5px] leading-snug text-muted">{g.lead[L]}</p>{list(g)}</div>)}
      </div>
    </section>
  );
}
