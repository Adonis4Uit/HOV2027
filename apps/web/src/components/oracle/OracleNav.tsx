import { getTranslations } from "next-intl/server";
import { NavIcon } from "@/components/icons/NavIcon";
import type { IconName } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { linkAllowed } from "@/lib/sections";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

/** The astrology and oracle tools, in the order a visitor discovers them. Shared by the menu groups and the strip. */
export const ORACLE_TOOLS: { href: string; key: string; icon: IconName }[] = [
  { href: "/astrology", key: "astrology", icon: "star" },
  { href: "/astrology/chart", key: "birthChart", icon: "star" },
  { href: "/astrology/chart/couture", key: "chartCouture", icon: "venus" },
  { href: "/horoscope", key: "horoscope", icon: "moon" },
  { href: "/astrology/planets", key: "planets", icon: "sun" },
  { href: "/astrology/houses", key: "houses", icon: "globe" },
  { href: "/astrology/calendar", key: "bestDays", icon: "star" },
  { href: "/venus", key: "venus", icon: "venus" },
  { href: "/calculator", key: "calculator", icon: "calculator" },
  { href: "/calculators", key: "calculators", icon: "calculator" },
  { href: "/matrix", key: "matrix", icon: "matrix" },
  { href: "/matrix/couture", key: "matrixCouture", icon: "matrix" },
  { href: "/matrix/energy", key: "energies", icon: "matrix" },
  { href: "/numerology", key: "numerology", icon: "numerology" },
  { href: "/numerology/couture", key: "numbersCouture", icon: "numerology" },
  { href: "/numbers", key: "numbers", icon: "search" },
  { href: "/tarot", key: "tarot", icon: "tarot" },
  { href: "/tarot/couture", key: "couture", icon: "tarot" },
  { href: "/tarot/library", key: "tarotLibrary", icon: "journal" },
  { href: "/readings", key: "readings", icon: "reading" },
  { href: "/reports", key: "reports", icon: "journal" },
];

/**
 * A strip of all the oracle tools at the top of each astrology page, so calculators, energies, number meanings and
 * the rest are one tap away without opening the menu (Admin › Features › «oracleNav»).
 */
export async function OracleNav({ current, className, dark = false }: { current: string; className?: string; dark?: boolean }) {
  const s = await getSettings();
  if (s.features.oracleNav === false) return null;
  const t = await getTranslations("Nav");
  // The Venus Plus / Venus Lab switches hide their pages here too.
  const off = new Set([!s.lab.horoscope && "/horoscope", !s.plus.tools.planets && "/astrology/planets", !s.plus.tools.houses && "/astrology/houses", !s.plus.tools.calendar && "/astrology/calendar"].filter(Boolean) as string[]);
  const tools = ORACLE_TOOLS.filter((x) => linkAllowed(x.href, s.sections) && pageOn(x.href, s.features, s.placeOff) && !off.has(x.href));
  return (
    <nav aria-label={t("oracleTools")} className={cn("border-b", dark ? "border-white/10 bg-[#0C0B0D] text-[#EDE6DA]" : "border-hairline bg-bg", className)}>
      <div data-hscroll className="hov-noscrollbar mx-auto flex max-w-[1440px] gap-2 overflow-x-auto hov-x py-3">
        <span className={cn("flex shrink-0 items-center pr-2 font-mono text-[11px] tracking-[0.18em] uppercase", dark ? "text-[#EDE6DA]/55" : "text-muted")}>{t("oracleTools")}</span>
        {tools.map((x) => {
          const on = x.href === current;
          return (
            <Link
              key={x.href}
              href={x.href}
              aria-current={on ? "page" : undefined}
              className={cn(
                "flex min-h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-[10.5px] tracking-[0.16em] whitespace-nowrap uppercase transition-colors",
                on ? "border-gold bg-gold/15 text-gold" : dark ? "border-white/15 hover:border-gold" : "border-hairline hover:border-gold",
              )}
            >
              <NavIcon name={x.icon} className="h-3.5 w-3.5 shrink-0 text-gold" />
              {t(x.key as "astrology")}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
