"use client";
import { useLocale } from "next-intl";
import { useMemo, useState, useTransition } from "react";
import { Icon, type IconName } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { setSetting } from "@/lib/save-setting";
import { cn } from "@/lib/cn";
import type { SectionKey, Sections } from "@/lib/sections";
import { useToast } from "./Toaster";
import { Card, inputClass } from "./ui";

type L3 = { pl: string; en: string; it: string };
const W = (pl: string, en: string, it: string): L3 => ({ pl, en, it });
/** Every public page: address, name, group, the switch that rules it, and where its words, pictures and options are edited. */
type Row = { path: string; name: L3; group: "house" | "sky" | "shop" | "lab" | "app" | "member" | "legal"; icon: IconName; section?: SectionKey; shop?: boolean; texts?: string; admin?: [string, L3][] };
const IMG = W("Obrazy", "Pictures", "Immagini"), TXT = W("Teksty", "Texts", "Testi");
const PAGES: Row[] = [
  { path: "/", name: W("Strona główna", "Home", "Home"), group: "house", icon: "venus", texts: "Home", admin: [["/admin/sections", W("Bloki i kolejność", "Blocks and order", "Blocchi e ordine")], ["/admin/site", W("Wideo hero", "Hero video", "Video hero")]] },
  { path: "/about", name: W("O House of Venus", "About", "House of Venus"), group: "house", icon: "star", section: "about", texts: "About" },
  { path: "/journal", name: W("Journal", "Journal", "Journal"), group: "house", icon: "journal", section: "journal", texts: "Journal", admin: [["/admin/journal", W("Artykuły", "Articles", "Articoli")]] },
  { path: "/zine", name: W("Zin", "Zine", "Zine"), group: "house", icon: "journal", section: "zine", texts: "Zine", admin: [["/admin/zine", W("Numery", "Issues", "Numeri")]] },
  { path: "/social", name: W("Social", "Social", "Social"), group: "house", icon: "social", section: "social", texts: "Social", admin: [["/admin/social", W("Posty i opcje", "Posts and options", "Post e opzioni")]] },
  { path: "/salon", name: W("Salon", "Salon", "Salotto"), group: "house", icon: "users", section: "community", texts: "Salon", admin: [["/admin/community", W("Moderacja", "Moderation", "Moderazione")]] },
  { path: "/atelier", name: W("Atelier", "Atelier", "Atelier"), group: "house", icon: "atelier", section: "atelier", texts: "Atelier" },
  { path: "/help", name: W("Centrum pomocy", "Help centre", "Centro assistenza"), group: "house", icon: "reading", section: "help", texts: "Help", admin: [["/admin/help", W("Pytania i odpowiedzi", "Questions and answers", "Domande e risposte")]] },
  { path: "/extra", name: W("Extra", "Extra", "Extra"), group: "house", icon: "star", texts: "Extra" },
  { path: "/venus", name: W("Przewodnik Wenus", "Venus guide", "Guida di Venere"), group: "sky", icon: "venus", section: "venus", texts: "Guide" },
  { path: "/astrology", name: W("Astrologia", "Astrology", "Astrologia"), group: "sky", icon: "star", section: "astrology", texts: "Astrology" },
  { path: "/calculator", name: W("Kalkulator / paszport", "Calculator / passport", "Calcolatore / passaporto"), group: "sky", icon: "calculator", section: "calculator", texts: "Calculator" },
  { path: "/matrix", name: W("Matryca przeznaczenia", "Destiny Matrix", "Matrice del destino"), group: "sky", icon: "matrix", section: "matrix", texts: "Matrix" },
  { path: "/numerology", name: W("Numerologia", "Numerology", "Numerologia"), group: "sky", icon: "numerology", section: "numerology", texts: "Numerology" },
  { path: "/tarot", name: W("Stół tarota", "Tarot table", "Tavolo dei tarocchi"), group: "sky", icon: "tarot", section: "tarot", texts: "Tarot", admin: [["/admin/oracle", W("Talie i karty", "Decks and cards", "Mazzi e carte")]] },
  { path: "/today", name: W("Co dziś założyć", "What to wear today", "Cosa indossare oggi"), group: "sky", icon: "star", texts: "Lab" },
  { path: "/readings", name: W("Płatne odczyty", "Paid readings", "Letture a pagamento"), group: "sky", icon: "reading", section: "readings", texts: "Readings", admin: [["/admin/readings", W("Zamówione odczyty", "Ordered readings", "Letture ordinate")], ["/admin/settings", W("Ceny", "Prices", "Prezzi")]] },
  { path: "/reports", name: W("Raporty HOV", "HOV reports", "Report di HOV"), group: "sky", icon: "journal", section: "reports", texts: "Reports", admin: [["/admin/ai?tab=gen", W("Generatory i zamówienia", "Generators and orders", "Generatori e ordini")]] },
  { path: "/shop", name: W("Butik", "Boutique", "Boutique"), group: "shop", icon: "shop", shop: true, texts: "Shop", admin: [["/admin/products", W("Rzeczy", "Pieces", "Capi")], ["/admin/categories", W("Kategorie", "Categories", "Categorie")], ["/admin/discounts", W("Rabaty", "Discounts", "Sconti")]] },
  { path: "/drops", name: W("Dropy", "Drops", "Drop"), group: "shop", icon: "drops", section: "drops", shop: true, texts: "Drops" },
  { path: "/shop/sold", name: W("Archiwum sprzedanych", "Sold archive", "Archivio venduti"), group: "shop", icon: "shop", shop: true },
  { path: "/velvet", name: W("Velvet Rope", "Velvet Rope", "Velvet Rope"), group: "shop", icon: "star", shop: true, texts: "Velvet", admin: [["/admin/products", W("Rzeczy za sznurem", "Roped pieces", "Capi dietro il cordone")]] },
  { path: "/gifts", name: W("Prezenty", "Gift finder", "Regali"), group: "shop", icon: "gift", section: "gifts", texts: "Gifts" },
  { path: "/wardrobe", name: W("Astralna garderoba", "Astral wardrobe", "Guardaroba astrale"), group: "lab", icon: "star", texts: "Lab", admin: [["/admin/lab", W("Venus Lab", "Venus Lab", "Venus Lab")]] },
  { path: "/date-night", name: W("Randka (synastria stylu)", "Date night", "Date night"), group: "lab", icon: "star", texts: "Lab", admin: [["/admin/lab", W("Venus Lab", "Venus Lab", "Venus Lab")]] },
  { path: "/hunt", name: W("Poszukiwanie skarbów", "Treasure hunt", "Caccia al tesoro"), group: "lab", icon: "search", texts: "Lab", admin: [["/admin/lab", W("Prośby", "Requests", "Richieste")]] },
  { path: "/trade-in", name: W("Wymiana", "Trade-in", "Permuta"), group: "lab", icon: "orders", texts: "Lab", admin: [["/admin/lab", W("Prośby", "Requests", "Richieste")]] },
  { path: "/press", name: W("Prasa i współpraca", "Press and collaborations", "Stampa e collaborazioni"), group: "lab", icon: "journal", texts: "Press", admin: [["/admin/extras?tab=switches", W("Przełączniki", "Switches", "Interruttori")]] },
  { path: "/fitting", name: W("Przymierzalnia 3D", "3D fitting room", "Camerino 3D"), group: "lab", icon: "atelier", section: "fitting", texts: "Fitting", admin: [["/admin/hovapp", W("Rzeczy i opcje", "Pieces and options", "Capi e opzioni")]] },
  { path: "/scanner", name: W("Skaner", "Scanner", "Scanner"), group: "lab", icon: "search", section: "scanner", texts: "Scanner" },
  { path: "/hovapp", name: W("HOV APP", "HOV APP", "HOV APP"), group: "app", icon: "venus", texts: "HovApp", admin: [["/admin/hovapp", W("Aplikacja", "The app", "L'app")]] },
  { path: "/account", name: W("Konto", "Account", "Account"), group: "member", icon: "users", texts: "Account" },
  { path: "/account/club", name: W("Klub 4 Żywiołów", "4 Elements club", "Club 4 Elementi"), group: "member", icon: "star", texts: "Lab" },
  { path: "/privacy", name: W("Prywatność", "Privacy", "Privacy"), group: "legal", icon: "eye", admin: [["/admin/pages", W("Strony", "Pages", "Pagine")]] },
  { path: "/terms", name: W("Regulamin", "Terms", "Termini"), group: "legal", icon: "reading", admin: [["/admin/pages", W("Strony", "Pages", "Pagine")]] },
  { path: "/shipping", name: W("Wysyłka i zwroty", "Shipping and returns", "Spedizioni e resi"), group: "legal", icon: "orders", admin: [["/admin/pages", W("Strony", "Pages", "Pagine")]] },
];
const GROUPS: Record<Row["group"], L3> = { house: W("Dom", "House of Venus", "House of Venus"), sky: W("Niebo i wyrocznia", "Sky and oracle", "Cielo e oracolo"), shop: W("Butik", "Boutique", "Boutique"), lab: W("Venus Lab i narzędzia", "Venus Lab and tools", "Venus Lab e strumenti"), app: W("Aplikacja", "App", "App"), member: W("Konto", "Account", "Account"), legal: W("Strony prawne", "Legal pages", "Pagine legali") };
const T = {
  search: W("Szukaj strony…", "Search a page…", "Cerca una pagina…"), on: W("Włączona", "On", "Accesa"), off: W("Wyłączona", "Off", "Spenta"), always: W("Zawsze", "Always", "Sempre"),
  shopOff: W("sklep wyłączony", "shop off", "shop spento"), open: W("Otwórz", "Open", "Apri"), saved: W("Zapisano", "Saved", "Salvato"),
  count: W("stron włączonych", "pages on", "pagine accese"), lead: W("Każda strona serwisu w jednym miejscu: przełącznik, podgląd w trzech językach i miejsca, gdzie edytuje się jej teksty, obrazy i opcje.", "Every page of the site in one place: its switch, a preview in the three languages and where its texts, pictures and options are edited.", "Ogni pagina del sito in un posto: interruttore, anteprima nelle tre lingue e dove si modificano testi, immagini e opzioni."),
};

