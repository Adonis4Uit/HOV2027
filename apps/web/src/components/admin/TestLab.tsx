"use client";
import { useLocale } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { setSimulation } from "@/components/hovapp/useAppAccount";
import { SimCheckout, type SimMethod, type SimOutcome, type SimResult } from "@/components/sim/SimCheckout";
import { cn } from "@/lib/cn";
import { enterAs } from "@/lib/impersonate";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useToast } from "./Toaster";
import { btnDanger, btnGhost, btnPrimary, Card, Field, inputClass } from "./ui";

type Loc = "pl" | "en" | "it";
type P3 = { pl: string; en: string; it: string };
const T = {
  appTitle: { pl: "Profile testowe aplikacji", en: "App test profiles", it: "Profili di prova dell'app" },
  appLead: {
    pl: "Profile „na niby” tylko do testów, zapisane w bazie (Supabase). Ustawiasz im kredyty i Premium, a potem „Użyj w aplikacji”: na tym telefonie aplikacja zachowuje się jak dla tej osoby (blokady, portfel, płatności symulowane). Twoje konto administratora i tak widzi wszystko otwarte, dopóki nie wybierzesz profilu.",
    en: "Pretend profiles for testing only, stored in the database (Supabase). Set their credits and Premium, then “Use in the app”: on this phone the app behaves as for that person (locks, wallet, simulated payments). Your administrator account sees everything open until you pick a profile.",
    it: "Profili «finti» solo per le prove, salvati nel database (Supabase). Imposti crediti e Premium, poi «Usa nell'app»: su questo telefono l'app si comporta come per quella persona (blocchi, portafoglio, pagamenti simulati). Il tuo account amministratore vede tutto aperto finché non scegli un profilo.",
  },
  siteTitle: { pl: "Konta testowe na stronie", en: "Test accounts on the site", it: "Account di prova sul sito" },
  siteLead: {
    pl: "Prawdziwe konta House of Venus (logowanie, koszyk, zamówienia, odczyty, e-maile), ale „pacynki” do testów: płacą pieniędzmi na niby, krok po kroku jak naprawdę (karta, BLIK, Przelewy24, wynik do wyboru). Ustawiasz ile mają w PLN i EUR. Działają, gdy tryb testowy strony jest włączony. E-maile trafiają na Twoją skrzynkę (adres z dopiskiem +hovtest).",
    en: "Real House of Venus accounts (sign-in, cart, orders, readings, e-mails), but puppets for testing: they pay with play money, step by step as for real (card, BLIK, Przelewy24, outcome to choose). You set how much they have in PLN and EUR. They work while the site's test mode is on. E-mails reach your own inbox (address with a +hovtest tag).",
    it: "Account House of Venus veri (accesso, carrello, ordini, letture, email), ma «marionette» per le prove: pagano con soldi finti, passo per passo come per davvero (carta, BLIK, Przelewy24, esito a scelta). Imposti quanto hanno in PLN e in EUR. Funzionano quando la modalità di prova del sito è accesa. Le email arrivano alla tua casella (indirizzo con +hovtest).",
  },
  name: { pl: "Nazwa", en: "Name", it: "Nome" },
  credits: { pl: "Kredyty", en: "Credits", it: "Crediti" },
  premiumDays: { pl: "Dni Premium", en: "Premium days", it: "Giorni di Premium" },
  note: { pl: "Notatka", en: "Note", it: "Nota" },
  create: { pl: "Utwórz", en: "Create", it: "Crea" },
  presets: { pl: "Szybko", en: "Quick", it: "Rapido" },
  pOnly: { pl: "Tylko Premium", en: "Premium only", it: "Solo Premium" },
  cOnly: { pl: "Tylko kredyty", en: "Credits only", it: "Solo crediti" },
  both: { pl: "Premium + kredyty", en: "Premium + credits", it: "Premium + crediti" },
  none: { pl: "Nic (darmowe konto)", en: "Nothing (free account)", it: "Niente (account gratuito)" },
  use: { pl: "Użyj w aplikacji", en: "Use in the app", it: "Usa nell'app" },
  stop: { pl: "Wróć do mojego konta", en: "Back to my account", it: "Torna al mio account" },
  active: { pl: "w użyciu na tym urządzeniu", en: "in use on this device", it: "in uso su questo dispositivo" },
  premium: { pl: "Premium do", en: "Premium until", it: "Premium fino al" },
  noPremium: { pl: "bez Premium", en: "no Premium", it: "senza Premium" },
  add: { pl: "Dodaj", en: "Add", it: "Aggiungi" },
  setTo: { pl: "Ustaw", en: "Set", it: "Imposta" },
  plus30: { pl: "+30 dni Premium", en: "+30 days Premium", it: "+30 giorni Premium" },
  endPremium: { pl: "Zakończ Premium", en: "End Premium", it: "Termina Premium" },
  buy: { pl: "Symuluj zakup", en: "Simulate a purchase", it: "Simula un acquisto" },
  history: { pl: "Historia", en: "History", it: "Storico" },
  refund: { pl: "Zwrot", en: "Refund", it: "Rimborso" },
  refunded: { pl: "zwrócone", en: "refunded", it: "rimborsato" },
  del: { pl: "Usuń", en: "Delete", it: "Elimina" },
  sure: { pl: "Kliknij jeszcze raz, aby potwierdzić", en: "Click again to confirm", it: "Clicca di nuovo per confermare" },
  empty: { pl: "Brak profili.", en: "No profiles yet.", it: "Ancora nessun profilo." },
  what: { pl: "Co kupuje", en: "What it buys", it: "Cosa compra" },
  monthly: { pl: "Premium miesięczne", en: "Premium monthly", it: "Premium mensile" },
  yearly: { pl: "Premium roczne", en: "Premium yearly", it: "Premium annuale" },
  pack: { pl: "Pakiet kredytów", en: "Credit pack", it: "Pacchetto crediti" },
  email: { pl: "E-mail (puste = Twój +hovtest)", en: "E-mail (empty = your +hovtest)", it: "Email (vuota = la tua +hovtest)" },
  label: { pl: "Etykieta", en: "Label", it: "Etichetta" },
  pln: { pl: "Saldo PLN", en: "PLN balance", it: "Saldo PLN" },
  eur: { pl: "Saldo EUR", en: "EUR balance", it: "Saldo EUR" },
  site: { pl: "Sklep i odczyty", en: "Shop and readings", it: "Negozio e letture" },
  app: { pl: "Aplikacja", en: "App", it: "App" },
  simulate: { pl: "Płatność krok po kroku (zamówienie czeka na płatność testową)", en: "Step-by-step payment (the order waits for the test payment)", it: "Pagamento passo per passo (l'ordine aspetta il pagamento di prova)" },
  createAcc: { pl: "Utwórz konto testowe", en: "Create a test account", it: "Crea un account di prova" },
  made: { pl: "Konto gotowe. Zapisz hasło: pokazuję je tylko teraz.", en: "Account ready. Keep the password: it is shown only now.", it: "Account pronto. Conserva la password: la mostro solo ora." },
  password: { pl: "Hasło", en: "Password", it: "Password" },
  copy: { pl: "Kopiuj", en: "Copy", it: "Copia" },
  link: { pl: "Link do logowania", en: "Sign-in link", it: "Link di accesso" },
  linkNote: { pl: "Otwórz go w oknie prywatnym (incognito): w tej przeglądarce wylogowałby Twoje konto.", en: "Open it in a private (incognito) window: in this browser it would sign your account out.", it: "Aprilo in una finestra privata (in incognito): in questo browser disconnetterebbe il tuo account." },
  newPass: { pl: "Nowe hasło", en: "New password", it: "Nuova password" },
  wallet: { pl: "Saldo testowe", en: "Test balance", it: "Saldo di prova" },
  puppet: { pl: "pacynka", en: "puppet", it: "marionetta" },
  tester: { pl: "tester", en: "tester", it: "tester" },
  simOn: { pl: "krok po kroku", en: "step by step", it: "passo per passo" },
  simOff: { pl: "opłacane od razu", en: "paid at once", it: "pagato subito" },
  reload: { pl: "Odśwież", en: "Reload", it: "Aggiorna" },
  enterSite: { pl: "Wejdź jako (strona)", en: "Enter as (site)", it: "Entra come (sito)" },
  enterApp: { pl: "Wejdź jako (aplikacja)", en: "Enter as (app)", it: "Entra come (app)" },
  enterNote: {
    pl: "„Wejdź jako” loguje Cię na to konto testowe w tej samej przeglądarce, bez hasła. U góry zobaczysz złoty pasek „Jesteś w koncie testowym” z przyciskiem „Wróć do administratora”: jedno kliknięcie i wracasz na swoje konto. Hasło i link są potrzebne tylko na innym urządzeniu.",
    en: "“Enter as” signs you in to this test account in this same browser, with no password. At the top you will see a gold bar “You are in a test account” with “Back to administrator”: one click and you are back in your own account. The password and the link are only needed on another device.",
    it: "«Entra come» ti fa entrare in questo account di prova nello stesso browser, senza password. In alto vedrai una barra dorata «Sei in un account di prova» con «Torna all'amministratore»: un clic e torni nel tuo account. Password e link servono solo su un altro dispositivo.",
  },
  namePh: { pl: "np. Anna Testowa (puste = wymyślę imię)", en: "e.g. Anna Test (empty = I'll pick a name)", it: "es. Anna Prova (vuoto = scelgo io un nome)" },
  emailPh: { pl: "puste = Twój e-mail z dopiskiem +hovtest", en: "empty = your e-mail with a +hovtest tag", it: "vuoto = la tua email con +hovtest" },
  quickNote: { pl: "Szybkie przyciski używają nazwy wpisanej wyżej (jeśli jest).", en: "The quick buttons use the name typed above (if any).", it: "I pulsanti rapidi usano il nome scritto sopra (se c'è)." },
  testModeOff: { pl: "Tryb testowy jest wyłączony: włącz go niżej (Strona / Aplikacja), aby konta testowe płaciły na niby.", en: "Test mode is off: switch it on below (Site / App) so test accounts pay with play money.", it: "La modalità di prova è spenta: accendila qui sotto (Sito / App) perché gli account di prova paghino con soldi finti." },
} satisfies Record<string, P3>;

