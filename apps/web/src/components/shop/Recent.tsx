"use client";
import { Price } from "@/components/shop/Price";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Link } from "@/i18n/navigation";
import { usePieceNames } from "@/lib/piece-names";

type Seen = { slug: string; title: string; image: string | null; price: string; pln?: number; eur?: number; at: number; lang?: string };
/** Not «hov.seen»: the visit counter keeps the day there and the two used to erase each other (24/12). */
const KEY = "hov.recent";

/** Remembers a piece as seen (this browser only). */
export function TrackView({ item }: { item: Omit<Seen, "at" | "lang"> }) {
  const lang = useLocale();
  useEffect(() => {
    try {
      const list = (JSON.parse(localStorage.getItem(KEY) ?? "[]") as Seen[]).filter((x) => x.slug !== item.slug);
      localStorage.setItem(KEY, JSON.stringify([{ ...item, at: Date.now(), lang }, ...list].slice(0, 12)));
    } catch { /* storage blocked */ }
  }, [item, lang]);
  return null;
}
/** The pieces with their names in the language of the page. */
function useNamed(list: Seen[]): Seen[] {
  const lang = useLocale(), names = usePieceNames(list.some((x) => x.lang !== lang));
  return names ? list.map((x) => (names[x.slug] ? { ...x, title: names[x.slug]![0] } : x)) : list;
}

/** The pieces you looked at lately, as a sideways strip. */
export function RecentlyViewed({ exclude, className }: { exclude?: string; className?: string }) {
  const t = useTranslations("Recent");
  const [saved, setList] = useState<Seen[]>([]), list = useNamed(saved);
  useEffect(() => {
    try {
      setList((JSON.parse(localStorage.getItem(KEY) ?? "[]") as Seen[]).filter((x) => x.slug !== exclude));
    } catch { /* storage blocked */ }
  }, [exclude]);
  if (!list.length) return null;
  return (
    <section className={className}>
      <div className="flex items-end justify-between gap-4">
        <h2 className="font-display text-[clamp(1.8rem,3.5vw,2.8rem)] leading-none">{t("title")}</h2>
        <button type="button" onClick={() => { try { localStorage.removeItem(KEY); } catch { /* */ } setList([]); }} className="text-[10px] tracking-[0.22em] text-muted uppercase hover:text-ink">{t("clear")}</button>
      </div>
      <ul className="hov-noscrollbar hov-bleed hov-x mt-8 flex snap-x scroll-px-6 gap-4 overflow-x-auto pb-2">
        {list.map((p) => (
          <li key={p.slug} className="w-40 shrink-0 snap-start md:w-48">
            <Link href={`/shop/${p.slug}`} className="group block">
              <span className="relative block aspect-[3/4] overflow-hidden bg-surface">
                {p.image && <Image src={p.image} alt="" fill sizes="192px" className="object-cover transition-transform duration-700 group-hover:scale-105" />}
              </span>
              <span className="mt-2 block truncate text-sm">{p.title}</span>
              <span className="block font-mono text-xs text-muted">{p.pln && p.eur ? <Price pln={p.pln} eur={p.eur} /> : p.price}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** A small grid of the last pieces seen, for empty states (bag, wishlist). */
export function RecentMini({ max = 4, className }: { max?: number; className?: string }) {
  const t = useTranslations("Recent");
  const [saved, setList] = useState<Seen[]>([]), list = useNamed(saved);
  useEffect(() => {
    try {
      setList((JSON.parse(localStorage.getItem(KEY) ?? "[]") as Seen[]).slice(0, max));
    } catch { /* storage blocked */ }
  }, [max]);
  if (!list.length) return null;
  return (
    <div className={className}>
      <p className="text-[10px] tracking-[0.28em] text-muted uppercase">{t("title")}</p>
      <ul className="mt-4 grid grid-cols-4 gap-2">
        {list.map((p) => (
          <li key={p.slug}>
            <Link href={`/shop/${p.slug}`} className="group block" title={p.title}>
              <span className="relative block aspect-[3/4] overflow-hidden rounded-md bg-surface">
                {p.image && <Image src={p.image} alt={p.title} fill sizes="96px" className="object-cover transition-transform duration-700 group-hover:scale-105" />}
              </span>
              <span className="mt-1 block truncate font-mono text-[10px] text-muted">{p.pln && p.eur ? <Price pln={p.pln} eur={p.eur} /> : p.price}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
