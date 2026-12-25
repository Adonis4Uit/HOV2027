"use client";
import { useUiMedia } from "@/components/ui/SiteUi";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/icons/Icon";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { formatMoney, useBag } from "./BagProvider";
import { RecentMini } from "@/components/shop/Recent";
import { BagPulse } from "@/components/shop/PieceExtras";
import { useTogether } from "@/lib/together";
import { BagKeepBox, useBagKeep } from "./BagKeep";

/** Slide-in bag panel, portalled to <body> (the header's backdrop-filter would trap it). */
export function BagDrawer() {
  const emptyImg = useUiMedia("empty.bag");
  const t = useTranslations("Bag");
  const locale = useLocale();
  const { items, open, setOpen, remove, currency, priceOf, itemPrice } = useBag();
  const [mounted, setMounted] = useState(false), keep = useBagKeep(), tt = useTranslations("LookPrice"), tc = useTranslations("Checkout"), ts = useTranslations("SignsIn");
  const joined = useTogether(items.map((i) => i.id), currency, open);
  const pathname = usePathname();
  useEffect(() => setMounted(true), []);
  useEffect(() => setOpen(false), [pathname, setOpen]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
    };
  }, [open, setOpen]);
  if (!mounted) return null;

  const total = items.reduce((s, i) => s + itemPrice(i), 0);

  return createPortal(
    <div className={cn("fixed inset-0 z-[90]", open ? "pointer-events-auto" : "pointer-events-none")} aria-hidden={!open}>
      <button
        type="button"
        aria-label={t("close")}
        onClick={() => setOpen(false)}
        className={cn("absolute inset-0 bg-black/40 transition-opacity duration-500", open ? "opacity-100" : "opacity-0")}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={t("title")}
        className={cn(
          "absolute top-0 right-0 flex h-full w-full max-w-[440px] flex-col bg-bg transition-transform duration-700 ease-[var(--hov-ease)]",
          open ? "translate-x-0 shadow-2xl" : "translate-x-full",
        )}
      >
        <header className="flex items-center justify-between border-b border-hairline px-6 py-5">
          <p className="flex items-center gap-3 text-[11px] tracking-[0.28em] uppercase">
            <Icon name="bag" className="h-4 w-4 text-gold" />
            {t("title")} <span className="font-mono text-muted">({items.length})</span>
          </p>
          <button type="button" onClick={() => setOpen(false)} aria-label={t("close")} className="p-1 hover:text-muted">
            <Icon name="close" className="h-5 w-5" />
          </button>
        </header>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-6 px-10 text-center">
            {emptyImg ? (
              <span className="relative block h-44 w-44 overflow-hidden rounded-full ring-1 ring-hairline"><Image src={emptyImg} alt="" fill sizes="176px" className="object-cover" /></span>
            ) : (
              <Icon name="venus" className="h-10 w-10 text-gold" />
            )}
            <p className="font-display text-2xl italic">{t("empty")}</p>
            <Link href="/shop" className="border-b border-ink pb-1 text-[11px] tracking-[0.24em] uppercase">
              {t("browse")}
            </Link>
            {open && <RecentMini className="mt-4 w-full text-left" />}
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-hairline overflow-y-auto px-6">
              {items.map((i) => (
                <li key={i.id} className="flex gap-4 py-5">
                  <Link href={`/shop/${i.slug}`} className="relative block aspect-[3/4] w-20 shrink-0 overflow-hidden bg-[#0C0B0D]">
                    {i.image && <Image src={i.image} alt={i.title} fill sizes="80px" className="object-cover" />}
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <p className="truncate text-[11px] tracking-[0.16em] text-muted uppercase">{i.meta}</p>
                    <Link href={`/shop/${i.slug}`} className="mt-1 font-display text-lg leading-snug">{i.title}</Link>
                    <p className="mt-1 font-mono text-xs">{formatMoney(itemPrice(i), currency, locale)}</p>
                    {open && <BagPulse productId={i.id} />}
                    <button type="button" onClick={() => remove(i.id)} className="mt-auto self-start text-[11px] tracking-[0.16em] text-muted uppercase hover:text-ink">
                      {t("remove")}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
            <footer className="border-t border-hairline px-6 py-6">
              <div className="flex items-baseline justify-between">
                <span className="text-[11px] tracking-[0.24em] uppercase">{t("subtotal")}</span>
                <span className="font-mono text-lg">{formatMoney(total, currency, locale)}</span>
              </div>
              {joined && joined.kind !== "soon" && <p className="mt-2 flex items-baseline justify-between gap-4 text-[15px] text-plum dark:text-gold"><span>{joined.kind === "look" ? tt("line", { n: joined.n, p: joined.percent }) : tc("capsule", { n: joined.n, sign: ts(joined.sign as "aries") })}</span><span className="shrink-0 font-mono">−{formatMoney(joined.amount, currency, locale)}</span></p>}
              {joined && joined.kind !== "soon" && <p className="mt-2 flex items-baseline justify-between gap-4 border-t border-hairline pt-3"><span className="text-[11px] tracking-[0.24em] uppercase">{tt("after")}</span><span className="shrink-0 font-mono text-lg">{formatMoney(total - joined.amount, currency, locale)}</span></p>}
              {joined?.kind === "soon" && <p className="mt-2 text-[14px] leading-relaxed text-muted">{tt("soon", { n: joined.missing, p: joined.percent })}</p>}
              <p className="mt-2 text-[14px] leading-relaxed text-muted">{t("note")}</p>
              <BagKeepBox keep={keep} />
              <Link
                href="/checkout"
                className="mt-6 flex h-14 w-full items-center justify-center gap-3 bg-ink text-[11px] tracking-[0.28em] text-bg uppercase transition-colors hover:bg-plum"
              >
                {t("checkout")} <Icon name="arrow" className="h-4 w-4" />
              </Link>
            </footer>
          </>
        )}
      </aside>
    </div>,
    document.body,
  );
}
