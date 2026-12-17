"use client";
import { NumInput } from "@/components/ui/NumInput";
import { useLocale } from "next-intl";
import { useState, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { setSetting } from "@/lib/actions/admin";
import { ACCESS_DEFAULT, ACCESS_DEFS, SCAN_FREE_DEFAULT, SCAN_SCREENS, type Gate, type GateMode, type ScanScreen } from "@/lib/app-access";
import { cn } from "@/lib/cn";
import type { AppPlans } from "@/lib/settings";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card, inputClass } from "./ui";

type Loc = "pl" | "en" | "it";
const T = {
  title: { pl: "Dostęp: co jest darmowe, a co płatne", en: "Access: what is free and what is paid", it: "Accesso: cosa è gratis e cosa a pagamento" },
  lead: {
    pl: "Dla każdej funkcji aplikacji: darmowa, tylko Premium, tylko kredyty, albo Premium lub kredyty. Koszt w kredytach otwiera ją raz na zawsze albo za każdym użyciem. Administratorka widzi zawsze wszystko (chyba że testuje profil). Zasada jest sprawdzana też na serwerze.",
    en: "For each app feature: free, Premium only, credits only, or Premium or credits. The cost in credits opens it once for good or each time it is used. The administrator always sees everything (unless trying a test profile). The rule is also checked on the server.",
    it: "Per ogni funzione dell'app: gratis, solo Premium, solo crediti, oppure Premium o crediti. Il costo in crediti la apre una volta per sempre o a ogni uso. L'amministratrice vede sempre tutto (tranne quando prova un profilo di prova). La regola è controllata anche sul server.",
  },
  groups: { scanner: { pl: "Skaner", en: "Scanner", it: "Scanner" }, astro: { pl: "Astrologia", en: "Astrology", it: "Astrologia" }, extras: { pl: "Dodatki", en: "Extras", it: "Extra" }, deep: { pl: "Głębokie odczyty (AI, zapisane w profilu)", en: "Deep readings (AI, saved in the profile)", it: "Letture profonde (IA, salvate nel profilo)" } },
  mode: { free: { pl: "Darmowe", en: "Free", it: "Gratis" }, premium: { pl: "Tylko Premium", en: "Premium only", it: "Solo Premium" }, credits: { pl: "Tylko kredyty", en: "Credits only", it: "Solo crediti" }, either: { pl: "Premium lub kredyty", en: "Premium or credits", it: "Premium o crediti" } },
  per: { once: { pl: "raz na zawsze", en: "once for good", it: "una volta per sempre" }, use: { pl: "za każde użycie", en: "each use", it: "a ogni uso" } },
  cost: { pl: "kredyty", en: "credits", it: "crediti" },
  def: { pl: "domyślnie", en: "default", it: "predefinito" },
  reset: { pl: "Przywróć", en: "Reset", it: "Ripristina" },
  resetAll: { pl: "Wszystko jak na początku", en: "Everything back to defaults", it: "Tutto come all'inizio" },
  scanTitle: { pl: "Skan: ekrany widoczne za darmo", en: "Scan: screens shown for free", it: "Scan: schermate visibili gratis" },
  scanLead: {
    pl: "Wynik skanu ma 6 ekranów. Zaznaczone widzi każdy; pozostałe są zamknięte do odblokowania (zgodnie z zasadą „Pełny odczyt skanu”). Paleta bez zaznaczenia pokazuje 4 kolory z 12.",
    en: "The scan result has 6 screens. Ticked ones are seen by everyone; the others stay locked until unlocked (by the “Full scan reading” rule). Palette unticked shows 4 colours out of 12.",
    it: "Il risultato dello scan ha 6 schermate. Quelle spuntate le vedono tutti; le altre restano chiuse fino allo sblocco (secondo la regola «Lettura completa dello scan»). La palette non spuntata mostra 4 colori su 12.",
  },
  screens: { season: { pl: "Pora roku", en: "Season", it: "Stagione" }, gauges: { pl: "Wskaźniki", en: "Gauges", it: "Indicatori" }, palette: { pl: "Pełna paleta", en: "Full palette", it: "Palette completa" }, shape: { pl: "Kształt twarzy", en: "Face shape", it: "Forma del viso" }, venus: { pl: "Kolory Wenus", en: "Venus colours", it: "Colori di Venere" }, card: { pl: "Karta do udostępnienia", en: "Card to share", it: "Card da condividere" } },
  save: { pl: "Zapisz", en: "Save", it: "Salva" },
  saved: { pl: "Zapisano", en: "Saved", it: "Salvato" },
  changed: { pl: "zmienione", en: "changed", it: "modificato" },
} as const;
const MODES: GateMode[] = ["free", "either", "premium", "credits"];
/** These four also live in the older "costs" list used by the database: kept in step. */
const LEGACY = { selfscan: "selfscan", matrix: "matrix", compat: "compat", tarot: "tarot" } as const;

