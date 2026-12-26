"use client";
import { SourceBadge } from "@/components/admin/SourceBadge";
import { NumInput } from "@/components/ui/NumInput";
import { useLocale } from "next-intl";
import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import { setSetting } from "@/lib/save-setting";
import { cn } from "@/lib/cn";
import { CHALLENGES_DEFAULT, EXTRAS_DEFAULT, type ExtrasSettings } from "@/lib/extras";
import { FEATURE_DEFS, type Features } from "@/lib/features";
import { UnusedList } from "./UnusedList";
import { usageName } from "@/lib/usage-names";
import { supabaseBrowser } from "@/lib/supabase/client";
import { FeaturesEditor } from "./FeaturesEditor";
import { useToast } from "./Toaster";
import { OwnInput } from "./OwnInput";
import { btnDanger, btnGhost, btnPrimary, Card, Field, inputClass, textareaClass } from "./ui";

type L = "pl" | "en" | "it";
type P3 = Record<L, string>;
const T = {
  tUsage: { pl: "Użycie", en: "Usage", it: "Utilizzo" },
  tAuctions: { pl: "Aukcje", en: "Auctions", it: "Aste" },
  tLooks: { pl: "Look tygodnia", en: "Look of the week", it: "Look della settimana" },
  tCal: { pl: "Kalendarz redakcyjny", en: "Editorial calendar", it: "Calendario editoriale" },
  tSettings: { pl: "Ustawienia", en: "Settings", it: "Impostazioni" },
  tSwitches: { pl: "Włączniki", en: "Switches", it: "Interruttori" },
  days: { pl: "dni", en: "days", it: "giorni" },
  uses: { pl: "użyć", en: "uses", it: "usi" },
  people: { pl: "osób", en: "people", it: "persone" },
  noUse: { pl: "Jeszcze nikt nie użył tych funkcji w tym okresie.", en: "Nobody has used these features in this period yet.", it: "Nessuno ha ancora usato queste funzioni in questo periodo." },
  theme: { pl: "Wygląd kafelków strony Extra", en: "Look of the Extra page tiles", it: "Aspetto delle schede della pagina Extra" },
  themeH: { pl: "Klasyczny = jednolite tło (jak dotąd). Ze zdjęciami = zdjęcie pojawia się od połowy kafelka, z płynnym przejściem od lewej do prawej. Zdjęcia: Obrazy › Strona Extra (zestawy 1, 2, 3 i Mix).", en: "Classic = plain background (as today). With pictures = a picture appears from the middle of the tile, fading in from left to right. Pictures: Images › Extra page (sets 1, 2, 3 and Mix).", it: "Classico = sfondo in tinta unita (come oggi). Con immagini = un'immagine compare da metà scheda, in dissolvenza da sinistra a destra. Immagini: Immagini › Pagina Extra (set 1, 2, 3 e Mix)." },
  themeC: { pl: "Klasyczny", en: "Classic", it: "Classico" },
  themeI: { pl: "Ze zdjęciami", en: "With pictures", it: "Con immagini" },
  picStart: { pl: "Gdzie zaczyna się zdjęcie (% szerokości kafelka od lewej)", en: "Where the picture starts (% of the tile width from the left)", it: "Da dove parte l'immagine (% della larghezza della scheda da sinistra)" },
  picVeil: { pl: "Delikatna zasłona za tekstem (tekst zawsze czytelny)", en: "Soft veil behind the text (the text always reads)", it: "Velo leggero dietro al testo (il testo si legge sempre)" },
  themePics: { pl: "Zmień zdjęcia", en: "Change the pictures", it: "Cambia le immagini" },
  share: { pl: "udział", en: "share", it: "quota" },
  activeDays: { pl: "dni aktywne", en: "active days", it: "giorni attivi" },
  usageLead: { pl: "Ile razy użyto każdej funkcji (strona i aplikacja). Zalogowana osoba liczy się najwyżej raz na 30 sekund.", en: "How many times each feature was used (site and app). A signed-in person counts at most once every 30 seconds.", it: "Quante volte è stata usata ogni funzione (sito e app). Una persona collegata conta al massimo una volta ogni 30 secondi." },
  abTitle: { pl: "Test A/B strony głównej", en: "Home page A/B test", it: "Test A/B della home" },
  abOff: { pl: "Test jest wyłączony (Włączniki › Test A/B strony głównej).", en: "The test is off (Switches › A/B test of the home page).", it: "Il test è spento (Interruttori › Test A/B della home)." },
  views: { pl: "Wyświetlenia", en: "Views", it: "Visite" },
  piece: { pl: "Kliknięcia w rzeczy", en: "Clicks on pieces", it: "Clic sui pezzi" },
  shop: { pl: "Kliknięcia w sklep", en: "Clicks on the shop", it: "Clic sul negozio" },
  reading: { pl: "Kliknięcia w odczyty", en: "Clicks on readings", it: "Clic sulle letture" },
  venusC: { pl: "Kliknięcia w Wenus", en: "Clicks on Venus", it: "Clic su Venere" },
  rate: { pl: "na 100 wyświetleń", en: "per 100 views", it: "ogni 100 visite" },
  newAuction: { pl: "Nowa aukcja", en: "New auction", it: "Nuova asta" },
  product: { pl: "Rzecz ze sklepu", en: "Piece from the shop", it: "Pezzo del negozio" },
  none: { pl: "— bez rzeczy (tylko tytuł i zdjęcie) —", en: "— no piece (title and image only) —", it: "— nessun pezzo (solo titolo e immagine) —" },
  title: { pl: "Tytuł", en: "Title", it: "Titolo" },
  image: { pl: "Zdjęcie (adres)", en: "Image (address)", it: "Immagine (indirizzo)" },
  note: { pl: "Opis", en: "Description", it: "Descrizione" },
  start: { pl: "Cena wywoławcza", en: "Starting price", it: "Prezzo di partenza" },
  step: { pl: "Minimalne przebicie", en: "Minimum raise", it: "Rilancio minimo" },
  currency: { pl: "Waluta", en: "Currency", it: "Valuta" },
  startsAt: { pl: "Początek", en: "Starts", it: "Inizio" },
  endsAt: { pl: "Koniec", en: "Ends", it: "Fine" },
  flash24: { pl: "⚡ Aukcja błyskawiczna: od teraz przez 24 godziny", en: "⚡ Flash auction: from now for 24 hours", it: "⚡ Asta lampo: da adesso per 24 ore" },
  extend: { pl: "Dogrywka (min, gdy ktoś licytuje na końcu)", en: "Extra time (min, when someone bids at the end)", it: "Recupero (min, se qualcuno rilancia alla fine)" },
  saveDraft: { pl: "Zapisz jako szkic", en: "Save as draft", it: "Salva come bozza" },
  saveLive: { pl: "Zapisz i opublikuj", en: "Save and publish", it: "Salva e pubblica" },
  publish: { pl: "Opublikuj", en: "Publish", it: "Pubblica" },
  cancel: { pl: "Anuluj aukcję", en: "Cancel the auction", it: "Annulla l'asta" },
  del: { pl: "Usuń", en: "Delete", it: "Elimina" },
  sure: { pl: "Kliknij jeszcze raz, aby potwierdzić", en: "Click again to confirm", it: "Clicca di nuovo per confermare" },
  bids: { pl: "Oferty", en: "Bids", it: "Offerte" },
  noBids: { pl: "Brak ofert.", en: "No bids yet.", it: "Ancora nessuna offerta." },
  winner: { pl: "Wygrywa", en: "Winner", it: "Vince" },
  noAuctions: { pl: "Brak aukcji. Utwórz pierwszą powyżej.", en: "No auctions yet. Create the first one above.", it: "Ancora nessuna asta. Crea la prima qui sopra." },
  st: { draft: { pl: "szkic", en: "draft", it: "bozza" }, live: { pl: "trwa", en: "live", it: "in corso" }, ended: { pl: "zakończona", en: "ended", it: "chiusa" }, cancelled: { pl: "anulowana", en: "cancelled", it: "annullata" } },
  looksLead: { pl: "Zdjęcia wysłane przez członków. Zatwierdzone są widoczne w Look tygodnia.", en: "Photos sent by members. Approved ones appear in Look of the week.", it: "Foto inviate dai membri. Quelle approvate compaiono nel Look della settimana." },
  pending: { pl: "Do sprawdzenia", en: "To check", it: "Da controllare" },
  approved: { pl: "Zatwierdzone", en: "Approved", it: "Approvati" },
  hidden: { pl: "Ukryte", en: "Hidden", it: "Nascosti" },
  approve: { pl: "Zatwierdź", en: "Approve", it: "Approva" },
  hide: { pl: "Ukryj", en: "Hide", it: "Nascondi" },
  votes: { pl: "głosów", en: "votes", it: "voti" },
  noLooks: { pl: "Nic tutaj.", en: "Nothing here.", it: "Niente qui." },
  week: { pl: "Tydzień", en: "Week", it: "Settimana" },
  add: { pl: "Dodaj", en: "Add", it: "Aggiungi" },
  day: { pl: "Dzień", en: "Day", it: "Giorno" },
  kind: { pl: "Rodzaj", en: "Kind", it: "Tipo" },
  status: { pl: "Stan", en: "Status", it: "Stato" },
  link: { pl: "Link (opcjonalnie)", en: "Link (optional)", it: "Link (facoltativo)" },
  kinds: { journal: { pl: "Dziennik", en: "Journal", it: "Diario" }, newsletter: { pl: "Newsletter", en: "Newsletter", it: "Newsletter" }, drop: { pl: "Drop", en: "Drop", it: "Drop" }, social: { pl: "Social", en: "Social", it: "Social" }, event: { pl: "Wydarzenie", en: "Event", it: "Evento" }, other: { pl: "Inne", en: "Other", it: "Altro" } },
  stati: { idea: { pl: "pomysł", en: "idea", it: "idea" }, draft: { pl: "szkic", en: "draft", it: "bozza" }, ready: { pl: "gotowe", en: "ready", it: "pronto" }, done: { pl: "zrobione", en: "done", it: "fatto" } },
  emptyMonth: { pl: "Nic zaplanowanego w tym miesiącu.", en: "Nothing planned this month.", it: "Niente in programma questo mese." },
  reset: { pl: "Domyślne", en: "Default", it: "Predefinito" },
  resetAll: { pl: "Przywróć wszystkie ustawienia domyślne", en: "Back to all defaults", it: "Torna a tutti i valori predefiniti" },
  save: { pl: "Zapisz", en: "Save", it: "Salva" },
  saved: { pl: "Zapisano", en: "Saved", it: "Salvato" },
  holdMinutes: { pl: "Minuty rezerwacji w koszyku", en: "Minutes a piece is held in the basket", it: "Minuti di riserva nel carrello" },
  watchersFrom: { pl: "Pokaż „ogląda N osób” od", en: "Show “N people are looking” from", it: "Mostra «N persone guardano» da" },
  birthdayDays: { pl: "Ważność kodu urodzinowego (dni)", en: "Birthday code valid for (days)", it: "Validità del codice di compleanno (giorni)" },
  venusDaysBefore: { pl: "E-mail o zmianie znaku Wenus: dni wcześniej", en: "Venus sign change e-mail: days before", it: "Email del cambio di segno di Venere: giorni prima" },
  lookAuto: { pl: "Look tygodnia publikowane od razu (bez zatwierdzania)", en: "Looks of the week public at once (no approval)", it: "Look della settimana pubblicati subito (senza approvazione)" },
  audioRate: { pl: "Szybkość czytania horoskopu audio", en: "Audio horoscope reading speed", it: "Velocità di lettura dell'oroscopo audio" },
  giftMinDays: { pl: "Prezent: najwcześniej za (dni)", en: "Gift: earliest in (days)", it: "Regalo: al più presto tra (giorni)" },
  giftMaxDays: { pl: "Prezent: najpóźniej za (dni)", en: "Gift: latest in (days)", it: "Regalo: al più tardi tra (giorni)" },
  abShare: { pl: "Test A/B: procent osób z wersją B", en: "A/B test: share of people with version B (%)", it: "Test A/B: percentuale di persone con la versione B" },
  abVariant: { pl: "Co zmienia wersja B", en: "What version B changes", it: "Cosa cambia la versione B" },
  vShop: { pl: "Sklep zaraz pod hero", en: "Shop right under the hero", it: "Negozio subito sotto l'hero" },
  vVenus: { pl: "Wenus i kalkulator zaraz pod hero", en: "Venus and the calculator right under the hero", it: "Venere e calcolatore subito sotto l'hero" },
  vQuiet: { pl: "Spokojny początek (bez hero i paska)", en: "Quiet start (no hero, no ribbon)", it: "Inizio tranquillo (senza hero e senza nastro)" },
  challenges: { pl: "Wyzwania miesiąca (puste = wbudowane)", en: "Challenges of the month (empty = built-in)", it: "Sfide del mese (vuote = quelle incluse)" },
  month: { pl: "Miesiąc", en: "Month", it: "Mese" },
} as const;
const tr = (x: P3, l: L) => x[l];

