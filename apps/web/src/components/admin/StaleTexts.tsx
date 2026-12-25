"use client";
import { useFormatter, useLocale } from "next-intl";
import { useState } from "react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import type { Lg3, StaleItem } from "@/lib/stale-texts";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useToast } from "./Toaster";
import { btnGhost, Card } from "./ui";

type Txt = { none: string; count: string; look: string; kinds: Record<string, string>; fields: Record<string, string>; langs: Record<Lg3, string>; in: Record<Lg3, string>; since: string; now: string; was: string; empty: string; open: string; fine: string; done: string };
const STALE_TEXT: Record<Lg3, Txt> = {
  pl: {
    none: "Wszystkie języki są na tym samym etapie.", count: "Do sprawdzenia: {n}", look: "Pokaż",
    kinds: { products: "Rzecz", articles: "Artykuł", site_pages: "Strona", site_content: "Wyrocznia i odczyty", product_categories: "Kategoria", site_messages: "Tekst strony" }, fields: { title: "tytuł", excerpt: "zajawka", body: "treść", value: "tekst", name: "nazwa", text: "tytuł i opis" },
    langs: { pl: "polski", en: "angielski", it: "włoski" }, in: { pl: "po polsku", en: "po angielsku", it: "po włosku" }, since: "Zmieniono {l}, {d}", now: "Teraz {l}", was: "Jeszcze po staremu {l}", empty: "(pusto)", open: "Popraw", fine: "Jest dobrze", done: "Zniknęło z listy",
  },
  en: {
    none: "All the languages are at the same point.", count: "To review: {n}", look: "Show",
    kinds: { products: "Piece", articles: "Article", site_pages: "Page", site_content: "Oracle and readings", product_categories: "Category", site_messages: "Text of the site" }, fields: { title: "title", excerpt: "summary", body: "text", value: "text", name: "name", text: "title and description" },
    langs: { pl: "Polish", en: "English", it: "Italian" }, in: { pl: "in Polish", en: "in English", it: "in Italian" }, since: "Changed {l}, {d}", now: "Now {l}", was: "Still the old one {l}", empty: "(empty)", open: "Correct", fine: "It is fine", done: "Gone from the list",
  },
  it: {
    none: "Tutte le lingue sono allo stesso punto.", count: "Da rivedere: {n}", look: "Mostra",
    kinds: { products: "Capo", articles: "Articolo", site_pages: "Pagina", site_content: "Oracolo e letture", product_categories: "Categoria", site_messages: "Testo del sito" }, fields: { title: "titolo", excerpt: "riassunto", body: "testo", value: "testo", name: "nome", text: "titolo e descrizione" },
    langs: { pl: "polacco", en: "inglese", it: "italiano" }, in: { pl: "in polacco", en: "in inglese", it: "in italiano" }, since: "Cambiato {l}, {d}", now: "Adesso {l}", was: "Ancora come prima {l}", empty: "(vuoto)", open: "Correggi", fine: "Va bene così", done: "Tolto dall'elenco",
  },
};
const id = (x: StaleItem) => `${x.tbl} ${x.row_key} ${x.field} ${x.lang}`;

/** Admin › Texts › To review (idea B46): one language was changed, the others stayed behind. */
export function StaleTexts({ items }: { items: StaleItem[] }) {
  const loc = useLocale(), t = STALE_TEXT[loc as Lg3] ?? STALE_TEXT.en, fmt = useFormatter(), toast = useToast(), [gone, setGone] = useState<string[]>([]), [kind, setKind] = useState("");
  const left = items.filter((x) => !gone.includes(id(x))), kinds = [...new Set(left.map((x) => x.tbl))], show = left.filter((x) => !kind || !kinds.includes(kind) || x.tbl === kind);
  const fine = async (x: StaleItem) => {
    setGone((o) => [...o, id(x)]);
    const { error } = await supabaseBrowser().rpc("text_fine" as never, { p_tbl: x.tbl, p_key: x.row_key, p_field: x.field, p_lang: x.lang } as never);
    if (error) { setGone((o) => o.filter((k) => k !== id(x))); toast(error.message, "error"); } else toast(t.done);
  };
  const chip = (on: boolean) => cn("inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-sm transition", on ? "border-[#17151A] bg-[#17151A] text-white dark:border-[#C6A15B] dark:bg-[#C6A15B] dark:text-black" : "border-black/15 text-black/65 hover:border-[#B08D57] dark:border-white/20 dark:text-white/65");
  return (
    <>
      {kinds.length > 1 && <div role="group" aria-label={t.look} className="mb-5 flex flex-wrap gap-2">{kinds.map((k) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(kind === k ? "" : k)} className={chip(kind === k)}>{t.kinds[k] ?? k}<span className="font-mono text-xs opacity-70">{left.filter((x) => x.tbl === k).length}</span></button>)}</div>}
      <Card title={left.length ? t.count.replace("{n}", String(left.length)) : undefined}>
        {!show.length ? <p className="text-[15px]">{t.none}</p> : (
          <ul className="-my-3 divide-y divide-black/8 dark:divide-white/10">
            {show.map((x) => (
              <li key={id(x)} className="grid gap-x-8 gap-y-3 py-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]">
                <div className="min-w-0">
                  <h3 className={cn("leading-snug break-words", x.tbl === "site_messages" ? "font-mono text-sm" : "font-display text-2xl leading-tight")}>{x.name}</h3>
                  <p className="mt-1.5 text-[15px] leading-snug text-black/65 dark:text-white/65">{t.kinds[x.tbl] ?? x.tbl}, {t.fields[x.field] ?? x.field}. {t.since.replace("{l}", t.in[x.newer]).replace("{d}", fmt.dateTime(new Date(x.since), { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }))}.</p>
                </div>
                <div className="min-w-0">
                  <dl className="space-y-3 text-[15px] leading-relaxed">
                    {([[t.now.replace("{l}", t.in[x.newer]), x.fresh, x.newer], [t.was.replace("{l}", t.in[x.lang]), x.old, x.lang]] as const).map(([k, v, l], i) => <div key={k}><dt className={cn("text-[13px]", i ? "text-[#9A3B2E] dark:text-[#E9A79A]" : "text-black/55 dark:text-white/55")}>{k}</dt><dd lang={l} className="mt-0.5 break-words">{v || t.empty}</dd></div>)}
                  </dl>
                  <div className="mt-4 flex flex-wrap gap-2"><Link href={x.href} className={btnGhost}>{t.open}</Link><button type="button" onClick={() => void fine(x)} className={btnGhost}>{t.fine}</button></div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
