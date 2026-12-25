"use client";
import { useTranslations } from "next-intl";
import { useFeature } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";

/** A small door to the «Which Venus are you?» quiz (only when the quiz is on). */
export function VenusQuizTeaser({ className }: { className?: string }) {
  const t = useTranslations("VenusQuiz");
  const on = useFeature("quiz");
  if (!on) return null;
  return (
    <Link href="/venus-quiz" className={cn("group relative flex items-center gap-5 overflow-hidden rounded-3xl bg-[#0C0B0D] p-6 text-[#EDE6DA] transition hover:-translate-y-0.5 md:p-8", className)}>
      <span aria-hidden className="absolute inset-0 bg-[radial-gradient(circle_at_15%_50%,rgba(122,46,82,.55),transparent_60%)]" />
      <span className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-[#C9A46A]/60 font-display text-3xl text-[#C9A46A] transition-transform duration-500 group-hover:rotate-12">?</span>
      <span className="relative min-w-0 flex-1">
        <span className="block text-[11px] tracking-[0.24em] text-[#C9A46A] uppercase">{t("kicker")}</span>
        <span className="mt-1 block font-display text-[clamp(1.6rem,3vw,2.4rem)] leading-tight">{t("title")}</span>
      </span>
      <span aria-hidden className="relative shrink-0 text-2xl transition-transform group-hover:translate-x-1">→</span>
    </Link>
  );
}
