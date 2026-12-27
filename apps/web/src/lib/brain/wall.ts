import { getSettings } from "@/lib/settings";
import "server-only";
import { getTranslations } from "next-intl/server";
import type { WallItem } from "@/components/sheet/SheetWall";
import { getOracleHelpers } from "@/lib/oracle";
import { getUiMedia } from "@/lib/site-media";
import type { SheetAbout } from "@/lib/sheet";
import type { Lang } from "@/lib/tarot";
import { lorePatches } from "./lore";
import { matrixLore } from "./matrix-read";
import { NUMBER_TINTS, numberLore, NUMBERS_ALL } from "./number-read";

/** The whole wardrobe of the numbers or of the arcana, from the same brain as the readings. */
export async function wallOf(about: SheetAbout, lang: Lang): Promise<WallItem[]> {
  const num = about === "number", [o, patch, ui, t, { features }] = await Promise.all([getOracleHelpers(), lorePatches(num ? "numlore" : "arclore"), getUiMedia(), getTranslations({ locale: lang, namespace: "SheetSay.part" }), getSettings()]);
  const g = (n: number, k: string) => patch[n]?.[k]?.[lang]?.trim() || (num ? numberLore : matrixLore)[String(n)]?.[k]?.[lang] || "";
  if (num) return NUMBERS_ALL.map((n) => ({ n, title: o.meaning(n).title[lang], text: g(n, "cut"), detail: g(n, "detail"), detailLabel: t("detail"), swatch: NUMBER_TINTS[n]!, img: ui[`number.${n}`] ?? null }));
  return o.arcana.map((a) => ({ n: a.n, title: a[features.fashionClassicNames === false ? "title" : "full"][lang], text: g(a.n, "cut"), detail: g(a.n, "detail"), detailLabel: t("detail"), swatch: [...a.palette], img: typeof a.image === "string" ? a.image : (a.image as { src: string }).src, card: true }));
}
