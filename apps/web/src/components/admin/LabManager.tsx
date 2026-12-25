"use client";
import { NumInput } from "@/components/ui/NumInput";
import { useLocale } from "next-intl";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { setSetting } from "@/lib/save-setting";
import { createGift } from "@/lib/actions/admin";
import { cn } from "@/lib/cn";
import { arcanum } from "@/lib/tarot";
import { ShowcaseCard } from "./ShowcaseCard";
import { LAB_KEYS, type LabKey, type LabSettings } from "@/lib/lab";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useToast } from "./Toaster";
import { btnDanger, btnGhost, btnPrimary, Card, inputClass, textareaClass } from "./ui";

export type LabRequest = { id: string; user_id: string; kind: "hunt" | "tradein" | "offer" | "live" | "print" | "voucher"; title: string; details: Record<string, string>; status: string; reply: string | null; admin_note: string | null; created_at: string; email?: string | null; name?: string | null };
type L3 = Record<"pl" | "en" | "it", string>;
const STATUSES = ["open", "found", "offered", "accepted", "declined", "closed"] as const;
export const WHERE: Record<LabKey, string> = { birthdayCapsule: "/birthday#capsule", wheel: "/wardrobe#wheel", tension: "/wardrobe#tension", decans: "/wardrobe#decans", scent: "/wardrobe#scent", palette: "/wardrobe#palette", sound: "/wardrobe#sound", light: "/wardrobe#light", story: "/wardrobe#story", today: "/today", datenight: "/date-night", certificate: "/account/certificates", measures: "/shop/…", hunt: "/hunt", tradein: "/trade-in", club: "/account/club", birthday: "/wardrobe#birthday", horoscope: "/horoscope", look: "/shop/…" };
export const NAMES: Record<LabKey, L3> = {
  wheel: { pl: "Koło astralnej garderoby", en: "Astral wardrobe wheel", it: "Ruota del guardaroba astrale" },
  tension: { pl: "Napięcie Wenus / Ascendent", en: "Venus / Ascendant tension", it: "Tensione Venere / Ascendente" },
  decans: { pl: "Trzy dekany Wenus", en: "The three decans of Venus", it: "I tre decani di Venere" },
  scent: { pl: "Astrologia zapachu", en: "Olfactory astrology", it: "Astrologia olfattiva" },
  palette: { pl: "Astro-analiza kolorystyczna", en: "Astro colour analysis", it: "Astro-armocromia" },
  sound: { pl: "Dźwięk żywiołu", en: "Element soundtrack", it: "Colonna sonora dell'elemento" },
  light: { pl: "Światło dnia i wieczoru", en: "Day and evening light", it: "Luce giorno e sera" },
  story: { pl: "Story „My Venus DNA” 9:16", en: "“My Venus DNA” 9:16 story", it: "Story «My Venus DNA» 9:16" },
  today: { pl: "Co dziś założyć", en: "What to wear today", it: "Cosa indossare oggi" },
  datenight: { pl: "Synastria stylu (randka)", en: "Synastry of style (date night)", it: "Sinastria di stile (date night)" },
  certificate: { pl: "Cyfrowy certyfikat rzeczy", en: "Digital certificate of a piece", it: "Certificato digitale del capo" },
  measures: { pl: "Porównanie wymiarów", en: "Measures comparator", it: "Comparatore misure" },
  hunt: { pl: "Poszukiwanie skarbów", en: "Treasure hunt", it: "Caccia al tesoro" },
  tradein: { pl: "Wymiana (trade-in)", en: "Trade-in", it: "Permuta (trade-in)" },
  club: { pl: "Klub „4 Żywioły”", en: "The “4 Elements” club", it: "Club «I 4 Elementi»" },
  birthday: { pl: "Kapsuła powrotu Słońca", en: "Solar return capsule", it: "Capsula ritorno solare" },
  birthdayCapsule: { pl: "Kapsuła urodzinowa: niebo powrotu, paleta i rzeczy", en: "Birthday capsule: return sky, palette and pieces", it: "Capsula del compleanno: cielo del ritorno, palette e capi" },
  horoscope: { pl: "Horoskop miesięczny", en: "Monthly horoscope", it: "Oroscopo del mese" },
  look: { pl: "Dopełnij look (strona rzeczy)", en: "Complete the look (piece page)", it: "Completa il look (pagina del capo)" },
};
const T = {
  switches: { pl: "Funkcje Venus Lab", en: "Venus Lab features", it: "Funzioni del Venus Lab" },
  switchesLead: { pl: "Każdą funkcję można włączyć lub wyłączyć. Teksty: Admin › Teksty › Lab. Obrazy: Admin › Obrazy › Lab.", en: "Each feature can be switched on or off. Texts: Admin › Texts › Lab. Pictures: Admin › Images › Lab.", it: "Ogni funzione si accende o si spegne. Testi: Admin › Testi › Lab. Immagini: Admin › Immagini › Lab." },
  percent: { pl: "Rabat urodzinowy (%)", en: "Birthday discount (%)", it: "Sconto di compleanno (%)" },
  percentHelp: { pl: "Osobisty kod SOL-… tworzy się sam w miesiącu urodzin, jest jednorazowy i wygasa z końcem miesiąca.", en: "The personal SOL-… code is created by itself in the birthday month, works once and ends with the month.", it: "Il codice personale SOL-… si crea da solo nel mese del compleanno, vale una volta e scade a fine mese." },
  save: { pl: "Zapisz", en: "Save", it: "Salva" },
  saved: { pl: "Zapisano", en: "Saved", it: "Salvato" },
  requests: { pl: "Prośby do House of Venus", en: "Requests to House of Venus", it: "Richieste a House of Venus" },
  all: { pl: "Wszystkie", en: "All", it: "Tutte" },
  hunt: { pl: "Poszukiwania", en: "Treasure hunt", it: "Caccia al tesoro" },
  voucher: { pl: "Bony", en: "Vouchers", it: "Buoni" }, makeVoucher: { pl: "Utwórz bon i odpowiedz", en: "Create the voucher and answer", it: "Crea il buono e rispondi" }, voucherAsk: { pl: "Najpierw zapłata? Utworzyć teraz bon z kodem i wysłać go klientce?", en: "Has it been paid? Create the voucher with its code now and send it to the client?", it: "È già stato pagato? Creo adesso il buono con il codice e lo mando alla cliente?" },
  live: { pl: "Na żywo", en: "Live reading", it: "Dal vivo" }, print: { pl: "Wydruk raportu", en: "Printed report", it: "Report stampato" },
  tradein: { pl: "Wymiany", en: "Trade-in", it: "Permute" },
  offer: { pl: "Oferty", en: "Offers", it: "Offerte" },
  none: { pl: "Brak próśb.", en: "No requests.", it: "Nessuna richiesta." },
  reply: { pl: "Odpowiedź dla klientki (widzi ją w profilu)", en: "Reply to the member (shown on their page)", it: "Risposta al cliente (la vede nella sua pagina)" },
  note: { pl: "Notatka wewnętrzna", en: "Internal note", it: "Nota interna" },
  del: { pl: "Usuń", en: "Delete", it: "Elimina" },
  sure: { pl: "Na pewno?", en: "Are you sure?", it: "Sicuro?" },
  on: { pl: "włączone", en: "on", it: "accese" },
} satisfies Record<string, L3>;
const ST: Record<(typeof STATUSES)[number], L3> = {
  open: { pl: "Otwarta", en: "Open", it: "Aperta" }, found: { pl: "Znaleziono (24 h pierwszeństwa)", en: "Found (24 h priority)", it: "Trovato (24 h di prelazione)" }, offered: { pl: "Oferta wysłana", en: "Offer sent", it: "Offerta inviata" },
  accepted: { pl: "Przyjęta", en: "Accepted", it: "Accettata" }, declined: { pl: "Odrzucona", en: "Declined", it: "Rifiutata" }, closed: { pl: "Zamknięta", en: "Closed", it: "Chiusa" },
};

