import "server-only";
import { normalizeMore, type MoreSheet } from "@/lib/brain-more";
import { sayL3 } from "@/lib/l3";
import type { Lang } from "@/lib/tarot";
import { createPublicClient } from "@/lib/supabase/public";

/** The sheets written by hand in Admin › Astro › Library of the readings (site_settings `brain_more`). */
export async function moreSheets(): Promise<MoreSheet[]> {
  try {
    const { data } = await createPublicClient().from("site_settings").select("value").eq("key", "brain_more").maybeSingle();
    return normalizeMore(data?.value);
  } catch { return []; }
}

export const MORE_TITLE: Record<Lang, string> = { pl: "Jeszcze o Tobie", en: "More about you", it: "Ancora su di te" };
/** The sheets added by hand that are about these things («venus:leo», «number:7»…), in one language. */
export async function moreFor(keys: string[], lang: Lang, style: boolean): Promise<{ title: string; text: string }[]> {
  const k = new Set(["all", ...keys]);
  return (await moreSheets()).filter((m) => m.on && m.where !== (style ? "life" : "style") && m.keys.some((x) => k.has(x))).slice(0, 12).map((m) => ({ title: sayL3(m.title, lang), text: sayL3(m.text, lang) })).filter((m) => m.text);
}
