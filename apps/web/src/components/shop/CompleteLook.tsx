"use client";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { Icon } from "@/components/icons/Icon";
import { useNotice } from "@/components/ui/Notices";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { type BagItem, formatMoney, useBag } from "@/components/bag/BagProvider";
import { useTogether } from "@/lib/together";

export type LookPiece = { item: BagItem; price: string; category: string };

/** «Complete the look»: the piece of the page and two or three pieces of other categories that go with it, one tap for all. */
export function CompleteLook({ main, pieces, total }: { main: BagItem | null; pieces: LookPiece[]; total: string }) {
  const t = useTranslations("Shop.product");
  const { add, has, setOpen, enabled, currency, itemPrice } = useBag(), locale = useLocale(), tt = useTranslations("Together");
  const notice = useNotice();
  const all = [...(main ? [main] : []), ...pieces.map((p) => p.item)], q = useTogether(all.map((i) => i.id), currency, enabled && all.length > 1), off = q && q.kind !== "soon" ? q.amount : 0, sum = all.reduce((s, i) => s + itemPrice(i), 0);
  if (!pieces.length) return null;
  const missing = all.filter((i) => !has(i.id));
  return (
    <section className="mx-auto max-w-[1440px] hov-x pt-24">
      <div className="rounded-[28px] border border-hairline p-5 md:p-10">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-xl">
            <p className="text-[10px] tracking-[0.3em] text-gold uppercase">{t("lookKicker")}</p>
            <h2 className="mt-3 font-display text-[clamp(1.9rem,4vw,3rem)] leading-none">{t("lookTitle")}</h2>
            <p className="mt-3 text-[15px] leading-relaxed text-muted">{t("lookLead")}</p>
            {off > 0 && <p className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1"><span className="rounded-full bg-plum px-3 py-1 text-[13px] text-white">{tt("kind")}{q?.kind === "look" ? ` · −${q.percent}%` : ""}</span><span className="text-[17px]">{tt("add", { price: formatMoney(Math.round((sum - off) * 100) / 100, currency, locale), was: formatMoney(sum, currency, locale) })}</span></p>}
          </div>
          {enabled && (
            <button
              type="button"
              onClick={() => {
                if (!missing.length) return setOpen(true);
                for (const i of missing) add(i);
                notice("bag_added", { title: t("lookAdded", { n: missing.length }) });
                setOpen(true);
              }}
              className="inline-flex min-h-12 shrink-0 items-center justify-center gap-3 bg-ink px-6 text-center text-[11px] leading-snug tracking-[0.22em] text-bg uppercase transition-colors hover:bg-plum dark:hover:bg-gold"
            >
              <Icon name={missing.length ? "bag" : "check"} className="h-4 w-4 shrink-0" /> {missing.length ? t("lookAll", { total: off > 0 ? formatMoney(Math.round((sum - off) * 100) / 100, currency, locale) : total }) : t("lookIn")}
            </button>
          )}
        </div>
        <ul className="hov-noscrollbar -mx-5 mt-8 flex snap-x gap-4 overflow-x-auto px-5 pb-2 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0">
          {pieces.map((p) => (
            <li key={p.item.id} className="w-[62vw] max-w-[260px] shrink-0 snap-start md:w-auto md:max-w-none">
              <Link href={`/shop/${p.item.slug}`} className="group block">
                <span className="relative block aspect-[3/4] overflow-hidden rounded-2xl bg-[#0C0B0D]">
                  {p.item.image && <Image src={p.item.image} alt={p.item.title} fill sizes="(min-width:768px) 30vw, 62vw" className="object-cover transition duration-700 group-hover:scale-105" />}
                  <span className="absolute top-3 left-3 rounded-full bg-bg/85 px-2.5 py-1 text-[9px] tracking-[0.18em] uppercase backdrop-blur">{p.category}</span>
                  {has(p.item.id) && <span className={cn("absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full bg-gold text-[#0C0B0D]")}><Icon name="check" className="h-4 w-4" /></span>}
                </span>
                <span className="mt-3 block truncate font-display text-lg leading-tight">{p.item.title}</span>
                <span className="block text-sm text-muted">{p.price}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
