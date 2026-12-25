"use client";
/* eslint-disable @next/next/no-img-element */
/**
 * One-touch AI switches (AI total, site admin, app admin, app features, public site, Venus + AI) and the
 * «Venus + AI / Pure AI» settings (what the AI knows about House of Venus, mode per place). Light and dark.
 * Shown in AI Venus Studio, AI Venus Mini and the admin of the HOV APP. Every change is saved at once;
 * «Default» puts back the starting values.
 */
import { useEffect, useState } from "react";
import { Link } from "@/i18n/navigation";
import { aiProviders, askAi, type AiProv } from "@/lib/ai-client";
import { favicon, modeOf } from "@/lib/ai-settings";
import { useLocale } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { setSetting } from "@/lib/save-setting";
import { setBill } from "@/lib/ai-bill";
import { BillLegend, BillTag, provHost } from "./BillTag";
import { AI_BRAIN_DEFAULT, AI_KNOWLEDGE, AI_PLACES, normalizeAi, type AiBrain, type AiMode, type AiPlace, type AiSettings } from "@/lib/ai-settings";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { VisionSettings } from "@/lib/vision-settings";

const T = {
  en: {
    pv: "Active services", pvLead: "A service you don't pay any more (subscription ended, no credits) can be switched off: its models are skipped everywhere (chat, images, scanners, lab) and the next model of the list answers. Free services keep working. Switch it on again when you renew.", pvFree: "Only free services", pvAll: "Switch all on", kind: { nokey: "Free, no key", free: "Free", sub: "Subscription", paid: "Pay per use", trial: "Trial credits" } as Record<string, string>, nokey: "no key yet", keys: "keys", subOff: "Its subscription is marked as not active in Costs: switch the service off?", off1: "Switch off", onS: "On", offS: "Off", load: "Loading…",
    sw: "AI switches", swLead: "Every switch works at once, for everyone. With «AI total» off nothing uses AI, not even the dashboards (you can always switch it on again here).",
    staffU: "Staff without limits", staffUH: "Admin and staff: unlimited reports, readings, scanners and AI answers (limits stay for everyone else)", all: "AI total", allH: "All AI: site, app, both admin panels", site: "AI in the site admin", siteH: "Admin, AI Venus Mini, AI Venus Studio", app: "AI in the app admin", appH: "Admin of the HOV APP", feat: "AI features in the app", featH: "Scanners of the HOV APP for members", pub: "AI on the public site", pubH: "Tools on houseofvenus.pl (off by default)", venus: "Venus + AI", venusH: "The AI knows House of Venus (off = Pure AI everywhere)",
    allOn: "Switch all on", allOff: "Switch all off", def: "Default", saved: "Saved", err: "Not saved",
    br: "Venus + AI or Pure AI", brLead: "Venus + AI answers as part of House of Venus: it knows House of Venus, its shop, astrology, app and tone, and in the chat it reads live data. Pure AI is a plain AI, not linked to House of Venus. Choose the mode for every place.",
    toggle: "The team can switch mode by hand in the chat", know: "What the AI knows about House of Venus", knowH: "Written in English (works best with every model). Keep it short and true: it goes before every answer in Venus + AI mode.", knowDef: "Default text", save: "Save",
    places: { chat: "Venus Assistant chat", text: "Text studio (write, translate, summarise)", image: "Images (house image style)", vision: "Photo tools (scanners, lab)", quick: "Quick AI panel of the app admin", uncensored: "Uncensored" } as Record<AiPlace, string>,
    m: { venus: "Venus + AI", pure: "Pure AI" } as Record<AiMode, string>,
    q: "Quick AI", qLead: "Ask anything, have a text written or translated. Full tools: AI Venus Studio and AI Venus Mini on the site.", qPh: "e.g. write 3 short Instagram captions for a 70s silk dress", ask: "Ask", busyQ: "Thinking…", studio: "Open AI Venus Studio", mini: "Open AI Venus Mini", copy: "Copy",
  },
  it: {
    pv: "Servizi attivi", pvLead: "Un servizio che non paghi più (abbonamento finito, crediti esauriti) si può spegnere: i suoi modelli vengono saltati ovunque (chat, immagini, scanner, laboratorio) e risponde il modello successivo della lista. I servizi gratuiti continuano a funzionare. Riaccendilo quando rinnovi.", pvFree: "Solo servizi gratuiti", pvAll: "Accendi tutti", kind: { nokey: "Gratis, senza chiave", free: "Gratis", sub: "Abbonamento", paid: "A consumo", trial: "Crediti di prova" } as Record<string, string>, nokey: "manca la chiave", keys: "chiavi", subOff: "Il suo abbonamento è segnato come non attivo in Costi: spegnere il servizio?", off1: "Spegni", onS: "Acceso", offS: "Spento", load: "Carico…",
    sw: "Interruttori dell'IA", swLead: "Ogni interruttore vale subito, per tutti. Con «IA totale» spenta niente usa l'IA, nemmeno le dashboard (puoi sempre riaccenderla da qui).",
    staffU: "Staff senza limiti", staffUH: "Amministratore e staff: report, letture, scanner e risposte IA infiniti (i limiti restano per tutti gli altri)", all: "IA totale", allH: "Tutta l'IA: sito, app, i due pannelli admin", site: "IA nell'admin del sito", siteH: "Admin, AI Venus Mini, AI Venus Studio", app: "IA nell'admin dell'app", appH: "Admin della HOV APP", feat: "Funzioni IA nell'app", featH: "Scanner della HOV APP per i membri", pub: "IA sul sito pubblico", pubH: "Strumenti su houseofvenus.pl (spenta di base)", venus: "Venus + IA", venusH: "L'IA conosce House of Venus (spenta = IA pura ovunque)",
    allOn: "Accendi tutto", allOff: "Spegni tutto", def: "Predefiniti", saved: "Salvato", err: "Non salvato",
    br: "Venus + IA o IA pura", brLead: "Venus + IA risponde come parte di House of Venus: conosce House of Venus, il negozio, l'astrologia, l'app e il tono, e nella chat legge i dati dal vivo. IA pura è un'IA semplice, scollegata da House of Venus. Scegli la modalità per ogni parte.",
    toggle: "Il team può cambiare modalità a mano nella chat", know: "Cosa sa l'IA di House of Venus", knowH: "Scritto in inglese (funziona meglio con tutti i modelli). Breve e vero: va prima di ogni risposta in modalità Venus + IA.", knowDef: "Testo predefinito", save: "Salva",
    places: { chat: "Chat Venus Assistant", text: "Studio testi (scrivi, traduci, riassumi)", image: "Immagini (stile di House of Venus)", vision: "Strumenti foto (scanner, laboratorio)", quick: "Pannello IA rapido dell'admin app", uncensored: "Senza filtri" } as Record<AiPlace, string>,
    m: { venus: "Venus + IA", pure: "IA pura" } as Record<AiMode, string>,
    q: "IA rapida", qLead: "Chiedi qualcosa, fatti scrivere o tradurre un testo. Strumenti completi: AI Venus Studio e AI Venus Mini sul sito.", qPh: "es. scrivi 3 brevi didascalie Instagram per un abito di seta anni '70", ask: "Chiedi", busyQ: "Penso…", studio: "Apri AI Venus Studio", mini: "Apri AI Venus Mini", copy: "Copia",
  },
  pl: {
    pv: "Aktywne usługi", pvLead: "Usługę, za którą już nie płacisz (koniec subskrypcji, brak kredytów), można wyłączyć: jej modele są pomijane wszędzie (czat, obrazy, skanery, laboratorium) i odpowiada następny model z listy. Darmowe usługi działają dalej. Włącz ją ponownie po odnowieniu.", pvFree: "Tylko darmowe usługi", pvAll: "Włącz wszystkie", kind: { nokey: "Darmowe, bez klucza", free: "Darmowe", sub: "Subskrypcja", paid: "Płatne za użycie", trial: "Kredyty próbne" } as Record<string, string>, nokey: "brak klucza", keys: "klucze", subOff: "Jego subskrypcja jest oznaczona jako nieaktywna w Kosztach: wyłączyć usługę?", off1: "Wyłącz", onS: "Włączone", offS: "Wyłączone", load: "Ładuję…",
    sw: "Przełączniki AI", swLead: "Każdy przełącznik działa od razu, dla wszystkich. Gdy «AI całkowicie» jest wyłączone, nic nie używa AI, nawet panele (zawsze możesz je tu włączyć).",
    staffU: "Zespół bez limitów", staffUH: "Administrator i zespół: raporty, odczyty, skanery i odpowiedzi AI bez limitu (limity zostają dla wszystkich innych)", all: "AI całkowicie", allH: "Całe AI: strona, aplikacja, oba panele admina", site: "AI w panelu strony", siteH: "Admin, AI Venus Mini, AI Venus Studio", app: "AI w panelu aplikacji", appH: "Admin HOV APP", feat: "Funkcje AI w aplikacji", featH: "Skanery HOV APP dla członków", pub: "AI na stronie publicznej", pubH: "Narzędzia na houseofvenus.pl (domyślnie wyłączone)", venus: "Venus + AI", venusH: "AI zna House of Venus (wyłączone = czyste AI wszędzie)",
    allOn: "Włącz wszystko", allOff: "Wyłącz wszystko", def: "Domyślne", saved: "Zapisano", err: "Nie zapisano",
    br: "Venus + AI czy czyste AI", brLead: "Venus + AI odpowiada jako część House of Venus: zna House of Venus, sklep, astrologię, aplikację i ton, a w czacie czyta dane na żywo. Czyste AI to zwykłe AI, niepowiązane z House of Venus. Wybierz tryb dla każdego miejsca.",
    toggle: "Zespół może zmieniać tryb ręcznie w czacie", know: "Co AI wie o House of Venus", knowH: "Po angielsku (działa najlepiej z każdym modelem). Krótko i prawdziwie: trafia przed każdą odpowiedź w trybie Venus + AI.", knowDef: "Tekst domyślny", save: "Zapisz",
    places: { chat: "Czat Venus Assistant", text: "Studio tekstów (pisz, tłumacz, streszczaj)", image: "Obrazy (styl House of Venus)", vision: "Narzędzia zdjęć (skanery, laboratorium)", quick: "Szybki panel AI admina aplikacji", uncensored: "Bez cenzury" } as Record<AiPlace, string>,
    m: { venus: "Venus + AI", pure: "Czyste AI" } as Record<AiMode, string>,
    q: "Szybkie AI", qLead: "Zapytaj o cokolwiek, poproś o tekst lub tłumaczenie. Pełne narzędzia: AI Venus Studio i AI Venus Mini na stronie.", qPh: "np. napisz 3 krótkie opisy na Instagram do jedwabnej sukni z lat 70.", ask: "Zapytaj", busyQ: "Myślę…", studio: "Otwórz AI Venus Studio", mini: "Otwórz AI Venus Mini", copy: "Kopiuj",
  },
};
function useT() {
  const locale = useLocale();
  return T[(locale as keyof typeof T)] ?? T.en;
}

