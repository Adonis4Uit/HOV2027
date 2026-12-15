"use client";
import { useTranslations } from "next-intl";
import { useAuth } from "@/components/auth/AuthProvider";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { Link } from "@/i18n/navigation";
import type { Sign } from "@hov/astro/zodiac";

/** On a piece: tells the signed-in visitor how it meets their own Venus (main sign, also, or elsewhere). */
export function MyVenusMatch({ venus, signsIn }: { venus: string[]; signsIn: Record<string, string> }) {
  const t = useTranslations("Shop");
  const { profile } = useAuth();
  const mine = profile?.venus_sign as Sign | null | undefined;
  if (!mine) return null;
  const rank = venus[0] === mine ? 1 : venus.includes(mine) ? 2 : 0;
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
        {t(rank === 1 ? "matchMain" : "matchAlso", { sign: signsIn[mine] ?? mine })}
      </p>
    </div>
  );
}
