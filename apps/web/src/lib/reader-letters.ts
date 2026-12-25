import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { sayL3, type L3p } from "./l3";
import { createPublicClient } from "./supabase/public";

export type LetterView = { id: string; name: string; sign: Sign | null; locale: string; /** As it was written. */ body: string; /** In the language of the visitor. */ text: string; title: string; reply: string; photo: string | null; slug: string | null; at: string };
type Row = { id: string; name: string; sign: string | null; locale: string; body: string; body_i18n: L3p; title: L3p; reply: L3p; photo: string | null; product_slug: string | null; at: string };

/** The letters of the clients which the house has published, the newest first (C36, Admin › Journal › Letters). */
export async function publishedLetters(locale: string): Promise<LetterView[]> {
  const sb = createPublicClient(), { data } = await sb.rpc("published_letters" as never, {} as never, { get: true });
  return ((data ?? []) as unknown as Row[]).map((r) => ({
    id: r.id, name: r.name, sign: SIGNS.find((s) => s === r.sign) ?? null, locale: r.locale, body: r.body,
    text: r.locale === locale ? r.body : sayL3(r.body_i18n?.[locale as "pl"] ? r.body_i18n : {}, locale) || r.body,
    title: sayL3(r.title, locale), reply: sayL3(r.reply, locale), photo: r.photo ? sb.storage.from("media").getPublicUrl(r.photo).data.publicUrl : null, slug: r.product_slug, at: r.at,
  }));
}
