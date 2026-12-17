"use client";
/**
 * Admin › HOV APP › Areas: the level of each section of the app, the text of its locked card, the links to the
 * site; and Admin › HOV APP › Promotions (trial days, birthday gift, invite a friend). Three languages.
 */
import { NumInput } from "@/components/ui/NumInput";
import { useLocale } from "next-intl";
import { useState, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { setSetting } from "@/lib/actions/admin";
import { APP_AREAS_DEFAULT, AREA_DEFS, AREA_MODES, AREA_RULE_DEFAULT, type AppAreas, type AreaMode, type AreaRule } from "@/lib/app-areas";
import { APP_PROMO_DEFAULT, type AppPromo } from "@/lib/app-promo";
import { cn } from "@/lib/cn";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card, inputClass } from "./ui";

type Loc = "pl" | "en" | "it";
const LOCS: Loc[] = ["pl", "en", "it"];
const T = {
  title: { pl: "Obszary aplikacji: kto co widzi", en: "App areas: who sees what", it: "Aree dell'app: chi vede cosa" },
  lead: {
    pl: "Dla każdej sekcji aplikacji wybierz poziom. Zamknięta sekcja pokazuje kartę z ceną nad rozmytym podglądem. Opłata za obszar jest sprawdzana na serwerze. Administratorka widzi wszystko otwarte, chyba że testuje aplikację jako profil testowy (zakładka Testy).",
    en: "Choose a level for each section of the app. A closed section shows a card with the price over a blurred preview. Paying for an area is checked on the server. The administrator sees everything open, unless she tries the app as a test profile (Tests tab).",
    it: "Scegli un livello per ogni sezione dell'app. Una sezione chiusa mostra una scheda con il prezzo sopra un'anteprima sfocata. Il pagamento di un'area è controllato sul server. L'amministratrice vede tutto aperto, tranne quando prova l'app come profilo di test (scheda Test).",
  },
  mode: {
    open: { pl: "Otwarte dla wszystkich", en: "Open to everyone", it: "Aperta a tutti" },
    account: { pl: "Z darmowym kontem", en: "With a free account", it: "Con account gratuito" },
    credits: { pl: "Za Venus Point (raz na zawsze)", en: "Venus Point (once for good)", it: "Venus Point (una volta per sempre)" },
    premium: { pl: "Tylko Premium", en: "Premium only", it: "Solo Premium" },
    either: { pl: "Premium lub Venus Point", en: "Premium or Venus Point", it: "Premium o Venus Point" },
    soon: { pl: "Wkrótce (widoczne, zamknięte)", en: "Coming soon (visible, closed)", it: "In arrivo (visibile, chiusa)" },
    hidden: { pl: "Ukryte", en: "Hidden", it: "Nascosta" },
  } as Record<AreaMode, Record<Loc, string>>,
  cost: { pl: "Venus Point", en: "Venus Point", it: "Venus Point" },
  preview: { pl: "Rozmyty podgląd strony pod kartą", en: "Blurred preview of the page under the card", it: "Anteprima sfocata della pagina sotto la scheda" },
  texts: { pl: "Tytuł i tekst karty (puste = tekst domyślny)", en: "Title and text of the card (empty = default text)", it: "Titolo e testo della scheda (vuoto = testo predefinito)" },
  ttl: { pl: "Tytuł", en: "Title", it: "Titolo" },
  txt: { pl: "Tekst", en: "Text", it: "Testo" },
  img: { pl: "Obraz na górze karty (adres, opcjonalnie)", en: "Picture on top of the card (address, optional)", it: "Immagine in cima alla scheda (indirizzo, facoltativa)" },
  more: { pl: "Teksty karty", en: "Card texts", it: "Testi della scheda" },
  links: { pl: "Odnośniki do strony w aplikacji", en: "Links to the site inside the app", it: "Collegamenti al sito dentro l'app" },
  linksLead: { pl: "Ile razy aplikacja odsyła na stronę. „Tylko sklep” zostawia odnośniki do sklepu i dropów. Baner strony ustawiasz w Projekt › „Odnośnik do strony”.", en: "How often the app sends people to the site. «Shop only» keeps the links to the shop and drops. The site banner is set in Design › «Link to the site».", it: "Quanto l'app rimanda al sito. «Solo negozio» lascia i collegamenti al negozio e ai drop. Il banner del sito si imposta in Design › «Collegamento al sito»." },
  linkOpt: { all: { pl: "Wszystkie", en: "All", it: "Tutti" }, shop: { pl: "Tylko sklep", en: "Shop only", it: "Solo negozio" }, none: { pl: "Żadne", en: "None", it: "Nessuno" } },
  save: { pl: "Zapisz", en: "Save", it: "Salva" },
  saved: { pl: "Zapisano", en: "Saved", it: "Salvato" },
  reset: { pl: "Przywróć", en: "Reset", it: "Ripristina" },
  resetAll: { pl: "Wszystko otwarte (domyślnie)", en: "Everything open (default)", it: "Tutto aperto (predefinito)" },
  changed: { pl: "zmienione", en: "changed", it: "modificato" },
  open: { pl: "Otwórz w aplikacji", en: "Open in the app", it: "Apri nell'app" },
  promo: { pl: "Promocje", en: "Promotions", it: "Promozioni" },
  promoLead: { pl: "0 = wyłączone. Wszystko jest liczone na serwerze, raz na osobę.", en: "0 = off. Everything is counted on the server, once per person.", it: "0 = spento. Tutto è contato sul server, una volta per persona." },
  trialDays: { pl: "Dni Premium na start (nowe konto)", en: "Premium days at the start (new account)", it: "Giorni Premium all'inizio (nuovo account)" },
  birthdayVp: { pl: "Venus Point w prezencie na urodziny (raz w roku, 7 dni od urodzin)", en: "Venus Point gift on the birthday (once a year, 7 days from it)", it: "Venus Point in regalo al compleanno (una volta l'anno, 7 giorni dal compleanno)" },
  inviteVp: { pl: "Venus Point dla osoby, która zaprasza", en: "Venus Point to whoever invites", it: "Venus Point a chi invita" },
  friendVp: { pl: "Venus Point dla zaproszonej osoby", en: "Venus Point to the invited friend", it: "Venus Point all'amica invitata" },
  inviteMax: { pl: "Maksymalnie nagradzanych zaproszeń na osobę", en: "Most rewarded invites per person", it: "Massimo di inviti premiati per persona" },
  welcome: { pl: "Venus Point powitalne ustawiasz w Ceny i płatności.", en: "Welcome Venus Point are set in Prices & payments.", it: "I Venus Point di benvenuto si impostano in Prezzi e pagamenti." },
  promoReset: { pl: "Wyłącz wszystko", en: "Switch everything off", it: "Spegni tutto" },
} as const;

