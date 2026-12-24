"use client";
import { useLocale } from "next-intl";
import { useEffect, useState } from "react";

export type PieceNames = Record<string, [title: string, meta: string]>;
const asked = new Map<string, Promise<PieceNames>>();
/** The names of the pieces in the language of the page, asked once and only when `on` (something saved in another language is on show). */
export function usePieceNames(on: boolean): PieceNames | null {
  const locale = useLocale(), [names, set] = useState<{ l: string; n: PieceNames } | null>(null);
  useEffect(() => {
    if (!on) return;
    let live = true;
    if (!asked.has(locale)) asked.set(locale, fetch(`/api/piece-names?locale=${locale}`).then((r) => (r.ok ? r.json() : {})).catch(() => { asked.delete(locale); return {}; }) as Promise<PieceNames>);
    void asked.get(locale)!.then((n) => { if (live) set({ l: locale, n }); });
    return () => { live = false; };
  }, [on, locale]);
  return names?.l === locale ? names.n : null;
}
