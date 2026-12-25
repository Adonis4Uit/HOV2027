"use client";
import { useLocale } from "next-intl";
import { useEffect } from "react";
import { useBirth } from "@/components/auth/useBirth";
import { useOracle } from "@/components/matrix/OracleProvider";
import { homeWidget } from "@/lib/native";

/** Android app: the widgets on the home screen speak her language and turn the same card of the day as the page. */
export function WidgetSync() {
  const locale = useLocale(), birth = useBirth(), { siteDeck } = useOracle(), deck = siteDeck?.slug ?? "";
  useEffect(() => { if (birth.ready) void homeWidget()?.set({ seed: birth.date || "guest", lang: locale, deck }).catch(() => undefined); }, [birth.ready, birth.date, locale, deck]);
  return null;
}