const same = (a: AreaRule, b: AreaRule) => JSON.stringify(a) === JSON.stringify(b);

export function AreasEditor({ initial }: { initial: AppAreas }) {
  const loc = useLocale();
  const L = (LOCS.includes(loc as Loc) ? loc : "en") as Loc;
  const toast = useToast();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [v, setV] = useState<AppAreas>(initial);
  const [open, setOpen] = useState<string | null>(null);
  const set = (k: string, p: Partial<AreaRule>) => setV((o) => ({ ...o, rules: { ...o.rules, [k]: { ...(o.rules[k] ?? AREA_RULE_DEFAULT), ...p } } }));
  const save = (x = v) => start(async () => {
    const r = await setSetting("app_areas", x);
    toast(r.ok ? T.saved[L] : r.error, r.ok ? "ok" : "error");
    if (r.ok) router.refresh();
  });
  return (
    <div className="space-y-6">
      <Card title={T.title[L]} action={<button type="button" disabled={pending} className={btnGhost} onClick={() => { setV(APP_AREAS_DEFAULT); save(APP_AREAS_DEFAULT); }}>{T.resetAll[L]}</button>}>
        <p className="mb-5 text-sm leading-relaxed text-black/55 dark:text-white/55">{T.lead[L]}</p>
        <ul className="divide-y divide-black/5 rounded-lg border border-black/5 dark:divide-white/10 dark:border-white/10">
          {AREA_DEFS.map((d) => {
            const r = v.rules[d.key] ?? AREA_RULE_DEFAULT;
            const changed = !same(r, AREA_RULE_DEFAULT);
            const paid = r.mode === "credits" || r.mode === "either";
            return (
              <li key={d.key} className="p-3">
                <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{d.label[L]} {changed && <span className="ml-1 rounded-full bg-[#B08D57]/15 px-2 py-0.5 text-[10px] text-[#8A6A33] dark:text-[#C6A15B]">{T.changed[L]}</span>}</p>
                    <a href={`/${L}${d.path}`} target="_blank" rel="noreferrer" className="mt-0.5 inline-block text-xs text-black/45 underline-offset-2 hover:underline dark:text-white/45">{d.path} ↗</a>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select aria-label={d.label[L]} className={cn(inputClass, "w-auto min-w-52")} value={r.mode} onChange={(e) => set(d.key, { mode: e.target.value as AreaMode })}>
                      {AREA_MODES.map((m) => <option key={m} value={m}>{T.mode[m][L]}</option>)}
                    </select>
                    {paid && <NumInput type="number" min={0} max={9999} className={cn(inputClass, "w-24")} value={r.cost} onChange={(e) => set(d.key, { cost: Math.max(0, Math.round(Number(e.target.value) || 0)) })} aria-label={T.cost[L]} />}
                    {r.mode !== "open" && r.mode !== "hidden" && <button type="button" onClick={() => setOpen(open === d.key ? null : d.key)} className="h-10 rounded-md border border-black/10 px-3 text-xs dark:border-white/15">{T.more[L]}</button>}
                    {changed && <button type="button" className="h-10 rounded-md px-3 text-xs text-black/55 hover:bg-black/5 dark:text-white/55 dark:hover:bg-white/5" onClick={() => set(d.key, { ...AREA_RULE_DEFAULT, title: { pl: "", en: "", it: "" }, text: { pl: "", en: "", it: "" } })}>{T.reset[L]}</button>}
                  </div>
                </div>
                {open === d.key && (
                  <div className="mt-3 space-y-3 rounded-lg bg-black/[0.03] p-3 dark:bg-white/[0.04]">
                    <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={r.preview} onChange={(e) => set(d.key, { preview: e.target.checked })} className="accent-[#B08D57]" />{T.preview[L]}</label>
                    <p className="text-[11px] tracking-[0.08em] text-black/55 uppercase dark:text-white/55">{T.texts[L]}</p>
                    {LOCS.map((l) => (
                      <div key={l} className="grid gap-2 md:grid-cols-[3rem_minmax(0,1fr)_minmax(0,2fr)] md:items-start">
                        <span className="pt-2 text-xs font-medium uppercase">{l}</span>
                        <input className={inputClass} placeholder={T.ttl[L]} value={r.title[l]} onChange={(e) => set(d.key, { title: { ...r.title, [l]: e.target.value.slice(0, 80) } })} />
                        <textarea rows={2} className={cn(inputClass, "h-auto py-2")} placeholder={T.txt[L]} value={r.text[l]} onChange={(e) => set(d.key, { text: { ...r.text, [l]: e.target.value.slice(0, 400) } })} />
                      </div>
                    ))}
                    <label className="block text-xs">{T.img[L]}<input className={cn(inputClass, "mt-1")} value={r.image} onChange={(e) => set(d.key, { image: e.target.value.trim() })} placeholder="https://…" /></label>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </Card>
      <Card title={T.links[L]}>
        <p className="mb-3 text-sm leading-relaxed text-black/55 dark:text-white/55">{T.linksLead[L]}</p>
        <div className="flex flex-wrap gap-2">
          {(["all", "shop", "none"] as const).map((k) => (
            <button key={k} type="button" onClick={() => setV({ ...v, siteLinks: k })} className={cn("h-10 rounded-full border px-4 text-sm", v.siteLinks === k ? "border-[#B08D57] bg-[#B08D57] text-white" : "border-black/10 dark:border-white/15")}>{T.linkOpt[k][L]}</button>
          ))}
        </div>
      </Card>
      <div className="sticky bottom-3 z-10 flex justify-end">
        <button type="button" disabled={pending} onClick={() => save()} className={cn(btnPrimary, "shadow-lg")}>{T.save[L]}</button>
      </div>
    </div>
  );
}

export function PromoEditor({ initial }: { initial: AppPromo }) {
  const loc = useLocale();
  const L = (LOCS.includes(loc as Loc) ? loc : "en") as Loc;
  const toast = useToast();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [v, setV] = useState<AppPromo>(initial);
  const save = (x = v) => start(async () => {
    const r = await setSetting("app_promo", x);
    toast(r.ok ? T.saved[L] : r.error, r.ok ? "ok" : "error");
    if (r.ok) router.refresh();
  });
  const row = (k: keyof AppPromo, max: number) => (
    <label key={k} className="grid gap-2 border-b border-black/5 py-3 last:border-0 md:grid-cols-[minmax(0,1fr)_8rem] md:items-center dark:border-white/10">
      <span className="text-sm">{T[k][L]}</span>
      <NumInput type="number" min={0} max={max} className={inputClass} value={v[k]} onChange={(e) => setV({ ...v, [k]: Math.max(0, Math.min(max, Math.round(Number(e.target.value) || 0))) })} />
    </label>
  );
  return (
    <Card title={T.promo[L]} action={<button type="button" disabled={pending} className={btnGhost} onClick={() => { setV(APP_PROMO_DEFAULT); save(APP_PROMO_DEFAULT); }}>{T.promoReset[L]}</button>}>
      <p className="mb-2 text-sm leading-relaxed text-black/55 dark:text-white/55">{T.promoLead[L]} {T.welcome[L]}</p>
      {row("trialDays", 90)}
      {row("birthdayVp", 500)}
      {row("inviteVp", 500)}
      {row("friendVp", 500)}
      {row("inviteMax", 100)}
      <div className="mt-4 flex justify-end"><button type="button" disabled={pending} onClick={() => save()} className={btnPrimary}>{T.save[L]}</button></div>
    </Card>
  );
}