type Persona = { id: string; name: string; credits: number; premium_until: string | null; note: string | null; created_at: string };
type PEntry = { id: number; delta: number; balance: number; reason: string; ref: string | null; amount_pln: number | null; method: string | null; outcome: string | null; refunded: boolean; created_at: string };
type Tester = { id: string; email: string; name: string | null; site: boolean; app: boolean; simulate: boolean; puppet: boolean; label: string | null; pln: number; eur: number; credits: number; premium_until: string | null };
type Plans = { monthly: number; yearly: number; packs: { credits: number; pln: number }[] };

export function TestLab({ plans, testMode, only }: { plans: Plans; testMode: { site: boolean; app: boolean }; only?: "site" }) {
  const loc = useLocale();
  const L = (["pl", "en", "it"].includes(loc) ? loc : "en") as Loc;
  const toast = useToast();
  const sb = supabaseBrowser();
  const date = (d: string | null) => (d ? new Intl.DateTimeFormat(loc, { day: "numeric", month: "short", year: "numeric" }).format(new Date(d)) : "");
  const isPrem = (d: string | null) => !!d && new Date(d).getTime() > Date.now();

  // ——— App personas ———
  const [people, setPeople] = useState<Persona[]>([]);
  const [simId, setSimId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", credits: 0, days: 0, note: "" });
  const [open, setOpen] = useState<string | null>(null);
  const [ledger, setLedger] = useState<PEntry[]>([]);
  const [confirm, setConfirm] = useState("");
  const [buy, setBuy] = useState<{ p: Persona; kind: string; credits: number; amount: number; label: string } | null>(null);
  const [setVal, setSetVal] = useState<Record<string, number>>({});

  const loadPeople = useCallback(async () => {
    const { data } = await sb.from("app_personas").select("id, name, credits, premium_until, note, created_at").order("created_at", { ascending: false });
    setPeople((data ?? []) as Persona[]);
    try { setSimId(localStorage.getItem("hov.app.persona")); } catch { /* storage blocked */ }
  }, [sb]);
  const loadLedger = useCallback(async (id: string) => {
    const { data } = await sb.from("app_persona_ledger").select("id, delta, balance, reason, ref, amount_pln, method, outcome, refunded, created_at").eq("persona_id", id).order("created_at", { ascending: false }).limit(30);
    setLedger((data ?? []) as PEntry[]);
  }, [sb]);
  useEffect(() => { void loadPeople(); }, [loadPeople]);
  useEffect(() => { if (open) void loadLedger(open); }, [open, loadLedger]);

  const create = async (preset?: { name: string; credits: number; days: number }) => {
    const base = form.name.trim() || autoName();
    const f = preset ? { ...preset, name: `${base} · ${preset.name}` } : { ...form, name: base };
    if (!f.name.trim()) return;
    const { error } = await sb.from("app_personas").insert({ name: f.name.trim().slice(0, 60), credits: Math.max(0, f.credits | 0), premium_until: f.days > 0 ? new Date(Date.now() + f.days * 864e5).toISOString() : null, note: ("note" in f ? (f as typeof form).note : "") || null });
    toast(error ? error.message : "✓", error ? "error" : "ok");
    if (!error) { setForm({ name: "", credits: 0, days: 0, note: "" }); void loadPeople(); }
  };
  const adjust = async (p: Persona, a: { credits?: number; days?: number; set?: number; clear?: boolean }) => {
    const { error } = await sb.rpc("app_persona_adjust", { p_persona: p.id, p_credits: a.credits ?? 0, p_days: a.days ?? 0, p_set_credits: a.set ?? null, p_clear_premium: a.clear ?? false, p_note: null });
    toast(error ? error.message : "✓", error ? "error" : "ok");
    void loadPeople();
    if (open === p.id) void loadLedger(p.id);
  };
  const del = async (p: Persona) => {
    if (confirm !== p.id) { setConfirm(p.id); return toast(T.sure[L], "ok"); }
    await sb.from("app_personas").delete().eq("id", p.id);
    if (simId === p.id) { setSimulation(null); setSimId(null); }
    setConfirm("");
    void loadPeople();
  };
  const autoName = () => {
    const pool = ["Anna", "Bianca", "Celina", "Dora", "Ewa", "Flora", "Giulia", "Hanna", "Iga", "Julia", "Kinga", "Lena", "Marta", "Nina", "Olga", "Paola", "Róża", "Sara", "Tosia", "Wiktoria"];
    return `${pool[Math.floor(Math.random() * pool.length)]} Test ${Math.floor(Math.random() * 90 + 10)}`;
  };
  const pickSim = (id: string | null) => { setSimulation(id); setSimId(id); toast("✓", "ok"); };
  const refund = async (e: PEntry) => {
    const { data, error } = await sb.rpc("app_persona_refund", { p_entry: e.id });
    toast(error ? error.message : (data as { ok?: boolean })?.ok ? "✓" : "—", error ? "error" : "ok");
    if (open) void loadLedger(open);
    void loadPeople();
  };

  // ——— Site test accounts ———
  const [testers, setTesters] = useState<Tester[]>([]);
  const [acc, setAcc] = useState({ name: "", label: "", email: "", pln: 1000, eur: 250, credits: 100, days: 0, site: true, app: true, simulate: true });
  const [made, setMade] = useState<{ email: string; password: string } | null>(null);
  const [busy, setBusy] = useState("");
  const [wallet, setWallet] = useState<Record<string, { pln: number; eur: number }>>({});
  const [link, setLink] = useState<{ id: string; url: string } | null>(null);

  const loadTesters = useCallback(async () => {
    const { data } = await sb.rpc("list_testers");
    setTesters((data ?? []) as Tester[]);
  }, [sb]);
  useEffect(() => { void loadTesters(); }, [loadTesters]);
  const call = async (body: Record<string, unknown>) => {
    const { data, error } = await sb.functions.invoke("hov-admin", { body });
    if (error) {
      let msg = error.message;
      try { const j = await (error as { context?: Response }).context?.json(); if (j?.error) msg = j.error; } catch { /* plain */ }
      toast(msg, "error");
      return null;
    }
    return data as Record<string, string>;
  };
  const createAcc = async () => {
    setBusy("create");
    const r = await call({ action: "create", name: acc.name.trim() || autoName(), label: acc.label, email: acc.email || undefined, pln: acc.pln, eur: acc.eur, credits: acc.credits, premiumDays: acc.days, site: acc.site, app: acc.app, simulate: acc.simulate, locale: loc });
    setBusy("");
    if (r?.ok) { setMade({ email: r.email!, password: r.password! }); void loadTesters(); }
  };
  const saveWallet = async (t: Tester, add: boolean) => {
    const w = wallet[t.id] ?? { pln: t.pln, eur: t.eur };
    const { error } = await sb.rpc("test_wallet_set", { p_user: t.id, p_pln: w.pln, p_eur: w.eur, p_add: add });
    toast(error ? error.message : "✓", error ? "error" : "ok");
    setWallet((x) => { const n = { ...x }; delete n[t.id]; return n; });
    void loadTesters();
  };
  const flags = async (t: Tester, simulate: boolean) => {
    const { error } = await sb.rpc("set_tester_flags", { p_user: t.id, p_simulate: simulate, p_label: null });
    toast(error ? error.message : "✓", error ? "error" : "ok");
    void loadTesters();
  };
  const copy = (s: string) => { void navigator.clipboard?.writeText(s); toast("✓", "ok"); };

  const chip = (on: boolean) => cn("rounded-full px-2 py-0.5 text-[10px] uppercase tracking-[0.12em]", on ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : "bg-black/5 text-black/45 dark:bg-white/10 dark:text-white/45");
  const small = "h-9 rounded-md border border-black/10 px-3 text-xs transition hover:bg-black/[0.04] disabled:opacity-50 dark:border-white/15 dark:hover:bg-white/5";
  const buyOpts = [
    { kind: "premium_monthly", credits: 0, amount: plans.monthly, label: T.monthly[L] },
    { kind: "premium_yearly", credits: 0, amount: plans.yearly, label: T.yearly[L] },
    ...plans.packs.map((p) => ({ kind: "credits", credits: p.credits, amount: p.pln, label: `${T.pack[L]} · ${p.credits}` })),
  ];

  return (
    <div className="space-y-6">
      {(only === "site" ? !testMode.site : !testMode.app || !testMode.site) && <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm">{T.testModeOff[L]}</p>}

      {only !== "site" && <Card title={T.appTitle[L]} action={<button type="button" className={btnGhost} onClick={() => void loadPeople()}>{T.reload[L]}</button>}>
        <p className="mb-5 text-sm leading-relaxed text-black/55 dark:text-white/55">{T.appLead[L]}</p>
        <div className="grid gap-3 sm:grid-cols-4">
          <Field label={T.name[L]}><input className={inputClass} value={form.name} maxLength={60} placeholder={T.namePh[L]} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label={T.credits[L]}><input type="number" min={0} className={inputClass} value={form.credits} onChange={(e) => setForm({ ...form, credits: Number(e.target.value) })} /></Field>
          <Field label={T.premiumDays[L]}><input type="number" min={0} className={inputClass} value={form.days} onChange={(e) => setForm({ ...form, days: Number(e.target.value) })} /></Field>
          <Field label={T.note[L]}><input className={inputClass} value={form.note} maxLength={120} onChange={(e) => setForm({ ...form, note: e.target.value })} /></Field>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button type="button" className={btnPrimary} onClick={() => void create()}>{T.create[L]}</button>
          <span className="ml-2 text-xs text-black/45 dark:text-white/45">{T.presets[L]}:</span>
          <button type="button" className={small} onClick={() => void create({ name: T.pOnly[L], credits: 0, days: 30 })}>{T.pOnly[L]}</button>
          <button type="button" className={small} onClick={() => void create({ name: T.cOnly[L], credits: 100, days: 0 })}>{T.cOnly[L]}</button>
          <button type="button" className={small} onClick={() => void create({ name: T.both[L], credits: 100, days: 30 })}>{T.both[L]}</button>
          <button type="button" className={small} onClick={() => void create({ name: T.none[L], credits: 0, days: 0 })}>{T.none[L]}</button>
        </div>
        <p className="mt-2 text-xs text-black/45 dark:text-white/45">{T.quickNote[L]}</p>

        {simId && <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-sky-500/10 px-4 py-3 text-sm"><span>{people.find((p) => p.id === simId)?.name} · {T.active[L]}</span><button type="button" className={small} onClick={() => pickSim(null)}>{T.stop[L]}</button></div>}

        <ul className="mt-5 divide-y divide-black/5 rounded-lg border border-black/5 dark:divide-white/10 dark:border-white/10">
          {people.length === 0 && <li className="p-4 text-sm text-black/45 dark:text-white/45">{T.empty[L]}</li>}
          {people.map((p) => (
            <li key={p.id} className={cn("p-4", simId === p.id && "bg-sky-500/[0.06]")}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium">{p.name}</p>
                  <p className="mt-1 flex flex-wrap gap-2 text-xs text-black/55 dark:text-white/55">
                    <span className="font-mono">{p.credits} {T.credits[L].toLowerCase()}</span>
                    <span className={chip(isPrem(p.premium_until))}>{isPrem(p.premium_until) ? `${T.premium[L]} ${date(p.premium_until)}` : T.noPremium[L]}</span>
                    {p.note && <span>· {p.note}</span>}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className={cn(btnPrimary, "h-9 text-xs")} onClick={() => pickSim(simId === p.id ? null : p.id)}>{simId === p.id ? T.stop[L] : T.use[L]}</button>
                  <a href={`/${loc}/hovapp`} target="_blank" rel="noopener" onClick={() => pickSim(p.id)} className={small + " inline-flex items-center"}>↗ HOV APP</a>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {[10, 50, 100].map((n) => <button key={n} type="button" className={small} onClick={() => void adjust(p, { credits: n })}>+{n}</button>)}
                <button type="button" className={small} onClick={() => void adjust(p, { credits: -10 })}>−10</button>
                <input type="number" min={0} aria-label={T.setTo[L]} className={cn(inputClass, "h-9 w-24")} value={setVal[p.id] ?? p.credits} onChange={(e) => setSetVal({ ...setVal, [p.id]: Number(e.target.value) })} />
                <button type="button" className={small} onClick={() => void adjust(p, { set: setVal[p.id] ?? p.credits })}>{T.setTo[L]}</button>
                <button type="button" className={small} onClick={() => void adjust(p, { days: 30 })}>{T.plus30[L]}</button>
                {isPrem(p.premium_until) && <button type="button" className={small} onClick={() => void adjust(p, { clear: true })}>{T.endPremium[L]}</button>}
                <select aria-label={T.what[L]} className={cn(inputClass, "h-9 w-auto text-xs")} value="" onChange={(e) => { const o = buyOpts[Number(e.target.value)]; if (o) setBuy({ p, ...o }); }}>
                  <option value="">{T.buy[L]}…</option>
                  {buyOpts.map((o, i) => <option key={i} value={i}>{o.label} · {o.amount} zł</option>)}
                </select>
                <button type="button" className={small} onClick={() => setOpen(open === p.id ? null : p.id)}>{T.history[L]}</button>
                <button type="button" className={cn(btnDanger, "h-9 text-xs")} onClick={() => void del(p)}>{confirm === p.id ? T.sure[L] : T.del[L]}</button>
              </div>
              {open === p.id && (
                <ul className="mt-3 space-y-1 rounded-md bg-black/[0.03] p-3 text-xs dark:bg-white/[0.04]">
                  {ledger.map((e) => (
                    <li key={e.id} className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-black/55 dark:text-white/55">{new Date(e.created_at).toLocaleString(loc)} · {e.reason}{e.method ? ` · ${e.method}` : ""}{e.outcome ? ` · ${e.outcome}` : ""}{e.ref ? ` · ${e.ref}` : ""}</span>
                      <span className="flex items-center gap-2 font-mono">{e.delta > 0 ? `+${e.delta}` : e.delta} → {e.balance}{e.amount_pln ? ` · ${e.amount_pln} zł` : ""}
                        {e.reason === "pay" && e.outcome === "success" && (e.refunded ? <span className="text-black/40">{T.refunded[L]}</span> : <button type="button" className="underline" onClick={() => void refund(e)}>{T.refund[L]}</button>)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      </Card>}

      <Card title={T.siteTitle[L]} action={<button type="button" className={btnGhost} onClick={() => void loadTesters()}>{T.reload[L]}</button>}>
        <p className="mb-3 text-sm leading-relaxed text-black/55 dark:text-white/55">{T.siteLead[L]}</p>
        <p className="mb-5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm leading-relaxed">{T.enterNote[L]}</p>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label={T.name[L]}><input className={inputClass} value={acc.name} maxLength={60} placeholder={T.namePh[L]} onChange={(e) => setAcc({ ...acc, name: e.target.value })} /></Field>
          <Field label={T.label[L]}><input className={inputClass} value={acc.label} maxLength={60} onChange={(e) => setAcc({ ...acc, label: e.target.value })} /></Field>
          <Field label={T.email[L]}><input type="email" className={inputClass} value={acc.email} placeholder={T.emailPh[L]} onChange={(e) => setAcc({ ...acc, email: e.target.value })} /></Field>
          <Field label={T.pln[L]}><input type="number" min={0} className={inputClass} value={acc.pln} onChange={(e) => setAcc({ ...acc, pln: Number(e.target.value) })} /></Field>
          <Field label={T.eur[L]}><input type="number" min={0} className={inputClass} value={acc.eur} onChange={(e) => setAcc({ ...acc, eur: Number(e.target.value) })} /></Field>
          <Field label={`${T.credits[L]} · ${T.premiumDays[L]}`}>
            <span className="flex gap-2"><input type="number" min={0} className={inputClass} value={acc.credits} onChange={(e) => setAcc({ ...acc, credits: Number(e.target.value) })} /><input type="number" min={0} className={inputClass} value={acc.days} onChange={(e) => setAcc({ ...acc, days: Number(e.target.value) })} /></span>
          </Field>
        </div>
        <div className="mt-3 flex flex-wrap gap-4 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" checked={acc.site} onChange={(e) => setAcc({ ...acc, site: e.target.checked })} className="h-4 w-4 accent-[#B08D57]" />{T.site[L]}</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={acc.app} onChange={(e) => setAcc({ ...acc, app: e.target.checked })} className="h-4 w-4 accent-[#B08D57]" />{T.app[L]}</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={acc.simulate} onChange={(e) => setAcc({ ...acc, simulate: e.target.checked })} className="h-4 w-4 accent-[#B08D57]" />{T.simulate[L]}</label>
        </div>
        <div className="mt-4"><button type="button" className={btnPrimary} disabled={busy === "create"} onClick={() => void createAcc()}>{busy === "create" ? "…" : T.createAcc[L]}</button></div>
        {made && (
          <div className="mt-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm">
            <p className="font-medium">{T.made[L]}</p>
            <p className="mt-2 flex flex-wrap items-center gap-2 font-mono text-xs">{made.email} <button type="button" className={small} onClick={() => copy(made.email)}>{T.copy[L]}</button></p>
            <p className="mt-1 flex flex-wrap items-center gap-2 font-mono text-xs">{T.password[L]}: {made.password} <button type="button" className={small} onClick={() => copy(made.password)}>{T.copy[L]}</button></p>
          </div>
        )}

        <ul className="mt-5 divide-y divide-black/5 rounded-lg border border-black/5 dark:divide-white/10 dark:border-white/10">
          {testers.length === 0 && <li className="p-4 text-sm text-black/45 dark:text-white/45">{T.empty[L]}</li>}
          {testers.map((t) => {
            const w = wallet[t.id] ?? { pln: t.pln, eur: t.eur };
            return (
              <li key={t.id} className="p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium">{t.name || t.email} {t.label && <span className="text-black/45 dark:text-white/45">· {t.label}</span>}</p>
                    <p className="mt-0.5 truncate font-mono text-xs text-black/50 dark:text-white/50">{t.email}</p>
                    <p className="mt-1.5 flex flex-wrap gap-1.5">
                      <span className={chip(t.puppet)}>{t.puppet ? T.puppet[L] : T.tester[L]}</span>
                      <span className={chip(t.site)}>{T.site[L]}</span>
                      <span className={chip(t.app)}>{T.app[L]}</span>
                      <button type="button" onClick={() => void flags(t, !t.simulate)} className={chip(t.simulate)}>{t.simulate ? T.simOn[L] : T.simOff[L]}</button>
                      <span className={chip(isPrem(t.premium_until))}>{isPrem(t.premium_until) ? `Premium ${date(t.premium_until)}` : T.noPremium[L]}</span>
                      <span className="text-xs text-black/50 dark:text-white/50">{t.credits} {T.credits[L].toLowerCase()}</span>
                    </p>
                  </div>
                  {t.puppet && (
                    <div className="flex flex-wrap gap-2">
                      <button type="button" className={cn(btnPrimary, "h-9 text-xs")} disabled={!!busy} onClick={async () => { setBusy(t.id); const r = await enterAs(t.id, t.name || t.email, `/${loc}/account`); setBusy(""); if (r !== "ok") toast(r, "error"); }}>{T.enterSite[L]}</button>
                      {t.app && <button type="button" className={small} disabled={!!busy} onClick={async () => { setBusy(t.id); const r = await enterAs(t.id, t.name || t.email, `/${loc}/hovapp`); setBusy(""); if (r !== "ok") toast(r, "error"); }}>{T.enterApp[L]}</button>}
                      <button type="button" className={small} disabled={!!busy} onClick={async () => { setBusy(t.id); const r = await call({ action: "link", user: t.id, next: "/account" }); setBusy(""); if (r?.url) setLink({ id: t.id, url: r.url }); }}>{T.link[L]}</button>
                      <button type="button" className={small} disabled={!!busy} onClick={async () => { const r = await call({ action: "password", user: t.id }); if (r?.password) setMade({ email: t.email, password: r.password }); }}>{T.newPass[L]}</button>
                      <button type="button" className={cn(btnDanger, "h-9 text-xs")} onClick={async () => { if (confirm !== t.id) { setConfirm(t.id); return toast(T.sure[L], "ok"); } setConfirm(""); const r = await call({ action: "delete", user: t.id }); if (r?.ok) void loadTesters(); }}>{confirm === t.id ? T.sure[L] : T.del[L]}</button>
                    </div>
                  )}
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-black/55 dark:text-white/55">{T.wallet[L]}:</span>
                  <input type="number" min={0} aria-label="PLN" className={cn(inputClass, "h-9 w-28")} value={w.pln} onChange={(e) => setWallet({ ...wallet, [t.id]: { ...w, pln: Number(e.target.value) } })} /><span>zł</span>
                  <input type="number" min={0} aria-label="EUR" className={cn(inputClass, "h-9 w-28")} value={w.eur} onChange={(e) => setWallet({ ...wallet, [t.id]: { ...w, eur: Number(e.target.value) } })} /><span>€</span>
                  <button type="button" className={small} onClick={() => void saveWallet(t, false)}>{T.setTo[L]}</button>
                  <button type="button" className={small} onClick={() => void saveWallet(t, true)}>{T.add[L]}</button>
                </div>
                {link?.id === t.id && (
                  <div className="mt-3 rounded-md bg-black/[0.03] p-3 text-xs dark:bg-white/[0.04]">
                    <p className="text-black/60 dark:text-white/60">{T.linkNote[L]}</p>
                    <p className="mt-2 flex items-center gap-2"><input readOnly value={link.url} className={cn(inputClass, "h-9 font-mono text-[11px]")} onFocus={(e) => e.currentTarget.select()} /><button type="button" className={small} onClick={() => copy(link.url)}>{T.copy[L]}</button></p>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </Card>

      {buy && (
        <SimCheckout
          tone="site" title={`${buy.p.name} · ${buy.label}`} amount={buy.amount} currency="PLN"
          onPay={async (m: SimMethod, o: SimOutcome): Promise<SimResult> => {
            const { data, error } = await sb.rpc("app_persona_pay", { p_persona: buy.p.id, p_kind: buy.kind, p_credits: buy.credits, p_method: m, p_outcome: o });
            void loadPeople();
            if (open === buy.p.id) void loadLedger(buy.p.id);
            return error || !data ? { ok: false, outcome: "error" } : (data as SimResult);
          }}
          onClose={() => setBuy(null)}
        />
      )}
    </div>
  );
}
