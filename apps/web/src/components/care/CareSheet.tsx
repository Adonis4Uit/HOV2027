"use client";
// D7 (switch «careIncluded»): how to look after this cloth: washing, drying, ironing, keeping, small repairs. On the page of a piece and, for who bought it,
// in the wardrobe, where the piece arrives by itself when the order is delivered (closet_from_order, b39).
import { useTranslations } from "next-intl";
import { useFeature } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import type { Fabric } from "@/lib/fabrics";

const ROWS = ["wash", "dry", "press", "store", "fix"] as const;
export function CareSheet({ fabric, closet, fold, className }: { fabric: Fabric; /** Inside the wardrobe: no invitation to it. */ closet?: boolean; fold?: boolean; className?: string }) {
  const t = useTranslations("CareSheet"), c = useTranslations("Extras.care"), on = useFeature("careIncluded");
  if (!on) return null;
  const list = <dl className={cn(closet ? "mt-3 space-y-4" : "mt-6 grid gap-x-10 gap-y-6 sm:grid-cols-2")}>{ROWS.map((r) => <div key={r}><dt className="text-[15px] font-medium">{c(`row.${r}`)}</dt><dd className="mt-1 text-[16px] leading-relaxed opacity-80">{c(`f.${fabric}.${r}`)}</dd></div>)}</dl>;
  if (fold) return <details className={cn("group", className)}><summary className="inline-flex min-h-11 cursor-pointer list-none items-center text-[15.5px] underline decoration-[#C9A46A] underline-offset-[6px] [&::-webkit-details-marker]:hidden">{t("open")}</summary>{list}</details>;
  return (
    <section aria-label={t("title")} className={className}>
      <h2 className="font-display text-[clamp(1.8rem,3.4vw,2.6rem)] leading-[1.02]">{t("title")}</h2>
      <p className="mt-3 max-w-xl text-[17px] leading-relaxed">{c(`f.${fabric}.name`)}. {c(`f.${fabric}.lead`)}</p>
      {list}
      <p className="mt-6 flex flex-wrap items-center gap-x-7 gap-y-1 text-[16px]"><span className="opacity-75">{t("keep")}</span><Link href="/care" className="inline-flex min-h-11 items-center underline decoration-[#C9A46A] underline-offset-[6px]">{t("all")}</Link><Link href="/care/stains" className="inline-flex min-h-11 items-center underline decoration-[#C9A46A] underline-offset-[6px]">{t("stains")}</Link></p>
    </section>
  );
}