/** Admin › Venus Lab: the switch of every experiment, the birthday discount, and the members' requests (treasure hunt, trade-in). */
export function LabManager({ initial, requests }: { initial: LabSettings; requests: LabRequest[] }) {
  const loc = useLocale();
  const lang = (loc in T.save ? loc : "en") as keyof L3;
  const t = (k: keyof typeof T) => T[k][lang];
  const toast = useToast();
  const router = useRouter();
  const [lab, setLab] = useState(initial);
  const [busy, start] = useTransition();
  const [kind, setKind] = useState<"all" | LabRequest["kind"]>("all");
  const save = (next: LabSettings) => {
    setLab(next);
    start(async () => {
      const r = await setSetting("lab", next);
      toast(r.ok ? t("saved") : r.error, r.ok ? "ok" : "error");
    });
  };
  const patch = async (id: string, v: Partial<LabRequest>) => {
    const { error } = await supabaseBrowser().from("house_requests" as never).update({ ...v, updated_at: new Date().toISOString() } as never).eq("id", id);
    toast(error ? error.message : t("saved"), error ? "error" : "ok");
    router.refresh();
  };
  /** D6: the voucher is made from what the client asked, and the answer carries the link of its ticket, in her language. */
  const makeVoucher = (r: LabRequest) => {
    if (!confirm(t("voucherAsk"))) return;
    const d = r.details, l = (["pl", "en", "it"].includes(d.lang ?? "") ? d.lang : "pl") as keyof L3;
    start(async () => {
      const g = await createGift({ value: Number(d.amount) || 0, from: d.from ?? "", to: d.to ?? "", sign: "", card: d.card, message: d.message ?? "", ends_at: null, note: r.email ?? "" });
      if (!g.ok || !g.code) return void toast(g.ok ? "error" : g.error, "error");
      const url = `https://houseofvenus.pl/${l}/gift/${g.code}`;
      await patch(r.id, { status: "accepted", reply: { pl: `Bon jest gotowy. Kod: ${g.code}. Bilet do wydrukowania albo wysłania: ${url}`, en: `The voucher is ready. Code: ${g.code}. The ticket to print or send: ${url}`, it: `Il buono è pronto. Codice: ${g.code}. Il biglietto da stampare o da mandare: ${url}` }[l] });
    });
  };
  const list = requests.filter((r) => kind === "all" || r.kind === kind);
  const fmt = new Intl.DateTimeFormat(loc, { dateStyle: "medium" });
  return (
    <div className="space-y-6">
      <PieceDayCard lang={lang} />
      <ShowcaseCard lang={lang} />
      <CapsuleCard lang={lang} />
      <Card title={`${t("switches")} · ${LAB_KEYS.filter((k) => lab[k]).length}/${LAB_KEYS.length} ${t("on")}`}>
        <p className="mb-5 text-sm leading-relaxed text-black/60 dark:text-white/60">{t("switchesLead")}</p>
        <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {LAB_KEYS.map((k) => (
            <li key={k}>
              <label className={cn("flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition", lab[k] ? "border-[#B08D57]/60 bg-[#B08D57]/5" : "border-black/10 opacity-70 dark:border-white/15")}>
                <span className="relative inline-flex shrink-0">
                  <input type="checkbox" checked={lab[k]} disabled={busy} onChange={(e) => save({ ...lab, [k]: e.target.checked })} className="peer sr-only" />
                  <span className="h-6 w-11 rounded-full bg-black/15 transition peer-checked:bg-[#B08D57] dark:bg-white/20" />
                  <span className="absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{NAMES[k][lang]}</span>
                  <span className="block truncate font-mono text-[11px] text-black/45 dark:text-white/45">{WHERE[k]}</span>
                </span>
              </label>
            </li>
          ))}
        </ul>
        <div className="mt-6 flex flex-wrap items-end gap-3 border-t border-black/10 pt-5 dark:border-white/10">
          <label className="block">
            <span className="mb-1.5 block text-[11px] font-medium tracking-[0.08em] text-black/55 uppercase dark:text-white/55">{t("percent")}</span>
            <NumInput type="number" min={1} max={50} value={lab.birthdayPercent} onChange={(e) => setLab({ ...lab, birthdayPercent: Number(e.target.value) })} className={cn(inputClass, "w-28")} />
          </label>
          <button type="button" disabled={busy} onClick={() => save({ ...lab, birthdayPercent: Math.min(50, Math.max(1, Math.round(lab.birthdayPercent || 10))) })} className={btnPrimary}>{t("save")}</button>
          <p className="min-w-0 flex-1 text-xs leading-relaxed text-black/50 dark:text-white/50">{t("percentHelp")}</p>
        </div>
      </Card>

      <Card title={`${t("requests")} · ${requests.filter((r) => r.status === "open").length}`} action={
        <div className="flex flex-wrap gap-1 rounded-2xl bg-black/5 p-0.5 text-xs dark:bg-white/10">
          {(["all", "hunt", "tradein", "offer", "live", "print", "voucher"] as const).map((k) => <button key={k} type="button" onClick={() => setKind(k)} className={cn("rounded-full px-3 py-1.5", kind === k && "bg-white shadow-sm dark:bg-[#2A272E]")}>{t(k)}</button>)}
        </div>
      }>
        {!list.length ? <p className="text-sm text-black/55 dark:text-white/55">{t("none")}</p> : (
          <ul className="divide-y divide-black/5 dark:divide-white/10">
            {list.map((r) => (
              <li key={r.id} className="py-4">
                <div className="flex flex-wrap items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium"><span className="mr-2 rounded-full bg-black/5 px-2 py-0.5 text-[10px] tracking-[0.08em] uppercase dark:bg-white/10">{t(r.kind)}</span>{r.title}</p>
                    <p className="mt-1 text-xs text-black/55 dark:text-white/55">{r.name || "—"} · {r.email || r.user_id.slice(0, 8)} · {fmt.format(new Date(r.created_at))}</p>
                    <p className="mt-1 text-xs leading-relaxed text-black/65 dark:text-white/65">{Object.entries(r.details).filter(([k]) => k !== "order").map(([k, v]) => `${k}: ${r.kind === "voucher" && k === "card" ? arcanum(Number(v)).title[lang] : v}`).join(" · ")}</p>
                  </div>
                  <select defaultValue={r.status} onChange={(e) => void patch(r.id, { status: e.target.value })} className={cn(inputClass, "w-auto")}>
                    {STATUSES.map((s) => <option key={s} value={s}>{ST[s][lang]}</option>)}
                  </select>
                  <button type="button" className={btnDanger} onClick={async () => { if (!confirm(t("sure"))) return; await supabaseBrowser().from("house_requests" as never).delete().eq("id", r.id); router.refresh(); }}>{t("del")}</button>
                </div>
                {r.kind === "voucher" && !["accepted", "closed", "declined"].includes(r.status) && <button type="button" disabled={busy} onClick={() => makeVoucher(r)} className={cn(btnPrimary, "mt-3")}>{t("makeVoucher")}</button>}
                <form className="mt-3 grid gap-2 md:grid-cols-[1fr_1fr_auto]" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); void patch(r.id, { reply: String(f.get("reply") ?? "").trim() || null, admin_note: String(f.get("note") ?? "").trim() || null }); }}>
                  <textarea name="reply" rows={2} defaultValue={r.reply ?? ""} placeholder={t("reply")} className={textareaClass} />
                  <textarea name="note" rows={2} defaultValue={r.admin_note ?? ""} placeholder={t("note")} className={textareaClass} />
                  <button type="submit" className={cn(btnGhost, "self-start")}>{t("save")}</button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

const PD = {
  title: { pl: "Rzecz dnia", en: "Piece of the day", it: "Pezzo del giorno" },
  lead: { pl: "Co noc o północy (Warszawa) jedna dostępna rzecz dostaje zniżkę do następnej północy. Cena w kasie liczy się sama. Widać ją na górze sklepu.", en: "Every night at midnight (Warsaw) one available piece gets a discount until the next midnight. The checkout price follows by itself. It shows at the top of the shop.", it: "Ogni notte a mezzanotte (Varsavia) un capo disponibile riceve uno sconto fino alla mezzanotte dopo. Il prezzo alla cassa segue da solo. Si vede in cima allo shop." },
  on: { pl: "Włączone", en: "On", it: "Attivo" },
  percent: { pl: "Zniżka (%)", en: "Discount (%)", it: "Sconto (%)" },
  label: { pl: "Etykieta", en: "Label", it: "Etichetta" },
  save: { pl: "Zapisz", en: "Save", it: "Salva" },
  now: { pl: "Wybierz nową rzecz teraz", en: "Pick a new piece now", it: "Scegli un nuovo capo adesso" },
  cur: { pl: "Dziś", en: "Today", it: "Oggi" },
  until: { pl: "do", en: "until", it: "fino a" },
  none: { pl: "Brak dostępnych rzeczy bez promocji.", en: "No available pieces without a sale.", it: "Nessun capo disponibile senza promozione." },
  reset: { pl: "Przywróć domyślne", en: "Back to default", it: "Torna al predefinito" },
  saved: { pl: "Zapisano", en: "Saved", it: "Salvato" },
} as const;
type PieceDay = { on: boolean; percent: number; label: string };
const PD_DEFAULT: PieceDay = { on: false, percent: 15, label: "★" };

/** Venus Lab › Piece of the day: on/off, discount, label, and «pick a new piece now». */
function PieceDayCard({ lang }: { lang: keyof L3 }) {
  const toast = useToast();
  const [cfg, setCfg] = useState<PieceDay>(PD_DEFAULT);
  const [cur, setCur] = useState<{ slug?: string; until?: string } | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    void supabaseBrowser().from("site_settings").select("key, value").in("key", ["piece_day", "piece_day_current"]).then(({ data }) => {
      for (const r of (data ?? []) as { key: string; value: unknown }[]) {
        if (r.key === "piece_day") setCfg({ ...PD_DEFAULT, ...(r.value as Partial<PieceDay>) });
        if (r.key === "piece_day_current") setCur(r.value as { slug?: string; until?: string });
      }
    });
  }, []);
  const save = async (next: PieceDay) => {
    setCfg(next); setBusy(true);
    const r = await setSetting("piece_day", { on: !!next.on, percent: Math.min(70, Math.max(5, Math.round(Number(next.percent) || 15))), label: String(next.label || "★").slice(0, 40) });
    setBusy(false);
    toast(r.ok ? PD.saved[lang] : r.error, r.ok ? "ok" : "error");
  };
  const roll = async () => {
    setBusy(true);
    const { data, error } = await supabaseBrowser().rpc("piece_of_day_now" as never);
    setBusy(false);
    const d = data as { ok?: boolean; slug?: string; until?: string; error?: string; off?: boolean } | null;
    if (error || !d?.ok) return toast(error?.message ?? (d?.error === "none" ? PD.none[lang] : d?.off ? PD.on[lang] : "error"), "error");
    setCur({ slug: d.slug, until: d.until });
    toast(PD.saved[lang], "ok");
  };
  return (
    <Card title={PD.title[lang]}>
      <p className="mb-4 text-sm leading-relaxed text-black/60 dark:text-white/60">{PD.lead[lang]}</p>
      <div className="flex flex-wrap items-end gap-4">
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={cfg.on} disabled={busy} onChange={(e) => void save({ ...cfg, on: e.target.checked })} className="h-5 w-5 accent-[#B08D57]" /> {PD.on[lang]}</label>
        <label className="block w-28 text-xs">{PD.percent[lang]}<NumInput type="number" min={5} max={70} value={cfg.percent} onChange={(e) => setCfg({ ...cfg, percent: Number(e.target.value) })} className={cn(inputClass, "mt-1")} /></label>
        <label className="block w-40 text-xs">{PD.label[lang]}<input value={cfg.label} maxLength={40} onChange={(e) => setCfg({ ...cfg, label: e.target.value })} className={cn(inputClass, "mt-1")} /></label>
        <button type="button" disabled={busy} onClick={() => void save(cfg)} className={btnPrimary}>{PD.save[lang]}</button>
        <button type="button" disabled={busy || !cfg.on} onClick={() => void roll()} className={btnGhost}>★ {PD.now[lang]}</button>
        <button type="button" disabled={busy} onClick={() => void save(PD_DEFAULT)} className={btnGhost}>{PD.reset[lang]}</button>
      </div>
      {cur?.slug && <p className="mt-4 text-sm">{PD.cur[lang]}: <a href={`/${lang}/shop/${cur.slug}`} target="_blank" rel="noreferrer" className="font-mono underline">{cur.slug}</a>{cur.until ? ` · ${PD.until[lang]} ${new Date(cur.until).toLocaleString(lang)}` : ""}</p>}
    </Card>
  );
}

const CP = {
  title: { pl: "Kapsuła znaku", en: "Sign capsule", it: "Capsula del segno" },
  lead: { pl: "Gdy w koszyku jest co najmniej tyle dostępnych rzeczy z tym samym znakiem Wenus, te rzeczy dostają rabat. Sumuje się z kodem rabatowym. Wyłączona: kasa działa jak zwykle.", en: "When the bag holds at least this many available pieces with the same Venus sign, those pieces get a discount. It adds to any discount code. Off: checkout works as usual.", it: "Quando nel carrello ci sono almeno tanti capi disponibili con lo stesso segno di Venere, quei capi ricevono uno sconto. Si somma al codice sconto. Spenta: la cassa funziona come sempre." },
  on: { pl: "Włączona", en: "On", it: "Accesa" },
  percent: { pl: "Rabat %", en: "Discount %", it: "Sconto %" },
  min: { pl: "Ile rzeczy (min.)", en: "How many pieces (min.)", it: "Quanti capi (min.)" },
  save: { pl: "Zapisz", en: "Save", it: "Salva" },
  reset: { pl: "Przywróć domyślne", en: "Back to default", it: "Torna al predefinito" },
  saved: { pl: "Zapisano", en: "Saved", it: "Salvato" },
} as const;
type Capsule = { on: boolean; percent: number; min: number };
const CP_DEFAULT: Capsule = { on: false, percent: 10, min: 3 };

/** Venus Lab › Sign capsule: pieces of the same Venus sign bought together get a discount (place_order applies it). */
function CapsuleCard({ lang }: { lang: keyof L3 }) {
  const toast = useToast();
  const [cfg, setCfg] = useState<Capsule>(CP_DEFAULT);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    void supabaseBrowser().from("site_settings").select("value").eq("key", "capsule").maybeSingle().then(({ data }) => {
      if (data?.value) setCfg({ ...CP_DEFAULT, ...(data.value as Partial<Capsule>) });
    });
  }, []);
  const save = async (next: Capsule) => {
    const clean = { on: !!next.on, percent: Math.min(50, Math.max(1, Math.round(Number(next.percent) || 10))), min: Math.min(10, Math.max(2, Math.round(Number(next.min) || 3))) };
    setCfg(clean); setBusy(true);
    const r = await setSetting("capsule", clean);
    setBusy(false);
    toast(r.ok ? CP.saved[lang] : r.error, r.ok ? "ok" : "error");
  };
  return (
    <Card title={CP.title[lang]}>
      <p className="mb-4 text-sm leading-relaxed text-black/60 dark:text-white/60">{CP.lead[lang]}</p>
      <div className="flex flex-wrap items-end gap-4">
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={cfg.on} disabled={busy} onChange={(e) => void save({ ...cfg, on: e.target.checked })} className="h-5 w-5 accent-[#B08D57]" /> {CP.on[lang]}</label>
        <label className="block w-28 text-xs">{CP.percent[lang]}<NumInput type="number" min={1} max={50} value={cfg.percent} onChange={(e) => setCfg({ ...cfg, percent: Number(e.target.value) })} className={cn(inputClass, "mt-1")} /></label>
        <label className="block w-36 text-xs">{CP.min[lang]}<NumInput type="number" min={2} max={10} value={cfg.min} onChange={(e) => setCfg({ ...cfg, min: Number(e.target.value) })} className={cn(inputClass, "mt-1")} /></label>
        <button type="button" disabled={busy} onClick={() => void save(cfg)} className={btnPrimary}>{CP.save[lang]}</button>
        <button type="button" disabled={busy} onClick={() => void save(CP_DEFAULT)} className={btnGhost}>{CP.reset[lang]}</button>
      </div>
    </Card>
  );
}
