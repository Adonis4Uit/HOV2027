"use client";
import { useTranslations } from "next-intl";
import { useAuth } from "@/components/auth/AuthProvider";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { Link } from "@/i18n/navigation";
import { ELEMENT_OF, type Sign } from "@hov/astro/zodiac";
import { PALETTES } from "@/lib/style";

/** On a piece: tells the signed-in visitor how it meets their own Venus (main sign, also, or elsewhere). */
export function MyVenusMatch({ venus, signsIn }: { venus: string[]; signsIn: Record<string, string> }) {
  const t = useTranslations("Shop");
  const { profile } = useAuth();
  const mine = profile?.venus_sign as Sign | null | undefined;
  if (!mine) return null;
  const rank = venus[0] === mine ? 1 : venus.includes(mine) ? 2 : venus.some((s) => ELEMENT_OF[s as Sign] === ELEMENT_OF[mine]) ? 3 : 0;
  if (!rank)
    return (
      <Link href="/shop?sort=mine" className="hov-rise mt-6 inline-flex items-center gap-2 text-[11px] tracking-[0.2em] text-muted uppercase hover:text-gold">
        <SignGlyph sign={mine} className="h-4 w-4 text-gold" /> {t("matchElsewhere", { sign: signsIn[mine] ?? mine })} →
      </Link>
    );
  return (
    <div className="hov-rise relative mt-6 flex items-center gap-4 overflow-hidden border border-gold/50 bg-gold/[0.07] px-5 py-4">
      <span aria-hidden className="pointer-events-none absolute inset-0 -translate-x-full animate-[hov-shine_3.5s_ease-in-out_1s_infinite] bg-gradient-to-r from-transparent via-white/30 to-transparent" />
      <SignGlyph sign={mine} className="h-9 w-9 shrink-0 text-gold" />
      <p className="relative text-sm leading-snug">
        <span className="block text-[10px] tracking-[0.24em] text-gold uppercase">✦ {t("forYou")}</span>
        {t(rank === 1 ? "matchMain" : rank === 2 ? "matchAlso" : "matchElement", { sign: signsIn[mine] ?? mine })}
        <span className="mt-2 flex items-center gap-1.5" title={t("matchPalette")}>
          <span className="sr-only">{t("matchPalette")}</span>
          {PALETTES[mine].map((c) => <span key={c} aria-hidden className="h-4 w-4 rounded-full ring-1 ring-black/10 dark:ring-white/15" style={{ background: c }} />)}
          <span className="ml-1 text-[10px] tracking-[0.16em] text-muted uppercase">{t("matchPalette")}</span>
        </span>
      </p>
    </div>
  );
}
