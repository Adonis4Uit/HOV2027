import { getLocale, getTranslations } from "next-intl/server";
import { getSettings } from "@/lib/settings";
import { type L3p } from "@/lib/l3";
import { createPublicClient } from "@/lib/supabase/public";

type Row = { id: string; quote: string; lang: string; tr: L3p | null; name: string | null };
/** H58 (switch «clientWords»): sentences the clients have allowed us to quote. Nothing at all while there are none. */
export async function ClientVoices() {
  if ((await getSettings()).features.clientWords === false) return null;
  const { data } = await (createPublicClient().from("client_words" as never) as unknown as ReturnType<ReturnType<typeof createPublicClient>["from"]>).select("id, quote, lang, tr, name").eq("state", "yes").order("sort").order("answered_at", { ascending: false }).limit(6);
  const rows = (data ?? []) as unknown as Row[]; if (!rows.length) return null;
  const [t, loc] = await Promise.all([getTranslations("ClientVoices"), getLocale()]), say = (r: Row) => (r.lang === loc ? r.quote : r.tr?.[loc as "it"]?.trim() || r.quote), [first, ...rest] = rows;
  const by = (r: Row) => <footer className="mt-4 text-[16.5px] opacity-75">{r.name || t("anon")}{r.lang !== loc && r.tr?.[loc as "it"]?.trim() ? `, ${t("translated")}` : ""}</footer>;
  return (
    <section className="mx-auto max-w-[1440px] hov-x py-20 md:py-28">
      <h2 className="font-display text-[clamp(1.9rem,4.4vw,3rem)] leading-tight">{t("title")}</h2>
      <div className="mt-8 grid gap-x-16 gap-y-10 md:mt-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <blockquote lang={say(first!) === first!.quote ? first!.lang : loc} className="border-t border-gold/60 pt-7"><p className="font-display text-[clamp(2rem,5.2vw,4rem)] leading-[1.06] text-balance">«{say(first!)}»</p>{by(first!)}</blockquote>
        {rest.length > 0 && <div className="space-y-8">{rest.map((r) => <blockquote key={r.id} lang={say(r) === r.quote ? r.lang : loc} className="border-t border-hairline pt-6"><p className="font-display text-[1.5rem] leading-snug">«{say(r)}»</p>{by(r)}</blockquote>)}</div>}
      </div>
    </section>
  );
}