type Auction = { id: string; product_id: string | null; title: string; image: string | null; note: Record<string, string> | null; start_price: number; min_step: number; currency: "PLN" | "EUR"; starts_at: string; ends_at: string; extend_minutes: number; status: "draft" | "live" | "ended" | "cancelled"; winner_id: string | null; win_amount: number | null };
type Bid = { id: number; auction_id: string; user_id: string; amount: number; created_at: string };
type Look = { id: string; user_id: string; image: string; caption: string | null; week: string; status: "pending" | "approved" | "hidden"; created_at: string };
type Ed = { id: number; day: string; kind: string; title: string; note: string | null; status: string; link: string | null };
type Prod = { id: string; title: string; images: string[] | null; price: number | null; status: string };

const local = (iso: string) => { const d = new Date(iso); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };

/** Admin › Extras: usage of the extra features, the home A/B test, auctions, looks, the editorial calendar and their settings. */
export function ExtrasAdmin({ initial, features }: { initial: ExtrasSettings; features: Features }) {
  const loc = useLocale();
  const l = (["pl", "en", "it"].includes(loc) ? loc : "en") as L;
  const toast = useToast();
  const sb = useMemo(() => supabaseBrowser(), []);
  const [tab, setTab] = useState<"usage" | "unused" | "auctions" | "looks" | "cal" | "settings" | "switches">("usage");
  // ?tab=<name> (admin search) opens a tab; #f-<switch> opens the switches and shows that switch.
  useEffect(() => {
    const tb = new URLSearchParams(window.location.search).get("tab");
    if (tb && ["usage", "unused", "auctions", "looks", "cal", "settings", "switches"].includes(tb)) setTab(tb as typeof tab);
    else if (window.location.hash.startsWith("#f-")) setTab("switches");
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [sure, setSure] = useState("");
  const twice = (id: string) => { if (sure !== id) { setSure(id); toast(tr(T.sure, l), "ok"); return false; } setSure(""); return true; };
  const fmtDate = (d: string) => new Intl.DateTimeFormat(loc, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(d));

  // ——— Usage ———
  const [days, setDays] = useState(30);
  const [stats, setStats] = useState<{ feature: string; day: string; n: number; people: number }[]>([]);
  useEffect(() => { if (tab === "usage") void sb.rpc("feature_stats", { p_days: days }).then(({ data }) => setStats((data ?? []) as typeof stats)); }, [tab, days, sb]);
  const totals = useMemo(() => {
    const m = new Map<string, { n: number; people: number; byDay: Map<string, number> }>();
    for (const r of stats) {
      if (r.feature.startsWith("ab:")) continue;
      const x = m.get(r.feature) ?? { n: 0, people: 0, byDay: new Map() };
      x.n += Number(r.n); x.people += Number(r.people); x.byDay.set(r.day, (x.byDay.get(r.day) ?? 0) + Number(r.n));
      m.set(r.feature, x);
    }
    return [...m.entries()].sort((a, b) => b[1].n - a[1].n);
  }, [stats]);
  const ab = useMemo(() => {
    const c = (k: string) => stats.filter((r) => r.feature === k).reduce((s, r) => s + Number(r.n), 0);
    return (["a", "b"] as const).map((v) => ({ v, view: c(`ab:${v}:view`), piece: c(`ab:${v}:piece`), shop: c(`ab:${v}:shop`), reading: c(`ab:${v}:reading`), venus: c(`ab:${v}:venus`) }));
  }, [stats]);
  const label = (k: string) => FEATURE_DEFS.find((f) => f.key === k)?.label[l] ?? usageName(k, l);
  // A readable bar: this feature's uses against the most used one, with its share of all uses and the days it was used.
  const spark = (byDay: Map<string, number>, n: number, max: number, all: number) => (
    <span className="flex w-full min-w-0 items-center gap-2 sm:w-56">
      <span className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-black/5 dark:bg-white/10" title={`${n}`}>
        <span className="block h-full rounded-full bg-gradient-to-r from-[#C6A15B] to-[#8A6A33]" style={{ width: `${Math.max(4, Math.round((n / Math.max(1, max)) * 100))}%` }} />
      </span>
      <span className="shrink-0 text-[11px] text-black/50 dark:text-white/50">{all ? Math.round((n / all) * 100) : 0}% · {[...byDay.values()].filter((v) => v > 0).length} {tr(T.activeDays, l)}</span>
    </span>
  );

  // ——— Auctions ———
  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [bids, setBids] = useState<Bid[]>([]);
  const [prods, setProds] = useState<Prod[]>([]);
  const [openA, setOpenA] = useState("");
  const blank = () => ({ product_id: "", title: "", image: "", note: { pl: "", en: "", it: "" }, start_price: 100, min_step: 10, currency: "PLN" as "PLN" | "EUR", starts_at: local(new Date().toISOString()), ends_at: local(new Date(Date.now() + 2 * 864e5).toISOString()), extend_minutes: 5 });
  const [af, setAf] = useState(blank());
  const loadA = useCallback(async () => {
    const [{ data: a }, { data: b }, { data: p }] = await Promise.all([
      sb.from("auctions").select("*").order("created_at", { ascending: false }).limit(60),
      sb.from("auction_bids").select("id, auction_id, user_id, amount, created_at").order("amount", { ascending: false }).limit(500),
      sb.from("products").select("id, title, images, price, status").in("status", ["available", "reserved"]).order("created_at", { ascending: false }).limit(300),
    ]);
    setAuctions((a ?? []) as Auction[]); setBids((b ?? []) as Bid[]); setProds((p ?? []) as Prod[]);
  }, [sb]);
  useEffect(() => { if (tab === "auctions") void loadA(); }, [tab, loadA]);
  const saveAuction = async (status: "draft" | "live") => {
    const p = prods.find((x) => x.id === af.product_id);
    const row = {
      product_id: af.product_id || null, title: (af.title || p?.title || "").slice(0, 160), image: af.image || p?.images?.[0] || null, note: af.note,
      start_price: Math.max(0, Number(af.start_price) || 0), min_step: Math.max(1, Number(af.min_step) || 1), currency: af.currency,
      starts_at: new Date(af.starts_at).toISOString(), ends_at: new Date(af.ends_at).toISOString(), extend_minutes: Math.min(30, Math.max(0, Number(af.extend_minutes) || 0)), status,
    };
    if (!row.title) return toast(tr(T.title, l), "error");
    if (new Date(row.ends_at) <= new Date(row.starts_at)) return toast(tr(T.endsAt, l), "error");
    const { error } = await sb.from("auctions").insert(row);
    toast(error ? error.message : tr(T.saved, l), error ? "error" : "ok");
    if (!error) { setAf(blank()); void loadA(); }
  };
  const setStatus = async (a: Auction, status: Auction["status"]) => {
    const patch: Partial<Auction> = { status };
    if (status === "live" && new Date(a.starts_at) > new Date()) patch.starts_at = new Date().toISOString();
    const { error } = await sb.from("auctions").update(patch).eq("id", a.id);
    toast(error ? error.message : tr(T.saved, l), error ? "error" : "ok");
    void loadA();
  };
  const delAuction = async (a: Auction) => { if (!twice(a.id)) return; const { error } = await sb.from("auctions").delete().eq("id", a.id); toast(error ? error.message : "✓", error ? "error" : "ok"); void loadA(); };

  // ——— Looks ———
  const [looks, setLooks] = useState<Look[]>([]);
  const [votes, setVotes] = useState<Record<string, number>>({});
  const [lf, setLf] = useState<Look["status"]>("pending");
  const loadL = useCallback(async () => {
    const { data } = await sb.from("looks").select("id, user_id, image, caption, week, status, created_at").eq("status", lf).order("created_at", { ascending: false }).limit(120);
    const list = (data ?? []) as Look[];
    setLooks(list);
    if (list.length) {
      const { data: v } = await sb.from("look_votes").select("look_id").in("look_id", list.map((x) => x.id));
      const c: Record<string, number> = {};
      for (const r of (v ?? []) as { look_id: string }[]) c[r.look_id] = (c[r.look_id] ?? 0) + 1;
      setVotes(c);
    }
  }, [sb, lf]);
  useEffect(() => { if (tab === "looks") void loadL(); }, [tab, loadL]);
  const setLook = async (x: Look, status: Look["status"]) => { const { error } = await sb.from("looks").update({ status }).eq("id", x.id); toast(error ? error.message : "✓", error ? "error" : "ok"); void loadL(); };
  const delLook = async (x: Look) => {
    if (!twice(x.id)) return;
    await sb.from("looks").delete().eq("id", x.id);
    const path = x.image.split("/media/")[1];
    if (path) await sb.storage.from("media").remove([decodeURIComponent(path)]);
    void loadL();
  };

  // ——— Editorial calendar ———
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [eds, setEds] = useState<Ed[]>([]);
  const [ef, setEf] = useState({ day: new Date().toISOString().slice(0, 10), kind: "journal", title: "", note: "", status: "idea", link: "" });
  const loadE = useCallback(async () => {
    const [y, m] = month.split("-").map(Number) as [number, number];
    const end = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
    const { data } = await sb.from("editorial_items").select("id, day, kind, title, note, status, link").gte("day", `${month}-01`).lte("day", end).order("day").order("id");
    setEds((data ?? []) as Ed[]);
  }, [sb, month]);
  useEffect(() => { if (tab === "cal") void loadE(); }, [tab, loadE]);
  const addEd = async () => {
    if (!ef.title.trim()) return;
    const { error } = await sb.from("editorial_items").insert({ ...ef, title: ef.title.trim().slice(0, 160), note: ef.note.trim() || null, link: ef.link.trim() || null });
    toast(error ? error.message : "✓", error ? "error" : "ok");
    if (!error) { setEf({ ...ef, title: "", note: "", link: "" }); void loadE(); }
  };
  const cycle = async (e: Ed) => { const order = ["idea", "draft", "ready", "done"]; const next = order[(order.indexOf(e.status) + 1) % order.length]; await sb.from("editorial_items").update({ status: next }).eq("id", e.id); void loadE(); };
  const delEd = async (e: Ed) => { if (!twice(`e${e.id}`)) return; await sb.from("editorial_items").delete().eq("id", e.id); void loadE(); };
  const shiftMonth = (d: number) => { const [y, m] = month.split("-").map(Number) as [number, number]; const n = new Date(Date.UTC(y, m - 1 + d, 1)); setMonth(n.toISOString().slice(0, 7)); };

  // ——— Settings ———
  const [s, setS] = useState<ExtrasSettings>(initial);
  const [pending, start] = useTransition();
  const save = (v: ExtrasSettings) => start(async () => { const r = await setSetting("extras", v); toast(r.ok ? tr(T.saved, l) : r.error, r.ok ? "ok" : "error"); if (r.ok) setS(v); });
  const numF = (k: "picStart" | "holdMinutes" | "watchersFrom" | "birthdayDays" | "venusDaysBefore" | "giftMinDays" | "giftMaxDays" | "audioRate", min: number, max: number, step = 1) => (
    <Field label={tr(T[k], l)}>
      <span className="flex gap-2">
        <NumInput type="number" min={min} max={max} step={step} className={inputClass} value={s[k]} onChange={(e) => setS({ ...s, [k]: Number(e.target.value) })} />
        <button type="button" className={cn(btnGhost, "shrink-0 px-3 text-xs")} disabled={s[k] === EXTRAS_DEFAULT[k]} onClick={() => setS({ ...s, [k]: EXTRAS_DEFAULT[k] })}>{tr(T.reset, l)}</button>
      </span>
    </Field>
  );

  const TABS = [["usage", T.tUsage], ...(features.unusedList !== false ? [["unused", { pl: "Czego nikt nie otwiera", en: "What nobody opens", it: "Che cosa non apre nessuno" }] as const] : []), ["auctions", T.tAuctions], ["looks", T.tLooks], ["cal", T.tCal], ["settings", T.tSettings], ["switches", T.tSwitches]] as const;
  const stChip = (st: string) => cn("rounded-full px-2 py-0.5 text-[10px] tracking-[0.1em] uppercase", st === "live" || st === "approved" || st === "done" ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : st === "cancelled" || st === "hidden" ? "bg-red-500/10 text-red-700 dark:text-red-300" : "bg-black/5 text-black/55 dark:bg-white/10 dark:text-white/55");

  return (
    <div className="space-y-6">
      <div role="tablist" className="flex flex-wrap gap-2">
        {TABS.map(([k, lab]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cn("min-h-10 rounded-full border px-4 text-center text-xs leading-snug", tab === k ? "border-[#17151A] bg-[#17151A] text-white dark:border-[#C6A15B] dark:bg-[#C6A15B] dark:text-black" : "border-black/10 dark:border-white/15")}>{tr(lab, l)}</button>
        ))}
      </div>

      {tab === "unused" && <UnusedList features={features} />}
      {tab === "usage" && (
        <>
          <Card title={tr(T.abTitle, l)}>
            {!features.abHome ? <p className="text-sm text-black/55 dark:text-white/55">{tr(T.abOff, l)}</p> : (
              <div className="grid gap-4 sm:grid-cols-2">
                {ab.map((x) => (
                  <div key={x.v} className="rounded-lg border border-black/10 p-4 dark:border-white/15">
                    <p className="font-display text-2xl">{x.v === "a" ? "A" : "B"} <span className="text-xs text-black/45 dark:text-white/45">{x.v === "b" ? `${s.ab.share}% · ${s.ab.variant === "shopFirst" ? tr(T.vShop, l) : s.ab.variant === "venusFirst" ? tr(T.vVenus, l) : tr(T.vQuiet, l)}` : `${100 - s.ab.share}%`}</span></p>
                    <dl className="mt-3 space-y-1 text-sm">
                      <div className="flex justify-between"><dt>{tr(T.views, l)}</dt><dd className="font-mono">{x.view}</dd></div>
                      {(["piece", "shop", "reading", "venus"] as const).map((k) => (
                        <div key={k} className="flex justify-between gap-2"><dt>{tr(k === "venus" ? T.venusC : T[k], l)}</dt><dd className="font-mono">{x[k]} <span className="text-xs text-black/45 dark:text-white/45">({x.view ? ((x[k] / x.view) * 100).toFixed(1) : "0"} {tr(T.rate, l)})</span></dd></div>
                      ))}
                    </dl>
                  </div>
                ))}
              </div>
            )}
          </Card>
          <Card title={tr(T.tUsage, l)} action={<select className={cn(inputClass, "h-9 w-auto")} value={days} onChange={(e) => setDays(Number(e.target.value))}>{[7, 30, 90, 365].map((d) => <option key={d} value={d}>{d} {tr(T.days, l)}</option>)}</select>}>
            <p className="mb-4 text-xs text-black/50 dark:text-white/50">{tr(T.usageLead, l)}</p>
            {totals.length === 0 ? <p className="text-sm text-black/50 dark:text-white/50">{tr(T.noUse, l)}</p> : (
              <ul className="divide-y divide-black/5 dark:divide-white/10">
                {totals.map(([k, x]) => (
                  <li key={k} className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-sm">
                    <span className="min-w-0 flex-1">{label(k)} <span className={cn("ml-1", stChip(features[k as keyof Features] === false ? "hidden" : "approved"))}>{features[k as keyof Features] === false ? "off" : "on"}</span></span>
                    {spark(x.byDay, x.n, Math.max(...totals.map(([, y]) => y.n)), totals.reduce((a, [, y]) => a + y.n, 0))}
                    <span className="w-20 text-right font-mono text-xs">{x.n} {tr(T.uses, l)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </>
      )}

      {tab === "auctions" && (
        <>
          <Card title={tr(T.newAuction, l)}>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={tr(T.product, l)} className="sm:col-span-2">
                <select className={inputClass} value={af.product_id} onChange={(e) => { const p = prods.find((x) => x.id === e.target.value); setAf({ ...af, product_id: e.target.value, title: p?.title ?? af.title, image: p?.images?.[0] ?? af.image, start_price: p?.price ? Math.round(Number(p.price) * 0.6) : af.start_price }); }}>
                  <option value="">{tr(T.none, l)}</option>
                  {prods.map((p) => <option key={p.id} value={p.id}>{p.title}{p.price ? ` · ${p.price} zł` : ""}</option>)}
                </select>
              </Field>
              <Field label={tr(T.title, l)}><input className={inputClass} value={af.title} maxLength={160} onChange={(e) => setAf({ ...af, title: e.target.value })} /></Field>
              <Field label={tr(T.image, l)}><input className={inputClass} value={af.image} onChange={(e) => setAf({ ...af, image: e.target.value })} /></Field>
              {(["pl", "en", "it"] as const).map((k) => <Field key={k} label={`${tr(T.note, l)} · ${k.toUpperCase()}`}><textarea className={textareaClass} rows={2} value={af.note[k]} onChange={(e) => setAf({ ...af, note: { ...af.note, [k]: e.target.value } })} /></Field>)}
              <Field label={tr(T.start, l)}><NumInput type="number" min={0} className={inputClass} value={af.start_price} onChange={(e) => setAf({ ...af, start_price: Number(e.target.value) })} /></Field>
              <Field label={tr(T.step, l)}><NumInput type="number" min={1} className={inputClass} value={af.min_step} onChange={(e) => setAf({ ...af, min_step: Number(e.target.value) })} /></Field>
              <Field label={tr(T.currency, l)}><select className={inputClass} value={af.currency} onChange={(e) => setAf({ ...af, currency: e.target.value as "PLN" | "EUR" })}><option>PLN</option><option>EUR</option></select></Field>
              <Field label={tr(T.extend, l)}><NumInput type="number" min={0} max={30} className={inputClass} value={af.extend_minutes} onChange={(e) => setAf({ ...af, extend_minutes: Number(e.target.value) })} /></Field>
              <Field label={tr(T.startsAt, l)}><input type="datetime-local" className={inputClass} value={af.starts_at} onChange={(e) => setAf({ ...af, starts_at: e.target.value })} /></Field>
              <Field label={tr(T.endsAt, l)}><input type="datetime-local" className={inputClass} value={af.ends_at} onChange={(e) => setAf({ ...af, ends_at: e.target.value })} /></Field>
            </div>
            <button type="button" className="mt-3 text-xs underline underline-offset-4" onClick={() => setAf({ ...af, starts_at: local(new Date().toISOString()), ends_at: local(new Date(Date.now() + 864e5).toISOString()) })}>{tr(T.flash24, l)}</button>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" className={btnGhost} onClick={() => void saveAuction("draft")}>{tr(T.saveDraft, l)}</button>
              <button type="button" className={btnPrimary} onClick={() => void saveAuction("live")}>{tr(T.saveLive, l)}</button>
            </div>
          </Card>
          <Card title={tr(T.tAuctions, l)}>
            {auctions.length === 0 ? <p className="text-sm text-black/50 dark:text-white/50">{tr(T.noAuctions, l)}</p> : (
              <ul className="divide-y divide-black/5 dark:divide-white/10">
                {auctions.map((a) => {
                  const bs = bids.filter((b) => b.auction_id === a.id);
                  return (
                    <li key={a.id} className="py-3">
                      <div className="flex flex-wrap items-start gap-3">
                        {a.image && <img src={a.image} alt="" className="h-16 w-14 shrink-0 rounded object-cover" />}
                        <div className="min-w-0 flex-1">
                          <p className="font-medium">{a.title} <span className={stChip(a.status)}>{tr(T.st[a.status], l)}</span></p>
                          <p className="mt-1 text-xs text-black/55 dark:text-white/55">{fmtDate(a.starts_at)} → {fmtDate(a.ends_at)} · {a.start_price} {a.currency} · +{a.min_step} · {bs.length} {tr(T.bids, l).toLowerCase()}{bs[0] ? ` · max ${bs[0].amount} ${a.currency}` : ""}</p>
                          {a.win_amount && <p className="mt-1 text-xs">{tr(T.winner, l)}: {a.win_amount} {a.currency}</p>}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {a.status === "draft" && <button type="button" className={cn(btnPrimary, "h-9 text-xs")} onClick={() => void setStatus(a, "live")}>{tr(T.publish, l)}</button>}
                          {(a.status === "draft" || a.status === "live") && <button type="button" className={cn(btnGhost, "h-9 text-xs")} onClick={() => void setStatus(a, "cancelled")}>{tr(T.cancel, l)}</button>}
                          <button type="button" className={cn(btnGhost, "h-9 text-xs")} onClick={() => setOpenA(openA === a.id ? "" : a.id)}>{tr(T.bids, l)}</button>
                          {bs.length === 0 && <button type="button" className={cn(btnDanger, "h-9 text-xs")} onClick={() => void delAuction(a)}>{sure === a.id ? tr(T.sure, l) : tr(T.del, l)}</button>}
                        </div>
                      </div>
                      {openA === a.id && (
                        <ul className="mt-2 space-y-1 rounded-md bg-black/[0.03] p-3 text-xs dark:bg-white/[0.04]">
                          {bs.length === 0 ? <li>{tr(T.noBids, l)}</li> : bs.map((b) => <li key={b.id} className="flex justify-between font-mono"><span>{fmtDate(b.created_at)} · {b.user_id.slice(0, 8)}</span><span>{b.amount} {a.currency}</span></li>)}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </>
      )}

      {tab === "looks" && (
        <Card title={tr(T.tLooks, l)} action={<div className="flex gap-1">{(["pending", "approved", "hidden"] as const).map((k) => <button key={k} type="button" onClick={() => setLf(k)} className={cn("rounded-full border px-3 py-1 text-xs", lf === k ? "border-[#B08D57] bg-[#B08D57]/15" : "border-black/10 dark:border-white/15")}>{tr(T[k], l)}</button>)}</div>}>
          <p className="mb-4 text-xs text-black/50 dark:text-white/50">{tr(T.looksLead, l)}</p>
          {looks.length === 0 ? <p className="text-sm text-black/50 dark:text-white/50">{tr(T.noLooks, l)}</p> : (
            <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {looks.map((x) => (
                <li key={x.id} className="overflow-hidden rounded-lg border border-black/10 dark:border-white/15">
                  <span className="relative block"><img src={x.image} alt="" className="aspect-[4/5] w-full object-cover" /><SourceBadge src={x.image} /></span>
                  <div className="space-y-2 p-2 text-xs">
                    {x.caption && <p className="line-clamp-2">{x.caption}</p>}
                    <p className="text-black/50 dark:text-white/50">{tr(T.week, l)} {x.week} · {votes[x.id] ?? 0} {tr(T.votes, l)}</p>
                    <div className="flex flex-wrap gap-1">
                      {x.status !== "approved" && <button type="button" className="rounded bg-emerald-600 px-2 py-1 text-white" onClick={() => void setLook(x, "approved")}>{tr(T.approve, l)}</button>}
                      {x.status !== "hidden" && <button type="button" className="rounded border border-black/15 px-2 py-1 dark:border-white/20" onClick={() => void setLook(x, "hidden")}>{tr(T.hide, l)}</button>}
                      <button type="button" className="rounded px-2 py-1 text-red-700 dark:text-red-300" onClick={() => void delLook(x)}>{sure === x.id ? tr(T.sure, l) : tr(T.del, l)}</button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      {tab === "cal" && (
        <>
          <Card title={tr(T.add, l)}>
            <div className="grid gap-3 sm:grid-cols-4">
              <Field label={tr(T.day, l)}><input type="date" className={inputClass} value={ef.day} onChange={(e) => setEf({ ...ef, day: e.target.value })} /></Field>
              <Field label={tr(T.kind, l)}><select className={inputClass} value={ef.kind} onChange={(e) => setEf({ ...ef, kind: e.target.value })}>{Object.entries(T.kinds).map(([k, v]) => <option key={k} value={k}>{v[l]}</option>)}</select></Field>
              <Field label={tr(T.status, l)}><select className={inputClass} value={ef.status} onChange={(e) => setEf({ ...ef, status: e.target.value })}>{Object.entries(T.stati).map(([k, v]) => <option key={k} value={k}>{v[l]}</option>)}</select></Field>
              <Field label={tr(T.link, l)}><input className={inputClass} value={ef.link} onChange={(e) => setEf({ ...ef, link: e.target.value })} /></Field>
              <Field label={tr(T.title, l)} className="sm:col-span-2"><input className={inputClass} value={ef.title} maxLength={160} onChange={(e) => setEf({ ...ef, title: e.target.value })} /></Field>
              <Field label={tr(T.note, l)} className="sm:col-span-2"><input className={inputClass} value={ef.note} onChange={(e) => setEf({ ...ef, note: e.target.value })} /></Field>
            </div>
            <button type="button" className={cn(btnPrimary, "mt-4")} disabled={!ef.title.trim()} onClick={() => void addEd()}>{tr(T.add, l)}</button>
          </Card>
          <Card title={new Intl.DateTimeFormat(loc, { month: "long", year: "numeric" }).format(new Date(`${month}-15`))} action={<span className="flex gap-1"><button type="button" className={cn(btnGhost, "h-9 px-3")} onClick={() => shiftMonth(-1)}>‹</button><button type="button" className={cn(btnGhost, "h-9 px-3")} onClick={() => shiftMonth(1)}>›</button></span>}>
            {eds.length === 0 ? <p className="text-sm text-black/50 dark:text-white/50">{tr(T.emptyMonth, l)}</p> : (
              <ul className="divide-y divide-black/5 dark:divide-white/10">
                {eds.map((e) => (
                  <li key={e.id} className="flex flex-wrap items-center gap-3 py-2.5 text-sm">
                    <span className="w-24 shrink-0 font-mono text-xs">{new Intl.DateTimeFormat(loc, { weekday: "short", day: "numeric" }).format(new Date(`${e.day}T12:00`))}</span>
                    <span className="w-24 shrink-0 text-xs text-black/55 dark:text-white/55">{T.kinds[e.kind as keyof typeof T.kinds]?.[l] ?? e.kind}</span>
                    <span className="min-w-0 flex-1">{e.link ? <a href={e.link} target="_blank" rel="noreferrer" className="underline">{e.title}</a> : e.title}{e.note && <span className="block text-xs text-black/50 dark:text-white/50">{e.note}</span>}</span>
                    <button type="button" onClick={() => void cycle(e)} className={stChip(e.status)}>{T.stati[e.status as keyof typeof T.stati]?.[l] ?? e.status}</button>
                    <button type="button" className="text-xs text-red-700 dark:text-red-300" onClick={() => void delEd(e)}>{sure === `e${e.id}` ? tr(T.sure, l) : tr(T.del, l)}</button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </>
      )}

      {tab === "settings" && (
        <Card title={tr(T.tSettings, l)} action={<button type="button" className={btnGhost} disabled={pending} onClick={() => { setS(EXTRAS_DEFAULT); save(EXTRAS_DEFAULT); }}>{tr(T.resetAll, l)}</button>}>
          <div className="mb-6 rounded-xl border border-black/10 p-4 dark:border-white/15">
            <p className="text-sm font-medium">{tr(T.theme, l)}</p>
            <p className="mt-1 text-xs text-black/55 dark:text-white/55">{tr(T.themeH, l)}</p>
            <div className="mt-3 grid grid-cols-2 gap-1 rounded-2xl border border-black/10 p-1 sm:max-w-md dark:border-white/15">
              {(["classic", "images"] as const).map((k) => (
                <button key={k} type="button" disabled={pending} onClick={() => { const n = { ...s, theme: k }; setS(n); save(n); }} className={cn("min-w-0 truncate rounded-xl px-3 py-2 text-sm transition", s.theme === k ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "text-black/65 hover:bg-black/5 dark:text-white/65")}>
                  {tr(k === "classic" ? T.themeC : T.themeI, l)}
                </button>
              ))}
            </div>
            {s.theme === "images" && (
              <div className="mt-4 grid gap-3 sm:max-w-md">
                {numF("picStart", 30, 75)}
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={s.picVeil} onChange={(e) => setS({ ...s, picVeil: e.target.checked })} />{tr(T.picVeil, l)}</label>
                <span className="flex gap-2">
                  <button type="button" className={btnGhost} disabled={pending} onClick={() => save(s)}>{tr(T.save, l)}</button>
                  <button type="button" className={btnGhost} disabled={pending || (s.picStart === EXTRAS_DEFAULT.picStart && s.picVeil === EXTRAS_DEFAULT.picVeil)} onClick={() => { const n = { ...s, picStart: EXTRAS_DEFAULT.picStart, picVeil: EXTRAS_DEFAULT.picVeil }; setS(n); save(n); }}>{tr(T.reset, l)}</button>
                </span>
              </div>
            )}
            <a href="../media#extra" className="mt-3 inline-block text-xs underline underline-offset-4">{tr(T.themePics, l)} →</a>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {numF("holdMinutes", 1, 120)}{numF("watchersFrom", 1, 20)}{numF("birthdayDays", 1, 60)}{numF("venusDaysBefore", 0, 7)}
            {numF("giftMinDays", 2, 30)}{numF("giftMaxDays", 7, 120)}{numF("audioRate", 0.7, 1.3, 0.05)}
            <Field label={tr(T.lookAuto, l)}><label className="flex min-h-10 items-center gap-2 text-sm"><input type="checkbox" checked={s.lookAuto} onChange={(e) => setS({ ...s, lookAuto: e.target.checked })} className="h-4 w-4 accent-[#B08D57]" />{s.lookAuto ? "✓" : "—"}</label></Field>
            <Field label={tr(T.abShare, l)}><span className="flex gap-2"><NumInput type="number" min={0} max={100} className={inputClass} value={s.ab.share} onChange={(e) => setS({ ...s, ab: { ...s.ab, share: Number(e.target.value) } })} /><button type="button" className={cn(btnGhost, "shrink-0 px-3 text-xs")} onClick={() => setS({ ...s, ab: EXTRAS_DEFAULT.ab })}>{tr(T.reset, l)}</button></span></Field>
            <Field label={tr(T.abVariant, l)}><select className={inputClass} value={s.ab.variant} onChange={(e) => setS({ ...s, ab: { ...s.ab, variant: e.target.value as ExtrasSettings["ab"]["variant"] } })}><option value="shopFirst">{tr(T.vShop, l)}</option><option value="venusFirst">{tr(T.vVenus, l)}</option><option value="quietHero">{tr(T.vQuiet, l)}</option></select></Field>
          </div>
          <h3 className="mt-6 mb-3 text-[11px] font-medium tracking-[0.2em] text-black/45 uppercase dark:text-white/45">{tr(T.challenges, l)}</h3>
          <div className="space-y-3">
            {Object.keys(CHALLENGES_DEFAULT).map((m) => (
              <div key={m} className="grid gap-2 sm:grid-cols-[4rem_1fr_1fr_1fr_auto] sm:items-start">
                <span className="pt-2 text-xs font-medium">{new Intl.DateTimeFormat(loc, { month: "short" }).format(new Date(`2026-${m}-15`))}</span>
                {(["pl", "en", "it"] as const).map((k) => (
                  <OwnInput key={k} long rows={2} label={`${m} ${k}`} base={CHALLENGES_DEFAULT[m]![k]} value={s.challenges[m]?.[k]} onChange={(x) => { const c = { ...s.challenges, [m]: { pl: "", en: "", it: "", ...s.challenges[m], [k]: x } }; setS({ ...s, challenges: c }); }} />
                ))}
                <button type="button" className={cn(btnGhost, "px-3 text-xs")} disabled={!s.challenges[m]} onClick={() => { const c = { ...s.challenges }; delete c[m]; setS({ ...s, challenges: c }); }}>{tr(T.reset, l)}</button>
              </div>
            ))}
          </div>
          <button type="button" className={cn(btnPrimary, "mt-6")} disabled={pending} onClick={() => save(s)}>{pending ? "…" : tr(T.save, l)}</button>
        </Card>
      )}

      {tab === "switches" && <FeaturesEditor initial={features} />}
    </div>
  );
}