/** Fresh copy of a setting before saving, so two panels open at once don't overwrite each other. */
async function fresh<V>(key: string, fallback: V): Promise<V> {
  try {
    const { data } = await supabaseBrowser().from("site_settings").select("value").eq("key", key).maybeSingle();
    return (data?.value as V) ?? fallback;
  } catch {
    return fallback;
  }
}
export async function saveAi(patch: Partial<AiSettings>, base: AiSettings) {
  const cur = normalizeAi(await fresh<unknown>("ai", base));
  const next = { ...cur, ...patch };
  const r = await setSetting("ai", next);
  if (r.ok) setBill({ off: next.off, subs: next.subs });
  return r;
}

function Switch({ on, label, help, onChange, big }: { on: boolean; label: string; help: string; onChange: (v: boolean) => void; big?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className={`flex w-full min-w-0 items-center gap-3 rounded-xl border p-3 text-left transition ${on ? "border-emerald-500/40 bg-emerald-500/[0.06]" : "border-black/10 dark:border-white/15"} ${big ? "sm:col-span-2" : ""}`}>
      <span className={`relative h-6 w-11 shrink-0 rounded-full transition ${on ? "bg-emerald-600" : "bg-black/20 dark:bg-white/20"}`}><span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${on ? "left-[22px]" : "left-0.5"}`} /></span>
      <span className="min-w-0">
        <span className={`block font-medium break-words ${big ? "text-base" : "text-sm"}`}>{label}</span>
        <span className="block text-[11px] leading-snug break-words opacity-60">{help}</span>
      </span>
    </button>
  );
}

export function AiSwitches({ ai, vision }: { ai: AiSettings; vision: VisionSettings }) {
  const t = useT();
  const router = useRouter();
  const [a, setA] = useState({ on: ai.on, adminSite: ai.adminSite, adminApp: ai.adminApp, brain: ai.brain.on, staffUnlimited: ai.staffUnlimited });
  const [v, setV] = useState({ on: vision.on, site: vision.site });
  const [msg, setMsg] = useState("");
  const put = async (na: typeof a, nv: typeof v) => {
    setA(na);
    setV(nv);
    const cur = normalizeAi(await fresh<unknown>("ai", ai));
    const r1 = await setSetting("ai", { ...cur, on: na.on, adminSite: na.adminSite, adminApp: na.adminApp, staffUnlimited: na.staffUnlimited, brain: { ...cur.brain, on: na.brain } });
    const vc = await fresh<Record<string, unknown>>("vision", vision as unknown as Record<string, unknown>);
    const r2 = nv.on !== v.on || nv.site !== v.site ? await setSetting("vision", { ...vc, on: nv.on, site: nv.site }) : { ok: true };
    setMsg(r1.ok && r2.ok ? t.saved : t.err);
    setTimeout(() => setMsg(""), 1800);
    router.refresh();
  };
  return (
    <section className="rounded-2xl border border-black/[0.08] bg-white p-4 sm:p-5 dark:border-white/10 dark:bg-white/[0.03]">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-display text-xl">{t.sw}</h3>
          <p className="mt-1 max-w-2xl text-xs break-words opacity-65">{t.swLead}</p>
        </div>
        {msg && <span className="text-xs text-emerald-600 dark:text-emerald-300">{msg}</span>}
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <Switch big on={a.on} label={t.all} help={t.allH} onChange={(x) => void put({ ...a, on: x }, v)} />
        <Switch on={a.adminSite} label={t.site} help={t.siteH} onChange={(x) => void put({ ...a, adminSite: x }, v)} />
        <Switch on={a.adminApp} label={t.app} help={t.appH} onChange={(x) => void put({ ...a, adminApp: x }, v)} />
        <Switch on={v.on} label={t.feat} help={t.featH} onChange={(x) => void put(a, { ...v, on: x })} />
        <Switch on={v.site} label={t.pub} help={t.pubH} onChange={(x) => void put(a, { ...v, site: x })} />
        <Switch big on={a.brain} label={t.venus} help={t.venusH} onChange={(x) => void put({ ...a, brain: x }, v)} />
        <Switch big on={a.staffUnlimited} label={t.staffU} help={t.staffUH} onChange={(x) => void put({ ...a, staffUnlimited: x }, v)} />
      </div>
      <div className="mt-3 flex flex-wrap gap-2 text-xs">
        <button type="button" onClick={() => void put({ on: true, adminSite: true, adminApp: true, brain: true, staffUnlimited: true }, { on: true, site: v.site })} className="h-9 rounded-full border border-black/10 px-3 dark:border-white/15">{t.allOn}</button>
        <button type="button" onClick={() => void put({ ...a, on: false }, { on: false, site: false })} className="h-9 rounded-full border border-red-500/40 px-3 text-red-600 dark:text-red-300">{t.allOff}</button>
        <button type="button" onClick={() => void put({ on: true, adminSite: true, adminApp: true, brain: true, staffUnlimited: true }, { on: true, site: false })} className="h-9 rounded-full border border-black/10 px-3 dark:border-white/15">↺ {t.def}</button>
      </div>
    </section>
  );
}

/** Services on/off: a service without subscription or credits is switched off and skipped everywhere; free ones stay. */
export function ProviderSwitches({ ai }: { ai: AiSettings }) {
  const t = useT();
  const router = useRouter();
  const [off, setOff] = useState<string[]>(ai.off ?? []);
  const [list, setList] = useState<[string, AiProv][] | null>(null);
  const [msg, setMsg] = useState("");
  useEffect(() => { void aiProviders().then((r) => setList("providers" in r && r.providers ? Object.entries(r.providers) : [])); }, []);
  const put = async (next: string[]) => {
    setOff(next);
    const r = await saveAi({ off: next }, ai);
    setMsg(r.ok ? t.saved : t.err);
    setTimeout(() => setMsg(""), 1800);
    router.refresh();
  };
  const paid = (p: AiProv) => p.kind === "sub" || p.kind === "paid" || p.kind === "trial";
  const subOff = (k: string) => ai.subs.some((x) => x.p === k && !x.on);
  const ORDER = ["sub", "paid", "trial", "free", "nokey"];
  return (
    <section className="rounded-2xl border border-black/[0.08] bg-white p-4 sm:p-5 dark:border-white/10 dark:bg-white/[0.03]">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-display text-xl">{t.pv}</h3>
          <p className="mt-1 max-w-2xl text-xs break-words opacity-65">{t.pvLead}</p>
        </div>
        {msg && <span className="text-xs text-emerald-600 dark:text-emerald-300">{msg}</span>}
      </div>
      {!list ? <p className="mt-3 text-xs opacity-60">{t.load}</p> : (
        <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {[...list].sort((a, b) => ORDER.indexOf(a[1].kind) - ORDER.indexOf(b[1].kind) || a[1].name.localeCompare(b[1].name)).map(([k, p]) => {
            const on = !off.includes(k);
            return (
              <div key={k} className={`flex min-w-0 flex-col gap-2 rounded-xl border p-3 ${on ? "border-emerald-500/30" : "border-red-500/30 bg-red-500/[0.04]"}`}>
                <button type="button" role="switch" aria-checked={on} onClick={() => void put(on ? [...off, k] : off.filter((x) => x !== k))} className="flex min-w-0 items-center gap-3 text-left">
                  <span className={`relative h-6 w-11 shrink-0 rounded-full transition ${on ? "bg-emerald-600" : "bg-black/20 dark:bg-white/20"}`}><span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${on ? "left-[22px]" : "left-0.5"}`} /></span>
                  <span className="min-w-0">
                    <span className="flex min-w-0 items-center gap-1.5 text-sm font-medium break-words">{provHost(k) && <img src={favicon(provHost(k))} alt="" className="h-4 w-4 shrink-0 rounded-sm" />}<span className="min-w-0 break-words">{p.name}</span><BillTag provider={k} /></span>
                    <span className="flex flex-wrap gap-1 text-[10px]">
                      <span className={`rounded-full px-2 py-0.5 ${paid(p) ? "bg-amber-500/15 text-amber-700 dark:text-amber-200" : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-200"}`}>{t.kind[p.kind] ?? p.kind}</span>
                      <span className="rounded-full bg-black/5 px-2 py-0.5 dark:bg-white/10">{on ? t.onS : t.offS}</span>
                      {!p.ready && <span className="rounded-full bg-black/5 px-2 py-0.5 opacity-70 dark:bg-white/10">{t.nokey}</span>}
                      {p.keys.length > 1 && <span className="rounded-full bg-black/5 px-2 py-0.5 dark:bg-white/10">{p.keys.length} {t.keys}</span>}
                    </span>
                  </span>
                </button>
                {on && subOff(k) && (
                  <div className="flex flex-wrap items-center gap-2 rounded-lg bg-amber-500/10 p-2 text-[11px]">
                    <span className="min-w-0 flex-1 break-words">{t.subOff}</span>
                    <button type="button" onClick={() => void put([...off, k])} className="h-8 shrink-0 rounded-full border border-red-500/40 px-3 text-red-600 dark:text-red-300">{t.off1}</button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
      <BillLegend className="mt-3" />
      <div className="mt-3 flex flex-wrap gap-2 text-xs">
        <button type="button" onClick={() => void put((list ?? []).filter(([, p]) => paid(p)).map(([k]) => k))} className="h-9 rounded-full border border-amber-500/40 px-3">{t.pvFree}</button>
        <button type="button" onClick={() => void put([])} className="h-9 rounded-full border border-black/10 px-3 dark:border-white/15">{t.pvAll}</button>
        <button type="button" onClick={() => void put([])} className="h-9 rounded-full border border-black/10 px-3 dark:border-white/15">↺ {t.def}</button>
      </div>
    </section>
  );
}

export function BrainSettings({ ai }: { ai: AiSettings }) {
  const t = useT();
  const router = useRouter();
  const [b, setB] = useState<AiBrain>(ai.brain);
  const [msg, setMsg] = useState("");
  const save = async (nb: AiBrain) => {
    setB(nb);
    const r = await saveAi({ brain: nb }, ai);
    setMsg(r.ok ? t.saved : t.err);
    setTimeout(() => setMsg(""), 1800);
    router.refresh();
  };
  return (
    <section className="rounded-2xl border border-black/[0.08] bg-white p-4 sm:p-5 dark:border-white/10 dark:bg-white/[0.03]">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-display text-xl">{t.br}</h3>
          <p className="mt-1 max-w-3xl text-xs break-words opacity-65">{t.brLead}</p>
        </div>
        {msg && <span className="text-xs text-emerald-600 dark:text-emerald-300">{msg}</span>}
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <Switch big on={b.on} label={t.venus} help={t.venusH} onChange={(x) => void save({ ...b, on: x })} />
        <Switch big on={b.toggle} label={t.toggle} help="" onChange={(x) => void save({ ...b, toggle: x })} />
      </div>
      <ul className={`mt-4 divide-y divide-black/[0.06] dark:divide-white/10 ${b.on ? "" : "opacity-50"}`}>
        {AI_PLACES.map((p) => (
          <li key={p} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
            <span className="min-w-0 flex-1 basis-48 text-sm break-words">{t.places[p]}</span>
            <span className="inline-flex shrink-0 overflow-hidden rounded-full border border-black/10 text-xs dark:border-white/15">
              {(["venus", "pure"] as const).map((m) => <button key={m} type="button" disabled={!b.on} onClick={() => void save({ ...b, places: { ...b.places, [p]: m } })} className={`h-8 px-3 whitespace-nowrap ${b.places[p] === m ? "bg-[#B08D57] text-white" : ""}`}>{t.m[m]}</button>)}
            </span>
          </li>
        ))}
      </ul>
      <label className="mt-4 block">
        <span className="text-sm font-medium">{t.know}</span>
        <span className="block text-[11px] opacity-60">{t.knowH}</span>
        <textarea rows={10} value={b.knowledge} onChange={(e) => setB({ ...b, knowledge: e.target.value })} className="mt-2 w-full rounded-lg border border-black/10 bg-transparent p-3 text-sm leading-relaxed dark:border-white/15" />
      </label>
      <div className="mt-3 flex flex-wrap gap-2 text-xs">
        <button type="button" onClick={() => void save(b)} className="h-10 rounded-lg bg-[#B08D57] px-5 text-sm text-white">{t.save}</button>
        <button type="button" onClick={() => setB({ ...b, knowledge: AI_KNOWLEDGE })} className="h-10 rounded-lg border border-black/10 px-3 dark:border-white/15">{t.knowDef}</button>
        <button type="button" onClick={() => void save(AI_BRAIN_DEFAULT)} className="h-10 rounded-lg border border-black/10 px-3 dark:border-white/15">↺ {t.def}</button>
      </div>
    </section>
  );
}

/** Quick AI panel of the HOV APP admin: switches + one question box + links to the two big dashboards. */
export function AiQuick({ ai, vision }: { ai: AiSettings; vision: VisionSettings }) {
  const t = useT();
  const locale = useLocale();
  const [mode, setMode] = useState<AiMode>(modeOf(ai.brain, "quick"));
  const [q, setQ] = useState("");
  const [out, setOut] = useState("");
  const [busy, setBusy] = useState(false);
  const go = async () => {
    if (!q.trim() || busy) return;
    setBusy(true);
    const r = await askAi("write", [{ role: "user", content: q.trim() }], locale, undefined, { place: "quick", mode });
    setBusy(false);
    setOut(r.ok ? r.reply : `✗ ${r.error}`);
  };
  return (
    <div data-theme="dark" className="space-y-4 text-white">
      <AiSwitches ai={ai} vision={vision} />
      <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5">
        <h3 className="font-display text-xl">{t.q}</h3>
        <p className="mt-1 text-xs opacity-65">{t.qLead}</p>
        {ai.brain.on && ai.brain.toggle && (
          <span className="mt-3 inline-flex overflow-hidden rounded-full border border-white/15 text-xs">
            {(["venus", "pure"] as const).map((m) => <button key={m} type="button" onClick={() => setMode(m)} className={`h-8 px-3 whitespace-nowrap ${mode === m ? "bg-[#B08D57] text-white" : ""}`}>{t.m[m]}</button>)}
          </span>
        )}
        <textarea rows={3} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.qPh} className="mt-3 w-full rounded-lg border border-white/15 bg-transparent p-3 text-sm" />
        <button type="button" onClick={() => void go()} disabled={busy || !q.trim()} className="mt-2 h-10 rounded-lg bg-[#B08D57] px-5 text-sm text-white disabled:opacity-50">{busy ? t.busyQ : t.ask}</button>
        {out && <div className="mt-3 rounded-lg bg-white/[0.05] p-3 text-sm whitespace-pre-wrap break-words">{out}<button type="button" onClick={() => void navigator.clipboard?.writeText(out)} className="mt-2 block text-xs underline">{t.copy}</button></div>}
        <div className="mt-4 flex flex-wrap gap-2 text-xs">
          <Link href="/aistudio" className="inline-flex h-9 items-center rounded-full border border-white/20 px-4">{t.studio} ↗</Link>
          <Link href="/admin/ai" className="inline-flex h-9 items-center rounded-full border border-white/20 px-4">{t.mini} ↗</Link>
        </div>
      </section>
    </div>
  );
}
