"use client";
import Image from "next/image";
import type { Sign } from "@hov/astro/zodiac";
import { useTranslations } from "next-intl";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { useSiteUi } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import type { Signs } from "@/lib/community";

/** Sun, Moon, Venus, Ascendant: each a planet medallion with the sign's emblem; Venus first and larger. */
export function SkyRow({ signs, tone = "light", calcHref }: { signs: Signs; tone?: "light" | "dark"; calcHref?: string }) {
  const t = useTranslations("Salon");
  const ts = useTranslations("Signs");
  const { media } = useSiteUi();
  const items = ([
    ["venus", signs.venus, "planet.venus"],
    ["sun", signs.sun, "planet.sun"],
    ["moon", signs.moon, "planet.moon"],
    ["asc", signs.ascendant, "planet.ascendant"],
  ] as const).filter(([, s]) => !!s);
  if (!items.length)
    return calcHref ? (
      <Link href={calcHref} className={cn("inline-flex h-10 items-center gap-2 rounded-full border px-4 text-[11px] tracking-[0.18em] uppercase", tone === "dark" ? "border-[#EDE6DA]/30 hover:border-[#C9A46A] hover:text-[#C9A46A]" : "border-hairline hover:border-gold")}>✦ {t("calc")}</Link>
    ) : null;
  return (
    <ul className="flex flex-wrap gap-2.5">
      {items.map(([k, s, planet], i) => (
        <li key={k} className={cn("group flex items-center gap-2.5 rounded-full py-1.5 pr-4 pl-1.5 transition-colors", tone === "dark" ? "bg-[#EDE6DA]/[0.07] ring-1 ring-[#EDE6DA]/15 hover:ring-[#C9A46A]/60" : "bg-surface ring-1 ring-hairline hover:ring-gold/60", i === 0 && "ring-[#C9A46A]/60")} style={{ animation: `hov-pop .5s ${i * 90}ms both` }}>
          <span className="relative h-9 w-9 shrink-0">
            {media?.[planet] ? <Image src={media[planet]!} alt="" fill sizes="36px" className="object-contain transition-transform duration-700 group-hover:rotate-12" /> : null}
          </span>
          <span className="leading-tight">
            <span className={cn("block text-[11px] tracking-[0.12em] uppercase", tone === "dark" ? "text-[#C9A46A]" : "text-gold")}>{t(k)}</span>
            <span className="flex items-center gap-1.5 font-display text-lg">
              <SignGlyph sign={s as Sign} className="h-4 w-4 opacity-80" />
              {ts(s as Sign)}
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}
