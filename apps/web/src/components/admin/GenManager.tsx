"use client";
/**
 * Admin › AI › Generators: the reports the AI writes for the clients (site and HOV APP).
 * Products: texts in pl/en/it, price (PLN, EUR, crossed launch price), Venus Point, access, where it shows, the form
 * fields, which numbers the browser computes, the brief and the sections for the AI, the model chain of THIS product
 * (empty = Admin › AI › Text models › write), temperature, length, gift / voice / PDF / e-mail switches, limits.
 * Orders: mark paid, write again, cancel, refund (Venus Point go back). Reviews: approve or hide. Stats. Test run.
 * Saved in site_settings key `ai_gen` (setSetting). Defaults: lib/gen-defaults.json.
 */
import { useLocale } from "next-intl";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { setSetting } from "@/lib/save-setting";
import { aiModels, aiPing } from "@/lib/ai-client";
import { AI_PROVIDERS } from "@/lib/ai-settings";
import { cn } from "@/lib/cn";
import { GEN_AGAIN, GEN_DEFAULT, GEN_STATUS, LOOK_DEFAULT, gl, type GenLook, type GenField, type GenOrder, type GenProduct, type GenSettings, type GL } from "@/lib/gen";
import { genChain, genStart, genTest } from "@/lib/gen-client";
import { DefOpt, GenPolicyEditor, HX, ModelList, ModelPicker, optimizedModels } from "./GenPolicyEditor";
import { ReportTalks } from "./ReportTalks";
import { ReportPromptsCard } from "./ReportPromptsCard";
import { GenProblems, OrderDetail, StatusPill, stale, type Recovery } from "./GenProblems";
import { GenQuality, QualityMark, qualityOf } from "./GenQuality";
import { ReportPreview } from "./ReportPreview";
import { useLocale as useLc } from "next-intl";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useToast } from "./Toaster";
import { btnDanger, btnGhost, btnPrimary, Card, Field, inputClass, labelClass, textareaClass } from "./ui";
import { NumInput } from "@/components/ui/NumInput";

type Lang = "pl" | "en" | "it";
const TX = {
  pl: { lead: "Raporty pisane przez AI dla klientów, na stronie i w aplikacji. Każdy produkt ma własne teksty, ceny, pola formularza, instrukcje i własny łańcuch modeli.", on: "Generatory włączone", reviews: "Pokazuj opinie", launch: "Pokazuj przekreśloną cenę startową", save: "Zapisz", saved: "Zapisano", reset: "Domyślne", resetAll: "Wszystko domyślne", sure: "Na pewno?", tabs: { problems: "Problemy", products: "Produkty", rules: "Zasady AI", orders: "Zamówienia", talks: "Pytania i wyjaśnienia", reviews: "Opinie", stats: "Statystyki", quality: "Jakość", test: "Test", look: "Wygląd" }, add: "Nowy produkt", dup: "Duplikuj", del: "Usuń", active: "Aktywny", place: "Gdzie", site: "Strona", app: "Aplikacja", both: "Oba", order: "Kolejność", access: "Dostęp", free: "Darmowy dla wszystkich", account: "Darmowy z kontem", paid: "Płatny", pricePln: "Cena PLN", priceEur: "Cena EUR", oldPln: "Stara cena PLN", oldEur: "Stara cena EUR", credits: "Venus Point (0 = nie)", perDay: "Limit dziennie na osobę", icon: "Obraz karty (adres)", texts: "Teksty", title: "Tytuł", short: "Opis krótki", bullets: "Co zawiera (jedna linia = jeden punkt)", badge: "Plakietka (np. Nowość)", disclaimer: "Zastrzeżenie", fields: "Pola formularza", addField: "Dodaj pole", key: "Klucz", type: "Typ", req: "Wymagane", label: "Etykieta", calc: "Liczby liczone w przeglądarce", ai: "Instrukcje dla AI (po angielsku działa najlepiej)", brief: "Co ma napisać", sections: "Sekcje (jedna na linię)", words: "Słowa od–do", models: "Modele tego produktu (puste = łańcuch «write»)", addModel: "Dodaj model", catalogue: "Katalog", temp: "Temperatura", maxTok: "Max tokenów", minLen: "Min. znaków (0 = auto)", system: "Własny prompt systemowy (puste = domyślny House of Venus)", toggles: "Przełączniki", gift: "Opcja prezentu", voice: "Wybór formy (ona/on)", pdf: "PDF", email: "E-mail gdy gotowy", show: "Pokaż prompt", run: "Napisz próbny tekst", running: "Piszę…", ping: "Test", status: "Stan", all: "Wszystkie", markPaid: "Opłacone", again: "Napisz ponownie", cancel: "Anuluj", refund: "Zwrot", open: "Tekst", approve: "Zatwierdź", hide: "Ukryj", count: "Zamówienia", ready: "Gotowe", revenue: "Przychód", vp: "Venus Point", fail: "Błędy", input: "Dane próbne (JSON)", lang: "Język", empty: "Brak.", only: "Tylko ten model (opcjonalnie)", custom: "Własny", ownRules: "Zasady pisania tego produktu (puste = jak dom)", rulesLead: "Te zasady obowiązują wszystkie raporty i generacje. Każdy produkt może zmienić tylko to, co chce." },
  en: { lead: "Reports the AI writes for the clients, on the site and in the app. Every product has its own texts, prices, form fields, instructions and its own model chain.", on: "Generators on", reviews: "Show reviews", launch: "Show the crossed launch price", save: "Save", saved: "Saved", reset: "Default", resetAll: "All to defaults", sure: "Sure?", tabs: { problems: "Problems", products: "Products", rules: "AI rules", orders: "Orders", talks: "Questions and explanations", reviews: "Reviews", stats: "Stats", quality: "Quality", test: "Test", look: "Look" }, add: "New product", dup: "Duplicate", del: "Delete", active: "Active", place: "Where", site: "Site", app: "App", both: "Both", order: "Order", access: "Access", free: "Free for everyone", account: "Free with an account", paid: "Paid", pricePln: "Price PLN", priceEur: "Price EUR", oldPln: "Old price PLN", oldEur: "Old price EUR", credits: "Venus Point (0 = no)", perDay: "Daily limit per person", icon: "Card picture (address)", texts: "Texts", title: "Title", short: "Short text", bullets: "What's inside (one line = one point)", badge: "Badge (e.g. New)", disclaimer: "Disclaimer", fields: "Form fields", addField: "Add a field", key: "Key", type: "Type", req: "Required", label: "Label", calc: "Numbers computed in the browser", ai: "Instructions for the AI (English works best)", brief: "What to write", sections: "Sections (one per line)", words: "Words from–to", models: "Models of this product (empty = «write» chain)", addModel: "Add a model", catalogue: "Catalogue", temp: "Temperature", maxTok: "Max tokens", minLen: "Min characters (0 = auto)", system: "Own system prompt (empty = the House of Venus default)", toggles: "Switches", gift: "Gift option", voice: "Her / him choice", pdf: "PDF", email: "E-mail when ready", show: "Show the prompt", run: "Write a test text", running: "Writing…", ping: "Test", status: "Status", all: "All", markPaid: "Paid", again: "Write again", cancel: "Cancel", refund: "Refund", open: "Text", approve: "Approve", hide: "Hide", count: "Orders", ready: "Ready", revenue: "Revenue", vp: "Venus Point", fail: "Failures", input: "Test data (JSON)", lang: "Language", empty: "None.", only: "Only this model (optional)", custom: "Custom", ownRules: "Writing rules of this product (empty = like House of Venus)", rulesLead: "These rules apply to every report and generation. Each product may change only what it wants." },
  it: { lead: "Report che l'IA scrive per i clienti, sul sito e nell'app. Ogni prodotto ha i suoi testi, prezzi, campi del modulo, istruzioni e la sua catena di modelli.", on: "Generatori accesi", reviews: "Mostra le recensioni", launch: "Mostra il prezzo di lancio barrato", save: "Salva", saved: "Salvato", reset: "Predefinito", resetAll: "Tutto predefinito", sure: "Sicura?", tabs: { problems: "Problemi", products: "Prodotti", rules: "Regole IA", orders: "Ordini", talks: "Domande e spiegazioni", reviews: "Recensioni", stats: "Statistiche", quality: "Qualità", test: "Prova", look: "Aspetto" }, add: "Nuovo prodotto", dup: "Duplica", del: "Elimina", active: "Attivo", place: "Dove", site: "Sito", app: "App", both: "Entrambi", order: "Ordine", access: "Accesso", free: "Gratis per tutti", account: "Gratis con account", paid: "A pagamento", pricePln: "Prezzo PLN", priceEur: "Prezzo EUR", oldPln: "Prezzo vecchio PLN", oldEur: "Prezzo vecchio EUR", credits: "Venus Point (0 = no)", perDay: "Limite al giorno per persona", icon: "Immagine della scheda (indirizzo)", texts: "Testi", title: "Titolo", short: "Testo breve", bullets: "Cosa contiene (una riga = un punto)", badge: "Etichetta (es. Novità)", disclaimer: "Avvertenza", fields: "Campi del modulo", addField: "Aggiungi campo", key: "Chiave", type: "Tipo", req: "Obbligatorio", label: "Etichetta", calc: "Numeri calcolati nel browser", ai: "Istruzioni per l'IA (in inglese funziona meglio)", brief: "Cosa scrivere", sections: "Sezioni (una per riga)", words: "Parole da–a", models: "Modelli di questo prodotto (vuoto = catena «write»)", addModel: "Aggiungi modello", catalogue: "Catalogo", temp: "Temperatura", maxTok: "Token massimi", minLen: "Caratteri minimi (0 = auto)", system: "Prompt di sistema proprio (vuoto = quello di House of Venus)", toggles: "Interruttori", gift: "Opzione regalo", voice: "Scelta lei / lui", pdf: "PDF", email: "E-mail quando pronto", show: "Mostra il prompt", run: "Scrivi un testo di prova", running: "Scrivo…", ping: "Prova", status: "Stato", all: "Tutti", markPaid: "Pagato", again: "Riscrivi", cancel: "Annulla", refund: "Rimborso", open: "Testo", approve: "Approva", hide: "Nascondi", count: "Ordini", ready: "Pronti", revenue: "Incasso", vp: "Venus Point", fail: "Errori", input: "Dati di prova (JSON)", lang: "Lingua", empty: "Nessuno.", only: "Solo questo modello (facoltativo)", custom: "Personalizzato", ownRules: "Regole di scrittura di questo prodotto (vuoto = come House of Venus)", rulesLead: "Queste regole valgono per tutti i report e le generazioni. Ogni prodotto può cambiare solo ciò che vuole." },
};
const TYPES: GenField["t"][] = ["text", "name", "date", "time", "number", "textarea", "select", "city"];
const CALCS = ["matrix", "couple", "numerology", "year", "chinese", "name", "natal", "none"] as const;
const LANGS: Lang[] = ["pl", "en", "it"];

