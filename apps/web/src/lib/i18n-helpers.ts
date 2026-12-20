import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { getTranslations } from "next-intl/server";

/** Sign names as nouns ("Scorpio") and as they read inside a sentence ("w znaku Skorpiona"). */
export async function signNames() {
  const s = await getTranslations("Signs");
  const sIn = await getTranslations("SignsIn");
  return {
    signs: Object.fromEntries(SIGNS.map((k) => [k, s(k)])) as Record<Sign, string>,
    signsIn: Object.fromEntries(SIGNS.map((k) => [k, sIn(k)])) as Record<Sign, string>,
  };
}

export async function productCardLabels() {
  const t = await getTranslations("Shop");
  return {
    forVenus: t.raw("forVenus") as string,
    sold: t("sold"),
    isNew: t("new"),
    photosSoon: t("product.photosSoon"),
    oneOfOne: t("oneOfOne"),
    fastShip: t("fastShip"),
  };
}

export function priceFormatter(locale: string, currency: "PLN" | "EUR" = "PLN") {
  return new Intl.NumberFormat(locale === "pl" ? "pl-PL" : locale === "it" ? "it-IT" : "en-GB", {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}
