"use client";
// G24 (switch «imageUses»): everywhere a picture is used, read from the database (pieces, articles, decks, looks, posts, slots, settings, reports), with the way to each place. In the sheet «i» of every picture of the dashboard.
import { useLocale } from "next-intl";
import { useEffect, useState } from "react";
import { useFeature } from "@/components/ui/SiteUi";
import { adminLang } from "@/lib/admin-print-text";
import { hereAdmin } from "@/lib/desks";

type Place = { kind: string; key: string; title?: string };
const l = (pl: string, en: string, it: string) => ({ pl, en, it });
const X = { title: l("Wszystkie miejsca, w których jest", "Every place where it is", "Tutti i posti in cui si trova"), wait: l("Szukam…", "Looking…", "Cerco…"), none: l("Baza danych jej nie używa. Może należeć do rysunków samej strony.", "The database does not use it. It may belong to the drawings of the site itself.", "Il database non la usa. Può appartenere ai disegni del sito stesso."), bad: l("Nie udało się sprawdzić.", "It could not be checked.", "Non è stato possibile controllare."), product: l("Rzecz", "Piece", "Capo"), article: l("Artykuł", "Article", "Articolo"), slot: l("Obraz strony", "Picture of the site", "Immagine del sito"), setting: l("Ustawienie", "Setting", "Impostazione"), deck: l("Talia", "Deck", "Mazzo"), look: l("Look", "Look", "Look"), social: l("Post", "Post", "Post"), report: l("Raport", "Report", "Report"), reading: l("Odczyt", "Reading", "Lettura"), ai: l("Galeria AI Venus Studio", "Gallery of AI Venus Studio", "Galleria di AI Venus Studio") };
const HREF: Record<string, (p: Place) => string> = { product: (p) => `/shop/${p.key}`, article: (p) => `/journal/${p.key}`, slot: () => "/admin/media", setting: () => "/admin/settings", deck: () => "/admin/oracle", look: () => "/admin/extras", social: () => "/admin/social", report: () => "/admin/reports-ai", reading: () => "/admin/readings", ai: () => "/aistudio" };
export function ImageUses({ src }: { src: string }) {
  const on = useFeature("imageUses"), loc = useLocale(), L = adminLang(loc), [r, setR] = useState<Place[] | "bad" | null>(null);
  useEffect(() => {
    if (!on || src.startsWith("data:") || src.startsWith("blob:")) return; let ok = true; setR(null);
    // The file alone, without address and measures: the same picture may be written in several ways.
    let u = src; const n = /[?&]url=([^&]+)/.exec(u); if (n) u = decodeURIComponent(n[1]!); u = u.replace(/[?#].*$/, "").replace(/^https?:\/\/[^/]+/, "").replace(/^\/storage\/v1\/(object|render\/image)\/public\//, "/"); const needle = u.split("/").slice(-2).join("/");
    void fetch("/api/files/explorer", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ op: "usage", needle }) }).then((x) => x.json()).then((j: { ok: boolean; places?: Place[] }) => { if (ok) setR(j.ok ? (j.places ?? []) : "bad"); }, () => { if (ok) setR("bad"); });
    return () => { ok = false; };
  }, [on, src]);
  if (!on) return null;
  return <section className="mt-6 border-t border-black/10 pt-5 dark:border-white/10"><h3 className="font-display text-xl leading-tight">{X.title[L]}</h3>{r === null ? <p role="status" className="mt-2 text-[15px]">{X.wait[L]}</p> : r === "bad" ? <p className="mt-2 text-[15px]">{X.bad[L]}</p> : !r.length ? <p className="mt-2 text-[15px]">{X.none[L]}</p> : <ul className="mt-2">{r.map((p, i) => { const h = HREF[p.kind]?.(p) ?? "/admin"; return <li key={i} className="border-t border-black/8 first:border-t-0 dark:border-white/10"><a href={`/${loc}${h.startsWith("/admin") ? hereAdmin(h) : h}`} target="_blank" rel="noopener" className="flex min-h-11 items-center gap-3 py-1.5 text-[15.5px] hover:text-[#8A6A33] dark:hover:text-[#C6A15B]"><span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{X[p.kind as "product"]?.[L] ?? p.kind}: {p.title ?? p.key}</span><span aria-hidden="true">↗</span></a></li>; })}</ul>}</section>;
}