function Sw({ on, set, label }: { on: boolean; set: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => set(!on)} className="flex min-h-10 items-center gap-3 text-left text-sm">
      <span className={cn("relative inline-flex h-6 w-11 shrink-0 rounded-full transition", on ? "bg-[#B08D57]" : "bg-black/15 dark:bg-white/20")}><span className={cn("absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition", on && "translate-x-5")} /></span>
      <span>{label}</span>
    </button>
  );
}
function L3({ v, set, area, lang }: { v: GL; set: (v: GL) => void; area?: boolean; lang: Lang }) {
  const val = v?.[lang] ?? "";
  return area ? <textarea rows={4} className={textareaClass} value={val} onChange={(e) => set({ ...v, [lang]: e.target.value })} /> : <input className={inputClass} value={val} onChange={(e) => set({ ...v, [lang]: e.target.value })} />;
}

export function GenManager({ initial, banner }: { initial: GenSettings; banner?: string }) {
  const lc = useLocale();
  const locale = (["pl", "en", "it"].includes(lc) ? lc : "en") as Lang;
  const t = TX[locale];
  const toast = useToast();
  const [g, setG] = useState<GenSettings>(initial);
  const [sel, setSel] = useState<string>(Object.keys(initial.products)[0] ?? "");
  const [tab, setTab] = useState<"problems" | "products" | "rules" | "orders" | "talks" | "reviews" | "stats" | "quality" | "test" | "look">("products");
  const [focus, setFocus] = useState<string | null>(null);
  const [issues, setIssues] = useState(0);
  // ?g=problems&o=<order id> (links in the admin e-mails and notifications) opens that order's terminal.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.get("g") === "problems") { setTab("problems"); setFocus(q.get("o")); }
    // ?tab=<name> (admin search): open that tab.
    const tb = q.get("tab");
    if (tb && ["problems", "products", "rules", "orders", "talks", "reviews", "stats", "quality", "test", "look"].includes(tb)) setTab(tb as typeof tab);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const count = async () => {
      const sb = supabaseBrowser();
      const [{ count: n }, { count: m }, { count: r }] = await Promise.all([
        sb.from("gen_orders").select("id", { count: "exact", head: true }).in("status", ["retry", "failed"]).is("resolved_at", null),
        sb.from("gen_orders").select("id", { count: "exact", head: true }).eq("status", "generating").lt("updated_at", new Date(Date.now() - 240_000).toISOString()),
        sb.from("gen_orders").select("id", { count: "exact", head: true }).eq("refund_due", true),
      ]);
      setIssues((n ?? 0) + (m ?? 0) + (r ?? 0));
    };
    void count();
    const id = window.setInterval(() => void count(), 30000);
    return () => window.clearInterval(id);
  }, []);
  const [lang, setLang] = useState<Lang>(locale);
  const [pending, start] = useTransition();
  const save = (next = g) => start(async () => { const r = await setSetting("ai_gen", next); toast(r.ok ? t.saved : String(r.error ?? "error")); });
  const p = g.products[sel];
  const setP = (patch: Partial<GenProduct>) => setG((o) => ({ ...o, products: { ...o.products, [sel]: { ...o.products[sel]!, ...patch } } }));
  const keys = Object.entries(g.products).sort((a, b) => a[1].order - b[1].order);

  return (
    <div className="space-y-5">
      <Card>
        <p className="text-sm text-black/60 dark:text-white/60">{t.lead}</p>
        <div className="mt-4 flex flex-wrap gap-x-8 gap-y-2">
          <Sw on={g.on} set={(on) => setG({ ...g, on })} label={t.on} />
          <Sw on={g.showReviews} set={(showReviews) => setG({ ...g, showReviews })} label={t.reviews} />
          <Sw on={g.launch} set={(launch) => setG({ ...g, launch })} label={t.launch} />
        </div>
        <AgainFields g={g} set={(again) => setG({ ...g, again })} locale={locale} />
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" disabled={pending} onClick={() => save()} className={btnPrimary}>{t.save}</button>
          <button type="button" onClick={() => { if (confirm(t.sure)) { setG(GEN_DEFAULT); save(GEN_DEFAULT); } }} className={btnGhost}>{t.resetAll}</button>
        </div>
      </Card>
      <LiveWriting onOpen={(id) => { setFocus(null); setTab("problems"); window.setTimeout(() => setFocus(id), 0); }} />
      {issues > 0 && tab !== "problems" && (
        <button type="button" onClick={() => setTab("problems")} className="flex w-full items-center gap-3 rounded-2xl border border-red-400/50 bg-red-500/[0.07] px-4 py-3 text-left text-sm text-red-800 transition hover:bg-red-500/[0.12] dark:text-red-200">
          <span className="relative flex h-3 w-3 shrink-0"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-60" /><span className="relative inline-flex h-3 w-3 rounded-full bg-red-600" /></span>
          <span className="min-w-0 flex-1">{({ it: "{n} report con problemi: bloccati, in nuovo tentativo, non riusciti o da rimborsare. Tocca per vederli.", en: "{n} reports with problems: stuck, trying again, failed or to refund. Tap to see them.", pl: "{n} raportów z problemami: zablokowane, ponawiane, nieudane lub do zwrotu. Dotknij, aby zobaczyć." } as Record<string, string>)[locale]!.replace("{n}", String(issues))}</span>
          <span aria-hidden>→</span>
        </button>
      )}
      <div className="hov-scroll-x hov-tabs -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {(Object.keys(t.tabs) as (keyof typeof t.tabs)[]).map((k) => (
          <button key={k} type="button" onClick={() => setTab(k)} className={cn("h-10 shrink-0 rounded-full border px-4 text-[13px] whitespace-nowrap", tab === k ? "border-[#17151A] bg-[#17151A] text-white dark:border-[#C6A15B] dark:bg-[#C6A15B] dark:text-[#111014]" : "border-black/10 dark:border-white/15")}>{t.tabs[k]}{k === "problems" && issues > 0 && <span className="ml-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] text-white">{issues}</span>}</button>
        ))}
      </div>
      {tab === "problems" && <GenProblems g={g} focus={focus} recovery={g.recovery as Partial<Recovery> | undefined} onRecovery={(r) => { const next = { ...g, recovery: r }; setG(next); save(next); }} onProduct={(k) => { setSel(k); setTab("products"); window.scrollTo({ top: 0, behavior: "smooth" }); }} onRules={() => { setTab("rules"); window.scrollTo({ top: 0, behavior: "smooth" }); }} />}

      {tab === "products" && (
        <div className="grid gap-5 lg:grid-cols-[260px_1fr]">
          <div className="space-y-2">
            <ul className="hov-scroll-x flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
              {keys.map(([k, x]) => (
                <li key={k} className="shrink-0">
                  <button type="button" onClick={() => setSel(k)} className={cn("flex w-full min-w-44 items-center gap-3 rounded-lg border p-2 text-left text-sm", sel === k ? "border-[#B08D57] bg-[#B08D57]/10" : "border-black/10 dark:border-white/10", !x.active && "opacity-50")}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={x.icon} alt="" className="h-9 w-9 shrink-0 rounded-md bg-black/10 object-cover" onError={(e) => { (e.currentTarget as HTMLImageElement).style.visibility = "hidden"; }} />
                    <span className="min-w-0 truncate">{gl(x.title, locale) || k}</span>
                  </button>
                </li>
              ))}
            </ul>
            <button type="button" className={cn(btnGhost, "w-full")} onClick={() => { const k = `custom_${Date.now().toString(36)}`; setG((o) => ({ ...o, products: { ...o.products, [k]: { ...GEN_DEFAULT.products.first_letter!, access: "paid", title: { pl: "Nowy raport", en: "New report", it: "Nuovo report" }, order: keys.length + 1, calc: "none", fields: [] } } })); setSel(k); }}>+ {t.add}</button>
          </div>
          {p && <ProductEditor k={sel} p={p} setP={setP} others={keys.filter(([x]) => x !== sel).map(([x, v]) => ({ k: x, title: gl(v.title, lang) || x }))} copyTo={(to, patch) => setG((o) => { const prods = { ...o.products }; for (const x of to === "all" ? Object.keys(prods).filter((y) => y !== sel) : to) if (prods[x]) prods[x] = { ...prods[x]!, ...JSON.parse(JSON.stringify(typeof patch === "function" ? patch(prods[x]!) : patch)) }; return { ...o, products: prods }; })} lang={lang} setLang={setLang} t={t} onDup={() => { const k = `${sel}_copy${Math.floor(Math.random() * 99)}`; setG((o) => ({ ...o, products: { ...o.products, [k]: { ...p, order: p.order + 0.5 } } })); setSel(k); }} onDel={() => { if (!confirm(t.sure)) return; const n = { ...g.products }; delete n[sel]; setG({ ...g, products: n }); setSel(Object.keys(n)[0] ?? ""); }} onReset={GEN_DEFAULT.products[sel] ? () => setP(GEN_DEFAULT.products[sel]!) : undefined} onSave={() => save()} pending={pending} house={g.policy} onHouse={() => { setTab("rules"); window.scrollTo({ top: 0, behavior: "smooth" }); }} />}
        </div>
      )}
      {tab === "rules" && (
        <><Card>
          <p className="mb-5 text-sm text-black/60 dark:text-white/60">{t.rulesLead}</p>
          <GenPolicyEditor value={g.policy ?? {}} set={(policy) => setG((o) => ({ ...o, policy }))} onChain={p ? async () => { const r = await genChain(sel, p, g.policy); return r.ok ? (r.chain ?? []) : null; } : undefined} />
          <div className="sticky bottom-3 z-10 mt-6 flex justify-end"><button type="button" disabled={pending} onClick={() => save()} className={cn(btnPrimary, "shadow-lg")}>{t.save}</button></div>
        </Card>
        <ReportPromptsCard L={locale} value={g.prompts} onSave={(prompts) => { const next = { ...g, prompts }; setG(next); save(next); }} /></>
      )}
      {tab === "orders" && <Orders g={g} t={t} banner={banner} />}
      {tab === "talks" && <ReportTalks L={locale} titles={Object.fromEntries(Object.entries(g.products).map(([k, x]) => [k, gl(x.title, locale) || k]))} onOpen={(id) => { setFocus(null); setTab("problems"); window.setTimeout(() => setFocus(id), 0); }} />}
      {tab === "reviews" && <Reviews g={g} t={t} />}
      {tab === "stats" && <Stats g={g} t={t} />}
      {tab === "quality" && <GenQuality g={g} banner={banner} onSave={(quality) => { const next = { ...g, quality }; setG(next); save(next); }} />}
      {tab === "look" && <LookEditor look={g.look ?? LOOK_DEFAULT} set={(look) => setG((o) => ({ ...o, look }))} onSave={() => save()} pending={pending} />}
      {tab === "test" && p && <TestRun k={sel} p={p} t={t} keys={keys} setSel={setSel} />}
    </div>
  );
}