export function SiteMap({ sections: initial, shopEnabled }: { sections: Sections; shopEnabled: boolean }) {
  const loc = useLocale();
  const l = (["pl", "en", "it"] as const).find((x) => x === loc) ?? "en";
  const [sections, setSections] = useState(initial);
  const [q, setQ] = useState("");
  const [pending, start] = useTransition();
  const toast = useToast();
  const rows = useMemo(() => PAGES.filter((r) => !q || `${r.name.pl} ${r.name.en} ${r.name.it} ${r.path}`.toLowerCase().includes(q.toLowerCase())), [q]);
  const flip = (k: SectionKey) => {
    const next = { ...sections, [k]: !sections[k] };
    setSections(next);
    start(async () => {
      const r = await setSetting("sections", next);
      toast(r.ok ? T.saved[l] : r.error ?? "error", r.ok ? "ok" : "error");
    });
  };
  const isOn = (r: Row) => (r.shop && !shopEnabled ? false : r.section ? sections[r.section] : true);
  return (
    <div className="space-y-6">
      <p className="text-sm text-black/60 dark:text-white/60">{T.lead[l]}</p>
      <div className="flex flex-wrap items-center gap-3">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={T.search[l]} className={cn(inputClass, "max-w-sm")} />
        <span className="text-sm text-black/55">{PAGES.filter(isOn).length} / {PAGES.length} {T.count[l]}</span>
      </div>
      {(Object.keys(GROUPS) as Row["group"][]).map((g) => {
        const list = rows.filter((r) => r.group === g);
        if (!list.length) return null;
        return (
          <Card key={g} title={GROUPS[g][l]}>
            <ul className="divide-y divide-black/5 dark:divide-white/10">
              {list.map((r) => (
                <li key={r.path} className="flex flex-wrap items-center gap-3 py-3">
                  <span className={cn("flex h-9 w-9 items-center justify-center rounded-full border", isOn(r) ? "border-emerald-500/50 text-emerald-600" : "border-black/15 text-black/35")}><Icon name={r.icon} className="h-4 w-4" /></span>
                  <div className="min-w-40 flex-1">
                    <p className="text-sm font-medium">{r.name[l]}</p>
                    <p className="font-mono text-xs text-black/45 dark:text-white/45">{r.path}{r.shop && !shopEnabled ? ` · ${T.shopOff[l]}` : ""}</p>
                  </div>
                  {r.section ? (
                    <button type="button" disabled={pending} onClick={() => flip(r.section!)} className={cn("h-8 rounded-full px-3 text-xs font-medium", sections[r.section] ? "bg-emerald-600 text-white" : "bg-black/10 dark:bg-white/10")}>{sections[r.section] ? T.on[l] : T.off[l]}</button>
                  ) : (
                    <span className="h-8 rounded-full px-3 text-xs leading-8 text-black/45">{T.always[l]}</span>
                  )}
                  <div className="flex flex-wrap gap-1">
                    {(["pl", "en", "it"] as const).map((x) => (
                      <a key={x} href={`/${x}${r.path === "/" ? "" : r.path}`} target="_blank" rel="noreferrer" className="h-8 rounded-md border border-black/10 px-2 text-xs leading-8 uppercase hover:border-[#7A1E4E] dark:border-white/15">{x} ↗</a>
                    ))}
                    {r.texts && <Link href={`/admin/content?ns=${r.texts}`} className="h-8 rounded-md bg-black/5 px-2 text-xs leading-8 hover:bg-black/10 dark:bg-white/10">{TXT[l]}</Link>}
                    <Link href="/admin/media" className="h-8 rounded-md bg-black/5 px-2 text-xs leading-8 hover:bg-black/10 dark:bg-white/10">{IMG[l]}</Link>
                    {r.admin?.map(([href, label]) => <Link key={href + label.en} href={href} className="h-8 rounded-md bg-[#7A1E4E]/10 px-2 text-xs leading-8 text-[#7A1E4E] hover:bg-[#7A1E4E]/20 dark:text-[#E3A9C4]">{label[l]}</Link>)}
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        );
      })}
    </div>
  );
}
