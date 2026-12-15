"use client";
import { useLocale } from "next-intl";
import { useState } from "react";
import { CardSheet } from "@/components/matrix/ArcanaRibbon";
import { TarotReading } from "@/components/matrix/TarotReading";
import { ARCANA, pickLang } from "@/lib/tarot";

/** The house tarot spread inside the app; a card opens in its sheet. */
export function OracleTarot({ signs }: { signs: Record<string, string> }) {
  const lang = pickLang(useLocale());
  const [open, setOpen] = useState<number | null>(null);
  const N = ARCANA.length;
  return (
    <>
      <TarotReading signs={signs} onOpen={(a) => setOpen(Math.max(0, ARCANA.findIndex((x) => x.n === a.n)))} />
      {open !== null && <CardSheet n={open} lang={lang} onClose={() => setOpen(null)} onMove={(d) => setOpen((o) => (o === null ? o : (o + d + N) % N))} />}
    </>
  );
}