type T = (typeof TX)["en"];
function ProductEditor({ k, p, setP, lang, setLang, t, onDup, onDel, onReset, onSave, pending, house, onHouse, others, copyTo }: { others: { k: string; title: string }[]; copyTo: (to: string[] | "all", patch: Partial<GenProduct> | ((x: GenProduct) => Partial<GenProduct>)) => void; house?: GenSettings["policy"]; onHouse?: () => void; k: string; p: GenProduct; setP: (x: Partial<GenProduct>) => void; lang: Lang; setLang: (l: Lang) => void; t: T; onDup: () => void; onDel: () => void; onReset?: () => void; onSave: () => void; pending: boolean }) {
  const num = (v: string) => (Number.isFinite(Number(v)) ? Number(v) : 0);
  const setF = (i: number, x: Partial<GenField>) => setP({ fields: p.fields.map((f, j) => (j === i ? { ...f, ...x } : f)) });
  return (
    <div className="min-w-0 space-y-5">
      <Card title={`${gl(p.title, lang) || k} · ${k}`} action={<div className="flex flex-wrap gap-2"><button type="button" onClick={onDup} className={btnGhost}>{t.dup}</button>{onReset && <button type="button" onClick={onReset} className={btnGhost}>{t.reset}</button>}{!onReset && <button type="button" onClick={onDel} className={btnDanger}>{t.del}</button>}</div>}>
        <div className="flex flex-wrap gap-x-8 gap-y-2"><Sw on={p.active} set={(active) => setP({ active })} label={t.active} /></div>
        <div className="mt-4 grid grid-cols-2 items-end gap-3 sm:gap-4 lg:grid-cols-4">
          <label><span className={labelClass}>{t.place}</span><select className={inputClass} value={p.place} onChange={(e) => setP({ place: e.target.value as GenProduct["place"] })}><option value="both">{t.both}</option><option value="site">{t.site}</option><option value="app">{t.app}</option></select></label>
          <label><span className={labelClass}>{t.access}</span><select className={inputClass} value={p.access} onChange={(e) => setP({ access: e.target.value as GenProduct["access"] })}><option value="paid">{t.paid}</option><option value="account">{t.account}</option><option value="free">{t.free}</option></select></label>
          <label><span className={labelClass}>{t.order}</span><NumInput type="number" className={inputClass} value={p.order} onChange={(e) => setP({ order: num(e.target.value) })} /></label>
          <label><span className={labelClass}>{t.perDay}</span><NumInput type="number" className={inputClass} value={p.perDay} onChange={(e) => setP({ perDay: Math.max(1, num(e.target.value)) })} /></label>
          <label><span className={labelClass}>{t.pricePln}</span><NumInput type="number" className={inputClass} value={p.price.pln} onChange={(e) => setP({ price: { ...p.price, pln: num(e.target.value) } })} /></label>
          <label><span className={labelClass}>{t.priceEur}</span><NumInput type="number" className={inputClass} value={p.price.eur} onChange={(e) => setP({ price: { ...p.price, eur: num(e.target.value) } })} /></label>
          <label><span className={labelClass}>{t.oldPln}</span><NumInput type="number" className={inputClass} value={p.price.oldPln} onChange={(e) => setP({ price: { ...p.price, oldPln: num(e.target.value) } })} /></label>
          <label><span className={labelClass}>{t.oldEur}</span><NumInput type="number" className={inputClass} value={p.price.oldEur} onChange={(e) => setP({ price: { ...p.price, oldEur: num(e.target.value) } })} /></label>
          <label><span className={labelClass}>{t.credits}</span><NumInput type="number" className={inputClass} value={p.credits} onChange={(e) => setP({ credits: Math.max(0, num(e.target.value)) })} /></label>
          <label className="col-span-2 lg:col-span-3"><span className={labelClass}>{t.icon}</span><input className={inputClass} value={p.icon} onChange={(e) => setP({ icon: e.target.value })} /></label>
        </div>
      </Card>
      <Card title={t.texts} action={<div className="flex gap-1">{LANGS.map((l) => <button key={l} type="button" onClick={() => setLang(l)} className={cn("h-9 w-11 rounded-md border text-xs uppercase", lang === l ? "border-[#B08D57] bg-[#B08D57] text-white" : "border-black/10 dark:border-white/15")}>{l}</button>)}</div>}>
        <div className="grid gap-4">
          <label><span className={labelClass}>{t.title}</span><L3 v={p.title} set={(title) => setP({ title })} lang={lang} /></label>
          <label><span className={labelClass}>{t.short}</span><L3 v={p.short} set={(short) => setP({ short })} lang={lang} area /></label>
          <label><span className={labelClass}>{t.bullets}</span><L3 v={p.bullets} set={(bullets) => setP({ bullets })} lang={lang} area /></label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label><span className={labelClass}>{t.badge}</span><L3 v={p.badge} set={(badge) => setP({ badge })} lang={lang} /></label>
            <label><span className={labelClass}>{t.disclaimer}</span><L3 v={p.disclaimer} set={(disclaimer) => setP({ disclaimer })} lang={lang} /></label>
          </div>
        </div>
      </Card>
      <Card title={t.fields}>
        <ul className="space-y-3">
          {p.fields.map((f, i) => (
            <li key={i} className="grid gap-2 rounded-lg border border-black/10 p-3 sm:grid-cols-[110px_120px_1fr_auto] dark:border-white/10">
              <input className={inputClass} value={f.k} placeholder={t.key} onChange={(e) => setF(i, { k: e.target.value.replace(/[^a-z0-9_]/gi, "").slice(0, 24) })} />
              <select className={inputClass} value={f.t} onChange={(e) => setF(i, { t: e.target.value as GenField["t"] })}>{TYPES.map((x) => <option key={x}>{x}</option>)}</select>
              <input className={inputClass} placeholder={`${t.label} (${lang})`} value={f.l?.[lang] ?? ""} onChange={(e) => setF(i, { l: { ...f.l, [lang]: e.target.value } })} />
              <div className="flex items-center gap-1">
                <label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={!!f.req} onChange={(e) => setF(i, { req: e.target.checked })} />{t.req}</label>
                <button type="button" aria-label="up" disabled={!i} className="h-9 w-9 rounded-md border border-black/10 disabled:opacity-30 dark:border-white/10" onClick={() => { const a = [...p.fields]; [a[i - 1], a[i]] = [a[i]!, a[i - 1]!]; setP({ fields: a }); }}>↑</button>
                <button type="button" aria-label="remove" className="h-9 w-9 rounded-md border border-black/10 text-red-600 dark:border-white/10" onClick={() => setP({ fields: p.fields.filter((_, j) => j !== i) })}>×</button>
              </div>
              {/* Example inside the field and a help line under it, per language. */}
              <input className={cn(inputClass, "sm:col-span-2")} placeholder={`${FX[lang].ph} (${lang})`} value={f.ph?.[lang] ?? ""} onChange={(e) => setF(i, { ph: { pl: "", en: "", it: "", ...f.ph, [lang]: e.target.value } })} />
              <input className={cn(inputClass, "sm:col-span-2")} placeholder={`${FX[lang].help} (${lang})`} value={f.help?.[lang] ?? ""} onChange={(e) => setF(i, { help: { pl: "", en: "", it: "", ...f.help, [lang]: e.target.value } })} />
            </li>
          ))}
        </ul>
        <div className="mt-3 flex flex-wrap items-end gap-3">
          <button type="button" className={btnGhost} onClick={() => setP({ fields: [...p.fields, { k: `f${p.fields.length + 1}`, t: "text", l: { pl: "", en: "", it: "" } }] })}>+ {t.addField}</button>
          <label><span className={labelClass}>{t.calc}</span><select className={inputClass} value={p.calc} onChange={(e) => setP({ calc: e.target.value as GenProduct["calc"] })}>{CALCS.map((c) => <option key={c}>{c}</option>)}</select></label>
        </div>
      </Card>
      <Card title={t.ai}>
        <div className="grid gap-4">
          <label><span className={labelClass}>{t.brief}</span><textarea rows={5} className={textareaClass} value={p.brief} onChange={(e) => setP({ brief: e.target.value })} /></label>
          <label><span className={labelClass}>{t.sections}</span><textarea rows={6} className={textareaClass} value={p.sections} onChange={(e) => setP({ sections: e.target.value })} /></label>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <label><span className={labelClass}>{t.words}</span><div className="flex gap-2"><NumInput type="number" className={inputClass} value={p.words[0]} onChange={(e) => setP({ words: [num(e.target.value), p.words[1]] })} /><NumInput type="number" className={inputClass} value={p.words[1]} onChange={(e) => setP({ words: [p.words[0], num(e.target.value)] })} /></div></label>
            <label><span className={labelClass}>{t.temp}</span><NumInput type="number" step="0.05" min="0" max="1.5" className={inputClass} value={p.temperature} onChange={(e) => setP({ temperature: num(e.target.value) })} /></label>
            <label><span className={labelClass}>{t.maxTok}</span><NumInput type="number" className={inputClass} value={p.maxTokens} onChange={(e) => setP({ maxTokens: num(e.target.value) })} /></label>
            <label><span className={labelClass}>{t.minLen}</span><NumInput type="number" className={inputClass} value={p.minLength} onChange={(e) => setP({ minLength: num(e.target.value) })} /></label>
          </div>
          <label><span className={labelClass}>{t.system}</span><textarea rows={4} className={textareaClass} value={p.system} onChange={(e) => setP({ system: e.target.value })} /></label>
          <Chain models={p.models} set={(models) => setP({ models })} t={t} initial={GEN_DEFAULT.products[k]?.models ?? []} />
          <CopyBar others={others} onCopy={(to) => copyTo(to, { models: [...p.models] })} />
        </div>
      </Card>
      <Card title={t.ownRules}>
        <GenPolicyEditor own initial={GEN_DEFAULT.products[k]?.policy ?? {}} house={house} onHouse={onHouse} value={p.policy ?? {}} set={(policy) => setP({ policy })} onChain={async () => { const r = await genChain(k, p, undefined); return r.ok ? (r.chain ?? []) : null; }}
          copySlot={(f) => <CopyBar others={others} onCopy={(to) => copyTo(to, (x) => ({ policy: { ...(x.policy ?? {}), [f]: [...((p.policy ?? {})[f] ?? [])], ...(f === "models" ? { opts: { ...(x.policy?.opts ?? {}), ...(p.policy?.opts ?? {}) } } : {}) } }))} />} />
        <CopyBar others={others} onCopy={(to) => copyTo(to, { policy: JSON.parse(JSON.stringify(p.policy ?? {})) })} />
      </Card>
      <Card title={t.toggles}>
        <div className="flex flex-wrap gap-x-8 gap-y-2">
          <Sw on={p.gift} set={(gift) => setP({ gift })} label={t.gift} />
          <Sw on={p.voice} set={(voice) => setP({ voice })} label={t.voice} />
          <Sw on={p.pdf} set={(pdf) => setP({ pdf })} label={t.pdf} />
          <Sw on={p.email} set={(email) => setP({ email })} label={t.email} />
        </div>
      </Card>
      <div className="sticky bottom-3 z-10 flex justify-end max-sm:justify-center"><button type="button" disabled={pending} onClick={onSave} className={cn(btnPrimary, "shadow-lg max-sm:w-full max-sm:justify-center")}>{t.save}</button></div>
    </div>
  );
}

