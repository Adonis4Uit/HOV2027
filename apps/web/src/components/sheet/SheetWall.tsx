"use client";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { cn } from "@/lib/cn";

export type WallItem = { n: number; title: string; text: string; detail: string; detailLabel: string; swatch: string[]; img?: string | null; card?: boolean };

/** All the numbers (or arcana) of the wardrobe, for whoever has no date at hand. */
export function SheetWall({ items, first, app }: { items: WallItem[]; first: number; app?: boolean }) {
  const t = useTranslations("SheetRoom.wall"), [all, setAll] = useState(false), shown = all ? items : items.slice(0, first);
  return (
    <>
      <ul className={cn("grid gap-x-10 gap-y-9 sm:grid-cols-2", !app && "xl:grid-cols-3")}>
        {shown.map((x) => (
          <li key={x.n} className={cn("grid gap-x-5 border-t pt-6", x.card ? "grid-cols-[92px_minmax(0,1fr)]" : "grid-cols-[84px_minmax(0,1fr)]", app ? "border-white/18" : "border-hairline")}>
            <span className={cn("relative block w-full self-start", x.card ? "aspect-[2/3]" : "aspect-square")}>{x.img ? <Image src={x.img} alt="" fill sizes="92px" className={x.card ? "rounded-[7px] object-cover" : "object-contain"} /> : <span className="flex h-full items-center justify-center font-display text-[2.6rem]">{x.n}</span>}</span>
            <div className="min-w-0">
              <h3 className="font-display text-[1.55rem] leading-tight">{x.n}. {x.title}</h3>
              <span aria-hidden className="mt-3 flex gap-1.5">{x.swatch.map((c) => <span key={c} className="h-6 w-6 rounded-full ring-1 ring-black/15 dark:ring-white/25" style={{ background: c }} />)}</span>
              <p className="mt-3 text-[16.5px] leading-relaxed">{x.text}</p>
              <p className="mt-2 text-[16px] leading-relaxed opacity-75">{x.detailLabel}: {x.detail}</p>
            </div>
          </li>
        ))}
      </ul>
      {!all && items.length > first && <button type="button" onClick={() => setAll(true)} className={cn("mt-9 inline-flex min-h-13 items-center rounded-full border px-7 text-[16.5px]", app ? "border-white/40" : "border-ink hover:bg-ink hover:text-bg")}>{t("all", { n: items.length })}</button>}
    </>
  );
}