export function AccessEditor({ initial }: { initial: AppPlans }) {
  const loc = useLocale();
  const L = (["pl", "en", "it"].includes(loc) ? loc : "en") as Loc;
  const toast = useToast();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [gates, setGates] = useState<Record<string, Gate>>({ ...ACCESS_DEFAULT, ...initial.gates });
  const [free, setFree] = useState<ScanScreen[]>(initial.scanFree);
  const set = (k: string, p: Partial<Gate>) => setGates((g) => ({ ...g, [k]: { ...(g[k] ?? ACCESS_DEFAULT[k]!), ...p } }));
  const same = (a?: Gate, b?: Gate) => !!a && !!b && a.mode === b.mode && a.cost === b.cost && a.per === b.per;

  const saveAll = (g = gates, f = free) =>
    start(async () => {
      const costs = { ...initial.costs };
      for (const k of Object.keys(LEGACY) as (keyof typeof LEGACY)[]) if (g[k]) costs[k] = g[k]!.cost;
      const r = await setSetting("app_plans", { ...initial, costs, gates: g, scanFree: f });
      toast(r.ok ? T.saved[L] : r.error, r.ok ? "ok" : "error");
      if (r.ok) router.refresh();
    });

  return (
    <div className="space-y-6">
      <Card title={T.title[L]} action={<button type="button" disabled={pending} className={btnGhost} onClick={() => { const g = { ...ACCESS_DEFAULT }; const f = [...SCAN_FREE_DEFAULT]; setGates(g); setFree(f); saveAll(g, f); }}>{T.resetAll[L]}</button>}>
        <p className="mb-5 text-sm leading-relaxed text-black/55 dark:text-white/55">{T.lead[L]}</p>
        {(["scanner", "astro", "extras", "deep"] as const).map((grp) => (
          <div key={grp} className="mb-6">
            <p className="mb-2 text-[11px] tracking-[0.2em] text-[#8A6A33] uppercase dark:text-[#C6A15B]">{T.groups[grp][L]}</p>
            <ul className="divide-y divide-black/5 rounded-lg border border-black/5 dark:divide-white/10 dark:border-white/10">
              {ACCESS_DEFS.filter((d) => d.group === grp).map((d) => {
                const g = gates[d.kind] ?? d.def;
                const changed = !same(g, d.def);
                return (
                  <li key={d.kind} className="grid gap-3 p-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{d.label[L]} {changed && <span className="ml-1 rounded-full bg-[#B08D57]/15 px-2 py-0.5 text-[10px] text-[#8A6A33] dark:text-[#C6A15B]">{T.changed[L]}</span>}</p>
                      <p className="mt-0.5 text-xs text-black/45 dark:text-white/45">{T.def[L]}: {T.mode[d.def.mode][L]}{d.def.mode !== "free" && d.def.mode !== "premium" ? ` · ${d.def.cost} ${T.cost[L]} · ${T.per[d.def.per][L]}` : ""}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <select aria-label={d.label[L]} className={cn(inputClass, "w-auto min-w-40")} value={g.mode} onChange={(e) => set(d.kind, { mode: e.target.value as GateMode })}>
                        {MODES.map((m) => <option key={m} value={m}>{T.mode[m][L]}</option>)}
                      </select>
                      {(g.mode === "credits" || g.mode === "either") && (
                        <>
                          <NumInput type="number" min={0} max={999} className={cn(inputClass, "w-20")} value={g.cost} onChange={(e) => set(d.kind, { cost: Math.max(0, Math.round(Number(e.target.value) || 0)) })} aria-label={T.cost[L]} />
                          <select className={cn(inputClass, "w-auto")} value={g.per} onChange={(e) => set(d.kind, { per: e.target.value as Gate["per"] })}>
                            <option value="once">{T.per.once[L]}</option>
                            <option value="use">{T.per.use[L]}</option>
                          </select>
                        </>
                      )}
                      {changed && <button type="button" className="h-10 rounded-md px-3 text-xs text-black/55 hover:bg-black/5 dark:text-white/55 dark:hover:bg-white/5" onClick={() => set(d.kind, { ...d.def })}>{T.reset[L]}</button>}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
        <div className="flex justify-end"><button type="button" disabled={pending} className={btnPrimary} onClick={() => saveAll()}>{T.save[L]}</button></div>
      </Card>

      <Card title={T.scanTitle[L]} action={<button type="button" className={btnGhost} onClick={() => setFree([...SCAN_FREE_DEFAULT])}>{T.reset[L]}</button>}>
        <p className="mb-4 text-sm leading-relaxed text-black/55 dark:text-white/55">{T.scanLead[L]}</p>
        <div className="grid gap-2 sm:grid-cols-3">
          {SCAN_SCREENS.map((s) => {
            const on = free.includes(s);
            return (
              <label key={s} className={cn("flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 text-sm transition", on ? "border-[#B08D57] bg-[#B08D57]/10" : "border-black/10 dark:border-white/15")}>
                <input type="checkbox" checked={on} onChange={() => setFree((f) => (on ? f.filter((x) => x !== s) : [...f, s]))} className="h-4 w-4 accent-[#B08D57]" />
                <span>{T.screens[s][L]}{SCAN_FREE_DEFAULT.includes(s) ? ` · ${T.def[L]}` : ""}</span>
              </label>
            );
          })}
        </div>
        <div className="mt-5 flex justify-end"><button type="button" disabled={pending} className={btnPrimary} onClick={() => saveAll()}>{T.save[L]}</button></div>
      </Card>
    </div>
  );
}
