"use client";
import { useTranslations } from "next-intl";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { Icon } from "@/components/icons/Icon";
import { useOracle } from "@/components/matrix/OracleProvider";
import { useFeature } from "@/components/ui/SiteUi";

/** The big card with its signs to touch (E50). One viewer for the whole site: whoever shows a card asks for it with this event. */
export type SignsAsk = { n: number; deck?: string };
const EVENT = "hov:signs";
export const openSigns = (n: number, deck?: string) => window.dispatchEvent(new CustomEvent<SignsAsk>(EVENT, { detail: { n, deck } }));

const Viewer = dynamic(() => import("./SignsViewer").then((m) => m.SignsViewer), { ssr: false });

/** Once in each layout. The viewer and its texts are loaded only when a card is opened. */
export function SignsHost({ app = false }: { app?: boolean }) {
  const [ask, setAsk] = useState<SignsAsk | null>(null);
  useEffect(() => { const f = (e: Event) => setAsk((e as CustomEvent<SignsAsk>).detail); window.addEventListener(EVENT, f); return () => window.removeEventListener(EVENT, f); }, []);
  return ask ? <Viewer key={`${ask.n}-${ask.deck ?? ""}`} ask={ask} app={app} onClose={() => setAsk(null)} /> : null;
}

/** Laid over the picture of a card (its box is `relative`): a tap opens the big card. `mark` = only a small round sign in the corner (the card keeps its own gestures). */
export function CardOpen({ n, name, deck, mark = false, turn = false }: { n: number; name: string; /** Always this deck (Tarot Couture). */ deck?: string; mark?: boolean; /** The picture stands upside down: the button stays bottom left. */ turn?: boolean }) {
  const on = useFeature("cardSymbols"), t = useTranslations("CardSigns"), here = useOracle().deck?.slug;
  if (!on) return null;
  if (mark) return (
    <button type="button" onClick={(e) => { e.stopPropagation(); openSigns(n, deck ?? here); }} aria-label={`${t("open")}: ${name}`} title={t("open")} className={cn("group/s absolute z-[3] grid h-12 w-12 place-items-center", turn ? "top-0 right-0 rotate-180" : "bottom-0 left-0")}>
      <span aria-hidden className="grid h-8 w-8 place-items-center rounded-full bg-[#120C14]/80 text-[#F4DDA6] ring-1 ring-[#F4DDA6]/60 transition-colors group-hover/s:bg-[#F4DDA6] group-hover/s:text-[#1A0F17]"><Icon name="search" className="h-4 w-4" /></span>
    </button>
  );
  return (
    <button type="button" onClick={() => openSigns(n, deck ?? here)} aria-label={`${t("open")}: ${name}`} className="group/s absolute inset-0 z-[2] cursor-zoom-in">
      <span aria-hidden className="absolute bottom-3 left-1/2 inline-flex min-h-10 -translate-x-1/2 items-center gap-2 rounded-full bg-[#120C14]/75 px-4 text-[15px] leading-tight whitespace-nowrap text-[#F4DDA6] ring-1 ring-[#F4DDA6]/55 transition-colors group-hover/s:bg-[#F4DDA6] group-hover/s:text-[#1A0F17]">
        <Icon name="search" className="h-4 w-4" />{t("touch")}
      </span>
    </button>
  );
}
