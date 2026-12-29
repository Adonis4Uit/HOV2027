"use client";
// H54 (switch «pageGaps»): inside «Correct this page», the list of what is missing here, each with the way to put it right.
import { useEffect, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import type { Gap } from "@/lib/page-gaps";
import { l } from "../studio/kit";

type L = "pl" | "en" | "it";
type Row = { t: string; x?: string; href: string };
const T = {
  wait: l("Sprawdzam…", "Checking…", "Controllo…"), ok: l("Niczego tu nie brakuje.", "Nothing is missing here.", "Qui non manca niente."), fix: l("Popraw", "Put it right", "Sistema"), n: l("Brakuje: {n}", "Missing: {n}", "Mancano: {n}"), google: l("Tak widzi to Google", "How Google sees it", "Così la vede Google"),
  k: { photo: l("Brak zdjęć", "No photos", "Nessuna foto"), photos: l("Zdjęć: {x}. Najlepiej co najmniej trzy: całość, detal, metka.", "Photos: {x}. At least three is best: the whole, a detail, the label.", "Foto: {x}. Meglio almeno tre: intero, dettaglio, etichetta."), lang: l("Brak tłumaczenia: {x}", "Translation missing: {x}", "Manca la traduzione: {x}"), text: l("Brak opisu rzeczy", "No description of the piece", "Manca la descrizione del capo"), size: l("Brak rozmiaru", "No size", "Manca la taglia"), measure: l("Brak wymiarów w centymetrach", "No measurements in centimetres", "Mancano le misure in centimetri"), fabric: l("Brak składu", "No composition", "Manca la composizione"), eur: l("Brak ceny w euro", "No price in euro", "Manca il prezzo in euro"), cover: l("Artykuł nie ma okładki", "The article has no cover", "L'articolo non ha la copertina"), short: l("Brak wstępu do artykułu", "No introduction to the article", "Manca l'introduzione dell'articolo") } as Record<Gap["k"], Record<L, string>>,
  noDesc: l("Brak opisu dla Google", "No description for Google", "Manca la descrizione per Google"), shortDesc: l("Opis dla Google jest krótki: {x} znaków, najlepiej od 70 do 160.", "The description for Google is short: {x} characters, best between 70 and 160.", "La descrizione per Google è corta: {x} caratteri, meglio tra 70 e 160."), longDesc: l("Opis dla Google jest długi: {x} znaków, po 160 zostanie ucięty.", "The description for Google is long: {x} characters, it is cut after 160.", "La descrizione per Google è lunga: {x} caratteri, dopo 160 viene tagliata."), longTitle: l("Tytuł jest długi: {x} znaków, Google pokazuje około 60.", "The title is long: {x} characters, Google shows about 60.", "Il titolo è lungo: {x} caratteri, Google ne mostra circa 60."), noCard: l("Brak obrazu do udostępniania", "No picture for sharing", "Manca l'immagine per la condivisione"), broken: l("Obrazy, które się nie otwierają: {x}", "Pictures that do not open: {x}", "Immagini che non si aprono: {x}"), alt: l("Zdjęcia bez opisu dla osób niewidomych: {x}", "Photos with no words for people who cannot see: {x}", "Foto senza descrizione per chi non vede: {x}"), h1: l("Strona nie ma głównego tytułu", "The page has no main title", "La pagina non ha un titolo principale"), langs: l("Google nie wie o wersjach w innych językach", "Google is not told about the other languages", "Google non sa delle versioni nelle altre lingue"), hidden: l("Ta strona jest ukryta przed Google", "This page is hidden from Google", "Questa pagina è nascosta a Google"),
};
/** Decoration has an empty text on purpose; a picture without the attribute at all is a mistake. */
function look(L: L): { rows: Row[]; title: string; desc: string } {
  const m = (q: string) => document.head.querySelector<HTMLMetaElement>(q)?.content?.trim() ?? "", title = document.title, desc = m('meta[name="description"]'), rows: Row[] = [], add = (t: Record<L, string>, x: string | number = "", href = "/admin/sitemap") => rows.push({ t: t[L].replace("{x}", String(x)), href });
  if (!desc) add(T.noDesc); else if (desc.length < 70) add(T.shortDesc, desc.length); else if (desc.length > 170) add(T.longDesc, desc.length);
  if (title.length > 70) add(T.longTitle, title.length); if (!m('meta[property="og:image"]')) add(T.noCard); if (/noindex/.test(m('meta[name="robots"]'))) add(T.hidden);
  if (!document.querySelector("h1")) add(T.h1, "", "/admin/content"); if (document.head.querySelectorAll('link[rel="alternate"][hreflang]').length < 3) add(T.langs);
  const im = [...document.querySelectorAll<HTMLImageElement>("main img")], broken = im.filter((i) => i.complete && !i.naturalWidth && i.currentSrc).length, mute = im.filter((i) => !i.hasAttribute("alt")).length;
  if (broken) add(T.broken, broken, "/admin/media"); if (mute) add(T.alt, mute, "/admin/media");
  return { rows, title, desc };
}
export function PageGaps({ L, path }: { L: L; path: string }) {
  const [r, setR] = useState<{ rows: Row[]; title: string; desc: string } | null>(null);
  useEffect(() => { let on = true; void fetch(`/api/admin/page-edit?${new URLSearchParams({ op: "gaps", p: path, l: L })}`, { cache: "no-store" }).then((x) => (x.ok ? x.json() : { gaps: [] })).catch(() => ({ gaps: [] })).then((x: { gaps?: Gap[] }) => { if (!on) return; const here = look(L); setR({ ...here, rows: [...(x.gaps ?? []).map((g) => ({ t: T.k[g.k][L].replace("{x}", g.x ?? ""), href: g.href })), ...here.rows] }); }); return () => { on = false; }; }, [L, path]);
  if (!r) return <p className="mt-3 text-[16px] opacity-60">{T.wait[L]}</p>;
  return (
    <div className="mt-3">
      {r.rows.length ? <><p className="text-[15px] text-black/65">{T.n[L].replace("{n}", String(r.rows.length))}</p><ul className="mt-1 divide-y divide-black/[0.07]">{r.rows.map((x) => <li key={x.t} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3"><span className="min-w-0 flex-1 basis-56 text-[16px] leading-snug">{x.t}</span><a href={`/${L}${x.href}`} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-black/20 px-4 text-[15px]">{T.fix[L]}<Icon name="arrow" className="h-4 w-4" /></a></li>)}</ul></> : <p className="flex items-center gap-3 text-[17px]"><Icon name="check" className="h-5 w-5 text-emerald-700" />{T.ok[L]}</p>}
      <div className="mt-5 rounded-2xl border border-black/10 bg-white p-5"><p className="text-[14px] text-black/55">{T.google[L]}</p><p className="mt-2 line-clamp-1 text-[19px] leading-snug text-[#1a0dab]">{r.title}</p><p className="mt-1 line-clamp-2 text-[15px] leading-relaxed text-black/75">{r.desc || "…"}</p></div>
    </div>
  );
}
