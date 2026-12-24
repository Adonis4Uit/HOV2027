"use client";
import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { useFeature } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import { useItems } from "@/lib/my-items";
import type { PathView } from "@/lib/reading-paths";
import { PathRoom, STORY } from "./PathRoom";

/** At the end of a story that belongs to a path: it is marked as read when she gets here, and the next one is one tap away. */
export function PathStrip({ paths, slug }: { paths: PathView[]; slug: string }) {
  const t = useTranslations("ReadingPaths"), on = useFeature("readingPaths"), box = useRef<HTMLElement>(null), { items, put } = useItems<Record<string, never>>(STORY), had = !!items?.some((x) => x.ref === slug), ready = !!items;
  useEffect(() => {
    const el = box.current; if (!el || !on || !ready || had) return;
    const o = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { o.disconnect(); void put(slug, {}); } }, { rootMargin: "0px 0px -20% 0px" });
    o.observe(el); return () => o.disconnect();
  }, [on, ready, had, put, slug]);
  if (!on || !paths.length) return null;
  return (
    <aside ref={box} aria-label={t("title")} className="mx-auto mt-20 max-w-[1200px] hov-x">
      <PathRoom paths={paths} now={slug} />
      <p className="-mt-4 text-center"><Link href="/journal/paths" className="inline-flex min-h-11 items-center text-[16px] underline decoration-[#C9A46A] underline-offset-[6px]">{t("all")}</Link></p>
    </aside>
  );
}