/** «Copy to every report» / «Copy to…» (choose the reports): the models or the rules of this report go to the others. Save after. */
function CopyBar({ others, onCopy }: { others: { k: string; title: string }[]; onCopy: (to: string[] | "all") => void }) {
  const lc = useLc();
  const T = ({ it: { all: "Copia su tutti gli altri report", some: "Copia su…", pick: "Scegli i report", go: "Copia", done: "Copiato: ricordati di salvare" }, en: { all: "Copy to every other report", some: "Copy to…", pick: "Choose the reports", go: "Copy", done: "Copied: remember to save" }, pl: { all: "Kopiuj do wszystkich raportów", some: "Kopiuj do…", pick: "Wybierz raporty", go: "Kopiuj", done: "Skopiowano: pamiętaj, aby zapisać" } } as const)[(["pl", "en", "it"].includes(lc) ? lc : "en") as "pl" | "en" | "it"];
  const [open, setOpen] = useState(false);
  const [sel, setSel] = useState<string[]>([]);
  const [ok, setOk] = useState(false);
  const done = () => { setOk(true); setTimeout(() => setOk(false), 2500); };
  return (
    <div className="mt-3">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={btnGhost} onClick={() => { if (confirm(`${T.all}?`)) { onCopy("all"); done(); } }}>⧉ {T.all}</button>
        <button type="button" className={btnGhost} onClick={() => setOpen(!open)}>⧉ {T.some} ▾</button>
        {ok && <span className="text-xs text-emerald-700 dark:text-emerald-300">✓ {T.done}</span>}
      </div>
      {open && (
        <div className="mt-2 rounded-xl border border-black/10 p-3 dark:border-white/10">
          <p className="mb-2 text-[11px] text-black/55 dark:text-white/55">{T.pick}</p>
          <div className="grid max-h-56 gap-1 overflow-y-auto sm:grid-cols-2">
            {others.map((o) => <label key={o.k} className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-[#B08D57]" checked={sel.includes(o.k)} onChange={(e) => setSel(e.target.checked ? [...sel, o.k] : sel.filter((x) => x !== o.k))} />{o.title}</label>)}
          </div>
          <button type="button" disabled={!sel.length} className={cn(btnPrimary, "mt-3")} onClick={() => { onCopy(sel); setSel([]); setOpen(false); done(); }}>{T.go} ({sel.length})</button>
        </div>
      )}
    </div>
  );
}

/** The model chain of one product: tried in order; the first that answers writes the report. */
function Chain({ models, set, t, initial }: { models: string[]; set: (m: string[]) => void; t: T; initial: string[] }) {
  const lc0 = useLc();
  const x = HX[(["pl", "en", "it"].includes(lc0) ? lc0 : "en") as keyof typeof HX];
  return (
    <ModelList label={t.models} list={models} set={set} t={{ add: t.addModel }} x={x} ping={t.ping}
      actions={<DefOpt x={x} onDef={() => set([...initial])} onOpt={async () => { const ms = await optimizedModels(4); if (!ms.length) { alert(x.optNone); return; } set(ms); }} />} />
  );
}

function Orders({ g, t, banner }: { g: GenSettings; t: T; banner?: string }) {
  const [rows, setRows] = useState<GenOrder[]>([]);
  const [st, setSt] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [pv, setPv] = useState<GenOrder | null>(null);
  const lcO = useLc();
  const load = async () => { let q = supabaseBrowser().from("gen_orders").select("*").order("created_at", { ascending: false }).limit(150); if (st) q = q.eq("status", st); const { data } = await q; setRows((data as GenOrder[] | null) ?? []); };
  useEffect(() => { void load(); const id = window.setInterval(() => void load(), 10000); return () => window.clearInterval(id); }, [st]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = async (id: string, s: string) => { await supabaseBrowser().rpc("gen_set_status", { p_id: id, p_status: s }); void load(); };
  return (
    <Card>
      <div className="hov-scroll-x hov-tabs -mx-1 mb-4 flex gap-2 overflow-x-auto px-1">
        {["", ...GEN_STATUS].map((s) => <button key={s} type="button" onClick={() => setSt(s)} className={cn("h-9 shrink-0 rounded-full border px-3 text-xs", st === s ? "border-[#B08D57] bg-[#B08D57] text-white" : "border-black/10 dark:border-white/15")}>{s || t.all}</button>)}
      </div>
      <BulkTests rows={rows} name={(r) => gl(g.products[r.product]?.title, lcO as "en") || r.product} reload={load} />
      {!rows.length && <p className="text-sm text-black/50">{t.empty}</p>}
      <ul className="space-y-2">
        {rows.map((r) => (
          <li key={r.id} className="rounded-lg border border-black/10 p-3 text-sm dark:border-white/10">
            <div className="flex flex-wrap items-center gap-2">
              <b>#{r.number}</b><span>{gl(g.products[r.product]?.title, "en") || r.product}</span>
              <StatusPill o={r} />
              {r.status === "ready" && r.body && g.quality?.on !== false && <QualityMark q={qualityOf(r, g)!} min={g.quality?.min} />}
              <span className="text-xs text-black/50 dark:text-white/50">{r.method} · {r.method === "credits" ? `${r.credits} VP` : r.method === "premium" ? "✦" : `${r.price} ${r.currency}`} · {r.email} · {new Date(r.created_at).toLocaleString()}</span>
              {r.is_test && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] text-amber-800">test</span>}
            </div>
            {r.error && <p className="mt-1 text-xs break-words text-red-600">{r.error}</p>}
            <div className="mt-2 flex flex-wrap gap-2">
              {r.status === "pending" && <button type="button" className={btnGhost} onClick={async () => { await set(r.id, "paid"); await genStart(r.id); void load(); }}>{t.markPaid}</button>}
              {(["ready", "failed", "paid", "retry", "cancelled"].includes(r.status) || stale(r)) && <button type="button" className={btnGhost} onClick={async () => { await genStart(r.id, true); void load(); }}>{t.again}</button>}
              <button type="button" className={cn(btnGhost, (stale(r) || r.status === "failed" || r.status === "retry") && "border-red-400/60 text-red-700 dark:text-red-300")} onClick={() => setInfo(info === r.id ? null : r.id)}>ⓘ Info</button>
              {r.body && <button type="button" className={cn(btnGhost, "border-[#B08D57]/60")} onClick={() => setPv(r)}>{({ it: "Anteprima e modifica", en: "Preview and edit", pl: "Podgląd i edycja" } as Record<string, string>)[lcO] ?? "Preview"}{r.edited_at ? " ✎" : ""}</button>}
              {r.body && <button type="button" className={btnGhost} onClick={() => setOpen(open === r.id ? null : r.id)}>{t.open}</button>}
              {r.status !== "cancelled" && r.status !== "refunded" && <button type="button" className={btnGhost} onClick={() => void set(r.id, "cancelled")}>{t.cancel}</button>}
              {r.status !== "refunded" && r.status !== "pending" && <button type="button" className={btnDanger} onClick={() => confirm(t.sure) && void set(r.id, "refunded")}>{t.refund}</button>}
            </div>
            {info === r.id && <div className="mt-3 border-t border-black/5 pt-3 dark:border-white/10"><OrderDetail o={r} g={g} reload={load} /></div>}
            {open === r.id && <pre className="mt-3 max-h-96 overflow-auto rounded-md bg-black/[0.03] p-3 text-xs whitespace-pre-wrap dark:bg-white/5">{r.body}</pre>}
          </li>
        ))}
      </ul>
      {pv && <ReportPreview o={pv} g={g} banner={banner} onClose={() => setPv(null)} onSaved={() => void load()} />}
    </Card>
  );
}

const BT = {
  open: { pl: "Napisz ponownie raporty testowe", en: "Write the test reports again", it: "Rigenera i report di prova" },
  lead: { pl: "Tylko raporty testowe, nigdy te kupione. Pisane są po kolei, a stary tekst zostaje zastąpiony.", en: "Only test reports, never bought ones. They are written one after the other and the old text is replaced.", it: "Solo i report di prova, mai quelli comprati. Vengono riscritti uno dopo l'altro e il testo vecchio viene sostituito." },
  all: { pl: "Zaznacz wszystkie", en: "Tick all", it: "Spunta tutti" }, go: { pl: "Napisz ponownie", en: "Write again", it: "Rigenera" }, stop: { pl: "Zatrzymaj", en: "Stop", it: "Ferma" },
  sure: { pl: "Napisać ponownie wybrane raporty testowe? Obecny tekst zostanie zastąpiony.", en: "Write the chosen test reports again? The present text will be replaced.", it: "Rigenerare i report di prova scelti? Il testo attuale verrà sostituito." },
  done: { pl: "Wysłane", en: "Sent", it: "Avviati" }, err: { pl: "błędy", en: "errors", it: "errori" },
} as const;
/** Idea 55: several test reports again in one go. Orders that are not tests never appear here. */
function BulkTests({ rows, name, reload }: { rows: GenOrder[]; name: (r: GenOrder) => string; reload: () => Promise<void> }) {
  const lc = useLc(), L = (["pl", "en", "it"].includes(lc) ? lc : "en") as "en";
  const list = rows.filter((r) => r.is_test === true && ["ready", "failed", "retry", "paid", "cancelled"].includes(r.status));
  const [open, setOpen] = useState(false), [sel, setSel] = useState<string[]>([]), [run, setRun] = useState<{ n: number; of: number; bad: number; on: boolean } | null>(null), halt = useRef(false);
  if (!list.length && !run) return null;
  const picked = list.filter((r) => sel.includes(r.id));
  const go = async () => {
    if (!picked.length || !confirm(BT.sure[L])) return;
    halt.current = false; let bad = 0;
    for (let i = 0; i < picked.length && !halt.current; i++) {
      setRun({ n: i, of: picked.length, bad, on: true });
      const r = await genStart(picked[i]!.id, true).catch(() => null);
      if (!r || r.ok === false) bad++;
      setRun({ n: i + 1, of: picked.length, bad, on: true });
      await new Promise((f) => setTimeout(f, 2500)); // Leaves the free models room to breathe.
    }
    setRun((x) => x && { ...x, on: false }); setSel([]); void reload();
  };
  return (
    <div className="mb-4 rounded-lg border border-black/10 p-3 dark:border-white/10">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-10 w-full items-center justify-between gap-3 text-left text-sm">{BT.open[L]} ({list.length})<span aria-hidden>{open ? "−" : "+"}</span></button>
      {open && <>
        <p className="mb-3 text-sm text-black/60 dark:text-white/60">{BT.lead[L]}</p>
        <label className="flex min-h-10 items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5 accent-[#B08D57]" checked={!!list.length && picked.length === list.length} onChange={(e) => setSel(e.target.checked ? list.map((r) => r.id) : [])} />{BT.all[L]}</label>
        <div className="max-h-64 overflow-y-auto border-y border-black/10 py-1 dark:border-white/10">{list.map((r) => <label key={r.id} className="flex min-h-10 items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5 shrink-0 accent-[#B08D57]" checked={sel.includes(r.id)} onChange={(e) => setSel(e.target.checked ? [...sel, r.id] : sel.filter((x) => x !== r.id))} /><span className="min-w-0 truncate">#{r.number} {name(r)} · {r.lang} · {r.status}</span></label>)}</div>
        <div className="mt-3 flex flex-wrap items-center gap-3"><button type="button" disabled={!picked.length || run?.on} onClick={() => void go()} className={btnPrimary}>{BT.go[L]} ({picked.length})</button>{run?.on && <button type="button" className={btnGhost} onClick={() => { halt.current = true; }}>{BT.stop[L]}</button>}{run && <span role="status" className="text-sm">{BT.done[L]}: {run.n}/{run.of}{run.bad ? ` · ${BT.err[L]}: ${run.bad}` : ""}</span>}</div>
      </>}
    </div>
  );
}

function Reviews({ g, t }: { g: GenSettings; t: T }) {
  const [rows, setRows] = useState<{ id: string; product: string; stars: number; body: string | null; name: string | null; approved: boolean; created_at: string }[]>([]);
  const load = async () => { const { data } = await supabaseBrowser().from("gen_reviews").select("*").order("created_at", { ascending: false }).limit(200); setRows((data as typeof rows | null) ?? []); };
  useEffect(() => { void load(); }, []);
  return (
    <Card>
      {!rows.length && <p className="text-sm text-black/50">{t.empty}</p>}
      <ul className="space-y-2">
        {rows.map((r) => (
          <li key={r.id} className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-black/10 p-3 text-sm dark:border-white/10">
            <div className="min-w-0"><p>{"★".repeat(r.stars)}{"☆".repeat(5 - r.stars)} · {gl(g.products[r.product]?.title, "en") || r.product}</p>{r.body && <p className="mt-1">{r.body}</p>}<p className="mt-1 text-xs text-black/50">{r.name}</p></div>
            <div className="flex gap-2">
              <button type="button" className={btnGhost} onClick={async () => { await supabaseBrowser().from("gen_reviews").update({ approved: !r.approved }).eq("id", r.id); void load(); }}>{r.approved ? t.hide : t.approve}</button>
              <button type="button" className={btnDanger} onClick={async () => { if (!confirm(t.sure)) return; await supabaseBrowser().from("gen_reviews").delete().eq("id", r.id); void load(); }}>{t.del}</button>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function Stats({ g, t }: { g: GenSettings; t: T }) {
  const [rows, setRows] = useState<GenOrder[]>([]);
  useEffect(() => { void supabaseBrowser().from("gen_orders").select("product,status,price,currency,credits,method,is_test,created_at").gte("created_at", new Date(Date.now() - 365 * 864e5).toISOString()).limit(5000).then(({ data }) => setRows((data as GenOrder[] | null) ?? [])); }, []);
  const by = useMemo(() => {
    const m: Record<string, { n: number; ready: number; fail: number; pln: number; eur: number; vp: number }> = {};
    for (const r of rows) {
      if (r.is_test) continue;
      const x = (m[r.product] ??= { n: 0, ready: 0, fail: 0, pln: 0, eur: 0, vp: 0 });
      x.n++;
      if (r.status === "ready") x.ready++;
      if (r.status === "failed") x.fail++;
      if (!["pending", "cancelled", "refunded"].includes(r.status)) { if (r.currency === "EUR") x.eur += Number(r.price); else x.pln += Number(r.price); x.vp += Number(r.credits); }
    }
    return Object.entries(m).sort((a, b) => b[1].n - a[1].n);
  }, [rows]);
  return (
    <Card>
      {!by.length && <p className="text-sm text-black/50">{t.empty}</p>}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">
          <thead><tr className="text-left text-[11px] tracking-[0.1em] text-black/50 uppercase dark:text-white/50"><th className="py-2">#</th><th>{t.count}</th><th>{t.ready}</th><th>{t.fail}</th><th>{t.revenue}</th><th>{t.vp}</th></tr></thead>
          <tbody>{by.map(([k, x]) => <tr key={k} className="border-t border-black/5 dark:border-white/10"><td className="py-2">{gl(g.products[k]?.title, "en") || k}</td><td>{x.n}</td><td>{x.ready}</td><td>{x.fail}</td><td>{x.pln.toFixed(0)} PLN{x.eur ? ` · ${x.eur.toFixed(0)} EUR` : ""}</td><td>{x.vp}</td></tr>)}</tbody>
        </table>
      </div>
    </Card>
  );
}

function TestRun({ k, p, t, keys, setSel }: { k: string; p: GenProduct; t: T; keys: [string, GenProduct][]; setSel: (k: string) => void }) {
  const [pk, setPk] = useState(false);
  const lcT = useLc();
  const xT = HX[(["pl", "en", "it"].includes(lcT) ? lcT : "en") as keyof typeof HX];
  const cn0 = (...a: string[]) => a.join(" ");
  const [lang, setLang] = useState<Lang>("pl");
  const [input, setInput] = useState(`{"name":"Anna","date":"1990-05-17","date2":"1988-11-02","year":"${new Date().getFullYear()}","brand":"Venus Atelier","surname":"Nowak","address":"12/4"}`);
  const [model, setModel] = useState("");
  const [out, setOut] = useState("");
  const [busy, setBusy] = useState(false);
  const go = async (show: boolean) => {
    setBusy(true); setOut("");
    let v: Record<string, string> = {};
    try { v = JSON.parse(input); } catch { /* keep empty */ }
    const { genCalc } = await import("@/lib/gen");
    const r = await genTest(k, p, { ...v, calc: genCalc(p.calc, v) }, lang, "f", model || undefined, show);
    setOut(r.ok ? (show ? `SYSTEM:\n${r.system}\n\nUSER:\n${r.prompt}` : `${r.model} · ${Math.round((r.ms ?? 0) / 1000)} s${r.cost != null ? ` · $${r.cost}` : ""}\n\n${r.text}`) : `✗ ${r.error}`);
    setBusy(false);
  };
  return (
    <Card>
      <div className="grid gap-4 sm:grid-cols-3">
        <label><span className={labelClass}>#</span><select className={inputClass} value={k} onChange={(e) => setSel(e.target.value)}>{keys.map(([x, y]) => <option key={x} value={x}>{gl(y.title, "en") || x}</option>)}</select></label>
        <label><span className={labelClass}>{t.lang}</span><select className={inputClass} value={lang} onChange={(e) => setLang(e.target.value as Lang)}>{LANGS.map((l) => <option key={l}>{l}</option>)}</select></label>
        <div><span className={labelClass}>{t.only}</span><div className="flex gap-2"><input className={cn0(inputClass, "min-w-0 flex-1")} placeholder="ovh:…" value={model} onChange={(e) => setModel(e.target.value)} /><button type="button" className={btnGhost} aria-label={xT.search} onClick={() => setPk(true)}>⌕</button></div>{pk && <ModelPicker prov0={model.split(":")[0] || "ovh"} x={xT} onClose={() => setPk(false)} onPick={(m) => { setModel(m); setPk(false); }} />}</div>
      </div>
      <label className="mt-4 block"><span className={labelClass}>{t.input}</span><textarea rows={3} className={textareaClass} value={input} onChange={(e) => setInput(e.target.value)} /></label>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" disabled={busy} onClick={() => void go(true)} className={btnGhost}>{t.show}</button>
        <button type="button" disabled={busy} onClick={() => void go(false)} className={btnPrimary}>{busy ? t.running : t.run}</button>
      </div>
      {out && <pre className="mt-4 max-h-[70vh] overflow-auto rounded-md bg-black/[0.03] p-3 text-xs whitespace-pre-wrap dark:bg-white/5">{out}</pre>}
    </Card>
  );
}

const LK = {
  title: { pl: "Wygląd raportów", en: "Look of the reports", it: "Aspetto dei report" },
  prev: { pl: "Podgląd na gotowym raporcie", en: "Preview on a finished report", it: "Anteprima su un report pronto" },
  prevH: { pl: "Najpierw Zapisz, potem otwórz podgląd: strona pokazuje raport z zapisanym wyglądem.", en: "Save first, then open the preview: the page shows the report with the saved look.", it: "Prima Salva, poi apri l'anteprima: la pagina mostra il report con l'aspetto salvato." },
  prevSite: { pl: "Otwórz na stronie", en: "Open on the site", it: "Apri sul sito" },
  prevApp: { pl: "Otwórz w aplikacji", en: "Open in the app", it: "Apri nell'app" },
  prevNone: { pl: "Brak gotowego raportu: napisz jeden w zakładce Test.", en: "No finished report yet: write one in the Test tab.", it: "Nessun report pronto: scrivine uno nella scheda Prova." },
  header: { pl: "Nagłówek raportu", en: "Report header", it: "Intestazione del report" },
  headerPic: { pl: "Ile widać obrazu w nagłówku (%)", en: "How much of the picture shows in the header (%)", it: "Quanto si vede l'immagine nell'intestazione (%)" },
  headerFade: { pl: "Obraz zanika od góry do dołu", en: "The picture fades from the top down", it: "L'immagine sfuma dall'alto verso il basso" },
  plate: { pl: "Tło pod napisami (prostokąt)", en: "Background under the texts (a plate)", it: "Sfondo sotto le scritte (riquadro)" },
  plateAlpha: { pl: "Krycie tła pod napisami (%)", en: "Opacity of the plate under the texts (%)", it: "Opacità dello sfondo sotto le scritte (%)" },
  plateColor: { pl: "Kolor tła pod napisami", en: "Colour of the plate", it: "Colore dello sfondo delle scritte" },
  titleColor: { pl: "Kolor tytułu", en: "Colour of the title", it: "Colore del titolo" },
  kickerColor: { pl: "Kolor małej linii nad tytułem", en: "Colour of the small line above the title", it: "Colore della riga piccola sopra il titolo" },
  logoColor: { pl: "Kolor logo", en: "Colour of the logo", it: "Colore del logo" },
  houseColour: { pl: "Kolor House of Venus (domyślny)", en: "House colour (default)", it: "Colore di House of Venus (predefinito)" },
  logoAlign: { pl: "Położenie logo", en: "Where the logo sits", it: "Posizione del logo" },
  textAlign: { pl: "Położenie napisów", en: "Where the texts sit", it: "Posizione delle scritte" },
  left: { pl: "Do lewej", en: "Left", it: "A sinistra" },
  center: { pl: "Na środku", en: "Centre", it: "Al centro" },
  right: { pl: "Do prawej", en: "Right", it: "A destra" },
  headerReset: { pl: "Nagłówek z obrazem: domyślne", en: "Header with picture: back to default", it: "Intestazione con immagine: torna al predefinito" },
  headerLogo: { pl: "Logo House of Venus na górze nagłówka", en: "House of Venus logo at the top of the header", it: "Logo House of Venus in alto nell'intestazione" },
  plain: { pl: "Gładki (domyślny, bez obrazu)", en: "Plain (default, no picture)", it: "Semplice (predefinito, senza immagine)" },
  image: { pl: "Rozjaśniony obraz raportu w tle, logo na górze", en: "The report picture lightened in the background, logo on top", it: "Immagine del report schiarita sullo sfondo, logo in alto" },
  chart: { pl: "Duży wykres w środku (matryca, kwadrat, koło zodiaku)", en: "Big chart in the middle (matrix, square, zodiac wheel)", it: "Grafico grande al centro (matrice, quadrato, ruota dello zodiaco)" },
  inText: { pl: "Małe obrazy w tekście, dobrane do rodzaju raportu", en: "Small pictures in the text, chosen by the kind of report", it: "Piccole immagini nel testo, scelte in base al tipo di report" },
  inTextMax: { pl: "Ile obrazów w tekście (maks.)", en: "How many pictures in the text (max)", it: "Quante immagini nel testo (max)" },
  explain: { pl: "Przycisk „Wyjaśnij prosto” pod sekcjami", en: "«Explain it simply» button under the sections", it: "Pulsante «Spiegamelo semplice» sotto le sezioni" },
  explainModel: { pl: "Model dla „Wyjaśnij prosto” (puste = te same modele co raport)", en: "Model for «Explain it simply» (empty = the same models as the report)", it: "Modello per «Spiegamelo semplice» (vuoto = gli stessi modelli del report)" },
  pdf: { pl: "Układ PDF i druku", en: "PDF and print layout", it: "Impaginazione PDF e stampa" },
  bannerH: { pl: "Wysokość banera na górze (pt)", en: "Top banner height (pt)", it: "Altezza del banner in alto (pt)" },
  flow: { pl: "Podział stron w PDF", en: "Page breaks in the PDF", it: "Cambi pagina nel PDF" },
  flowLinear: { pl: "Ciągły (domyślny): tekst płynie bez pustych miejsc, tytuł nigdy sam na dole strony, małe obrazy z boku, duże jako pasy", en: "Continuous (default): the text runs on with no empty space, a title never alone at the bottom, small pictures at the side, big ones as strips", it: "Continuo (predefinito): il testo scorre senza spazi vuoti, un titolo mai da solo in fondo, immagini piccole a lato, grandi a striscia" },
  stripH: { pl: "Wysokość pasów ze zdjęciem", en: "Height of the picture strips", it: "Altezza delle strisce con immagine" },
  flowSmart: { pl: "Sekcje na nowej stronie: tytuł nigdy sam na dole strony, cała sekcja na nowej stronie, jeśli się mieści", en: "Sections on a new page: a title never alone at the bottom, a whole section on a new page when it fits", it: "Sezioni su pagina nuova: un titolo mai da solo in fondo, una sezione intera su una pagina nuova se ci sta" },
  flowSection: { pl: "Każdy tytuł od nowej strony", en: "Every title on a new page", it: "Ogni titolo su una pagina nuova" },
  flowClassic: { pl: "Klasyczny (jak wcześniej)", en: "Classic (as before)", it: "Classico (come prima)" },
  cardW: { pl: "Szerokość kart (pt)", en: "Card width (pt)", it: "Larghezza delle carte (pt)" },
  titleSize: { pl: "Rozmiar tytułu (pt)", en: "Title size (pt)", it: "Grandezza del titolo (pt)" },
  imageMaxH: { pl: "Maks. wysokość obrazów w tekście (pt)", en: "Max height of pictures in the text (pt)", it: "Altezza massima delle immagini nel testo (pt)" },
  save: { pl: "Zapisz", en: "Save", it: "Salva" },
  reset: { pl: "Przywróć domyślne", en: "Back to default", it: "Torna al predefinito" },
} as const;

/** Admin › Reports › Look: the header, the pictures, «Explain it simply» and the PDF layout of every report. */
function LookEditor({ look, set, onSave, pending }: { look: GenLook; set: (l: GenLook) => void; onSave: () => void; pending: boolean }) {
  const loc = useLocale();
  const L = (["pl", "en", "it"].includes(loc) ? loc : "en") as "pl" | "en" | "it";
  const num = (k: keyof GenLook["pdf"], lo: number, hi: number) => (
    <label className="block text-xs">{LK[k][L]}<NumInput type="number" min={lo} max={hi} value={look.pdf[k]} onChange={(e) => set({ ...look, pdf: { ...look.pdf, [k]: Number(e.target.value) } })} className={cn(inputClass, "mt-1")} /></label>
  );
  // Preview (R28): the last finished reports, opened on the site or in the app with the saved look.
  const [ready, setReady] = useState<{ id: string; number: number; title: string | null; product: string }[] | null>(null);
  const [pick, setPick] = useState("");
  useEffect(() => { void supabaseBrowser().from("gen_orders").select("id,number,title,product").eq("status", "ready").order("ready_at", { ascending: false }).limit(12).then(({ data }) => { const r = (data as { id: string; number: number; title: string | null; product: string }[] | null) ?? []; setReady(r); setPick(r[0]?.id ?? ""); }); }, []);
  return (
    <Card title={LK.title[L]}>
      <div className="space-y-5">
        <div className="rounded-xl border border-[#C6A15B]/40 bg-[#C6A15B]/5 p-4">
          <p className="text-sm font-medium">{LK.prev[L]}</p>
          <p className="mt-1 text-xs text-black/55 dark:text-white/55">{LK.prevH[L]}</p>
          {ready && !ready.length ? <p className="mt-2 text-xs">{LK.prevNone[L]}</p> : (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <select className={cn(inputClass, "min-w-0 flex-1 sm:max-w-xs")} value={pick} onChange={(e) => setPick(e.target.value)}>
                {(ready ?? []).map((o) => <option key={o.id} value={o.id}>#{o.number} · {o.title || o.product}</option>)}
              </select>
              <a className={btnGhost} href={pick ? `/${loc}/account/reports/${pick}` : undefined} target="_blank" rel="noreferrer">{LK.prevSite[L]} ↗</a>
              <a className={btnGhost} href={pick ? `/${loc}/hovapp/reports/${pick}` : undefined} target="_blank" rel="noreferrer">{LK.prevApp[L]} ↗</a>
            </div>
          )}
        </div>
        <div>
          <p className="mb-2 text-xs text-black/55 dark:text-white/55">{LK.header[L]}</p>
          <div className="flex flex-wrap gap-2">
            {(["plain", "image"] as const).map((h) => (
              <button key={h} type="button" onClick={() => set({ ...look, header: h })} className={cn("rounded-xl border px-3 py-2 text-left text-sm", look.header === h ? "border-[#B08D57] bg-[#B08D57]/10" : "border-black/10 dark:border-white/15")}>
                <span className={cn("mb-2 block h-10 w-48 rounded-lg", h === "plain" ? "bg-[linear-gradient(160deg,#fbf6ee,#f3e8f3)]" : "bg-[linear-gradient(160deg,#efe4d8,#d9c3b3)]")} />
                {LK[h][L]}
              </button>
            ))}
          </div>
          {look.header === "image" && (
            <div className="mt-3 grid gap-3 rounded-xl border border-black/10 p-3 sm:grid-cols-2 dark:border-white/15">
              <label className="text-xs">{LK.headerPic[L]}
                <NumInput type="number" className={cn(inputClass, "mt-1")} min={5} max={100} value={look.headerPic} onChange={(e) => set({ ...look, headerPic: Math.min(100, Math.max(5, Number(e.target.value) || 35)) })} />
              </label>
              <label className="text-xs">{LK.plateAlpha[L]}
                <NumInput type="number" className={cn(inputClass, "mt-1")} min={0} max={100} value={look.plateAlpha} onChange={(e) => set({ ...look, plateAlpha: Math.min(100, Math.max(0, Number(e.target.value) || 0)) })} />
              </label>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={look.headerFade} onChange={(e) => set({ ...look, headerFade: e.target.checked })} />{LK.headerFade[L]}</label>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={look.plate} onChange={(e) => set({ ...look, plate: e.target.checked })} />{LK.plate[L]}</label>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={look.headerLogo} onChange={(e) => set({ ...look, headerLogo: e.target.checked })} />{LK.headerLogo[L]}</label>
              <span />
              {(["plateColor", "titleColor", "kickerColor", "logoColor"] as const).map((k) => (
                <div key={k} className="flex items-center justify-between gap-2 text-xs">
                  <span>{LK[k][L]}</span>
                  <span className="flex items-center gap-1.5">
                    <input type="color" value={look[k] || (k === "plateColor" ? "#FBF6EE" : k === "kickerColor" ? "#C6A15B" : "#1A1418")} onChange={(e) => set({ ...look, [k]: e.target.value })} className="h-8 w-10 cursor-pointer rounded border border-black/10 bg-transparent dark:border-white/15" />
                    <button type="button" className="h-8 rounded-md border border-black/10 px-2 dark:border-white/15" title={LK.houseColour[L]} onClick={() => set({ ...look, [k]: k === "plateColor" ? "#FBF6EE" : "" })}>↺</button>
                  </span>
                </div>
              ))}
              {(["logoAlign", "textAlign"] as const).map((k) => (
                <label key={k} className="text-xs">{LK[k][L]}
                  <select className={cn(inputClass, "mt-1")} value={look[k]} onChange={(e) => set({ ...look, [k]: e.target.value as "left" | "center" | "right" })}>
                    {(["left", "center", "right"] as const).map((x) => <option key={x} value={x}>{LK[x][L]}</option>)}
                  </select>
                </label>
              ))}
              <button type="button" className={cn(btnGhost, "sm:col-span-2")} onClick={() => set({ ...look, headerPic: LOOK_DEFAULT.headerPic, headerLogo: LOOK_DEFAULT.headerLogo, headerFade: LOOK_DEFAULT.headerFade, plate: LOOK_DEFAULT.plate, plateColor: LOOK_DEFAULT.plateColor, plateAlpha: LOOK_DEFAULT.plateAlpha, titleColor: "", kickerColor: "", logoColor: "", logoAlign: LOOK_DEFAULT.logoAlign, textAlign: LOOK_DEFAULT.textAlign })}>↺ {LK.headerReset[L]}</button>
            </div>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <Sw on={look.chart} set={(chart) => set({ ...look, chart })} label={LK.chart[L]} />
          <Sw on={look.inText} set={(inText) => set({ ...look, inText })} label={LK.inText[L]} />
          {look.inText && <label className="block w-60 text-xs">{LK.inTextMax[L]}<NumInput type="number" min={0} max={6} value={look.inTextMax} onChange={(e) => set({ ...look, inTextMax: Number(e.target.value) })} className={cn(inputClass, "mt-1")} /></label>}
          <Sw on={look.explain} set={(explain) => set({ ...look, explain })} label={LK.explain[L]} />
          {look.explain && <label className="block text-xs">{LK.explainModel[L]}<input value={look.explainModel} placeholder="provider:model" onChange={(e) => set({ ...look, explainModel: e.target.value })} className={cn(inputClass, "mt-1 font-mono")} /></label>}
        </div>
        <div>
          <p className="mb-2 text-xs text-black/55 dark:text-white/55">{LK.pdf[L]}</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{num("bannerH", 110, 220)}{num("cardW", 44, 120)}{num("titleSize", 18, 34)}{num("imageMaxH", 120, 420)}{num("stripH", 70, 200)}</div>
          <label className="mt-3 block text-xs">{LK.flow[L]}
            <select value={look.pdf.flow} onChange={(e) => set({ ...look, pdf: { ...look.pdf, flow: e.target.value as GenLook["pdf"]["flow"] } })} className={cn(inputClass, "mt-1")}>
              <option value="linear">{LK.flowLinear[L]}</option><option value="smart">{LK.flowSmart[L]}</option><option value="section">{LK.flowSection[L]}</option><option value="classic">{LK.flowClassic[L]}</option>
            </select>
          </label>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={pending} onClick={onSave} className={btnPrimary}>{LK.save[L]}</button>
          <button type="button" onClick={() => set(LOOK_DEFAULT)} className={btnGhost}>{LK.reset[L]}</button>
        </div>
      </div>
    </Card>
  );
}

/** At the top of HOV reports: the reports being written right now, live, each with a link to its terminal. */
function LiveWriting({ onOpen }: { onOpen: (id: string) => void }) {
  const loc = useLocale();
  const L = (["pl", "en", "it"].includes(loc) ? loc : "en") as "pl" | "en" | "it";
  const [rows, setRows] = useState<{ id: string; number: number; product: string; status: string; cur_model: string | null; chain_pos: number; updated_at: string; email: string | null }[]>([]);
  useEffect(() => {
    let on = true;
    const read = async () => {
      const { data } = await supabaseBrowser().from("gen_orders").select("id, number, product, status, cur_model, chain_pos, updated_at, email").in("status", ["paid", "generating", "retry"]).order("updated_at", { ascending: false }).limit(12);
      if (on) setRows((data ?? []) as typeof rows);
    };
    void read();
    const id = window.setInterval(() => void read(), 5000);
    return () => { on = false; window.clearInterval(id); };
  }, []);
  if (!rows.length) return null;
  const T = { title: { pl: "Teraz w pisaniu", en: "Being written now", it: "In scrittura adesso" }, open: { pl: "Terminal", en: "Terminal", it: "Terminale" }, retry: { pl: "nowa próba", en: "new try", it: "nuovo tentativo" } };
  return (
    <div className="rounded-2xl border border-[#B08D57]/40 bg-[#B08D57]/[0.06] p-4">
      <p className="mb-3 flex items-center gap-2 text-[11px] tracking-[0.2em] text-[#8A6A33] uppercase dark:text-[#C6A15B]"><span className="relative flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#B08D57] opacity-60" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#B08D57]" /></span>{T.title[L]} · {rows.length}</p>
      <ul className="space-y-2">
        {rows.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            <span className="font-mono">#{r.number}</span>
            <span className="min-w-0 truncate">{r.product}</span>
            <span className="min-w-0 truncate font-mono text-[11px] text-black/55 dark:text-white/55">{r.status === "retry" ? T.retry[L] : r.cur_model ? `${r.chain_pos + 1}. ${r.cur_model}` : r.status}</span>
            <span className="text-[11px] text-black/45 dark:text-white/45">{new Date(r.updated_at).toLocaleTimeString(loc, { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</span>
            <button type="button" onClick={() => onOpen(r.id)} className={cn(btnGhost, "ml-auto h-8 px-3 text-xs")}>{T.open[L]} →</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

const FX = {
  pl: { ph: "Przykład w polu", help: "Podpowiedź pod polem" },
  en: { ph: "Example inside the field", help: "Help line under the field" },
  it: { ph: "Esempio dentro il campo", help: "Aiuto sotto il campo" },
} as const;

/** Idea 48: the same report a year later (switch: Options › Reports › «The same report a year later»). */
function AgainFields({ g, set, locale }: { g: GenSettings; set: (a: NonNullable<GenSettings["again"]>) => void; locale: Lang }) {
  const t = { it: { h: "Lo stesso report, un anno dopo", n: "La cliente trova il suo vecchio report con i dati già scritti e lo sconto. 0% = nessuno sconto e nessun avviso.", d: "Dopo quanti giorni", p: "Sconto %", r: "Torna al predefinito" }, en: { h: "The same report, a year later", n: "The customer finds her old report with the details already filled in and the discount. 0% = no discount and no notice.", d: "After how many days", p: "Discount %", r: "Back to default" }, pl: { h: "Ten sam raport rok później", n: "Klientka widzi swój stary raport z wpisanymi już danymi i rabatem. 0% = bez rabatu i bez powiadomienia.", d: "Po ilu dniach", p: "Rabat %", r: "Wróć do domyślnych" } }[locale];
  const a = g.again ?? GEN_AGAIN;
  return (
    <div className="mt-5 border-t border-black/[0.06] pt-4 dark:border-white/10">
      <p className="text-[15px] font-medium">{t.h}</p>
      <p className="mt-1 max-w-3xl text-[14px] leading-relaxed text-black/60 dark:text-white/60">{t.n}</p>
      <div className="mt-3 flex flex-wrap items-end gap-3">
        <div className="w-40"><Field label={t.d}><NumInput type="number" min={30} max={730} value={a.days} onChange={(e) => set({ ...a, days: Math.min(730, Math.max(0, Math.round(Number(e.target.value) || 0))) })} className={inputClass} /></Field></div>
        <div className="w-32"><Field label={t.p}><NumInput type="number" min={0} max={90} value={a.percent} onChange={(e) => set({ ...a, percent: Math.min(90, Math.max(0, Math.round(Number(e.target.value) || 0))) })} className={inputClass} /></Field></div>
        <button type="button" onClick={() => set(GEN_AGAIN)} className={btnGhost}>{t.r}</button>
      </div>
    </div>
  );
}
