"use client";
import { useLocale } from "next-intl";
import { useEffect, useState, useTransition } from "react";
import { setSetting } from "@/lib/save-setting";
import { cn } from "@/lib/cn";
import { FEATURE_DEFS, FEATURES_DEFAULT, type FeatureGroup, type Features } from "@/lib/features";
import { useToast } from "./Toaster";
import { btnGhost, Card } from "./ui";

type Loc = "pl" | "en" | "it";
const T = {
  title: { pl: "Funkcje dodatkowe", en: "Extra features", it: "Funzioni extra" },
  lead: { pl: "Każdą funkcję można włączyć lub wyłączyć. Zapis jest natychmiastowy, na stronie i w aplikacji.", en: "Every feature can be switched on or off. It saves at once, on the site and in the app.", it: "Ogni funzione si accende o si spegne. Si salva subito, sul sito e nell'app." },
  reset: { pl: "Przywróć domyślne", en: "Back to defaults", it: "Torna ai predefiniti" },
  def: { pl: "domyślnie", en: "default", it: "predefinito" },
  on: { pl: "wł.", en: "on", it: "acceso" },
  off: { pl: "wył.", en: "off", it: "spento" },
  saved: { pl: "Zapisano", en: "Saved", it: "Salvato" },
  groups: {
    account: { pl: "Konto w aplikacji", en: "Account in the app", it: "Account nell'app" },
    scanner: { pl: "Skaner kolorów", en: "Colour scanner", it: "Scanner dei colori" },
    astro: { pl: "Astrologia", en: "Astrology", it: "Astrologia" },
    shop: { pl: "Sklep", en: "Shop", it: "Negozio" },
    community: { pl: "Społeczność", en: "Community", it: "Community" },
    admin: { pl: "Dla Ciebie (panel)", en: "For you (dashboard)", it: "Per te (pannello)" },
    app: { pl: "Aplikacja HOV", en: "HOV APP", it: "HOV APP" },
    passports: { pl: "Paszporty Wenus", en: "Venus Passports", it: "Passaporti di Venere" },
    site: { pl: "Strona", en: "Website", it: "Sito" },
  },
} as const;

/** Admin › HOV APP › Features: one switch per extra, grouped, with the default shown and a reset. */
export function FeaturesEditor({ initial }: { initial: Features }) {
  // #f-<switch> (admin search): bring that switch into view.
  useEffect(() => {
    const h = window.location.hash;
    if (h.startsWith("#f-")) window.setTimeout(() => document.getElementById(h.slice(1))?.scrollIntoView({ behavior: "smooth", block: "center" }), 300);
  }, []);
  const loc = useLocale();
  const L = (["pl", "en", "it"].includes(loc) ? loc : "en") as Loc;
  const [f, setF] = useState<Features>(initial);
  const [pending, start] = useTransition();
  const toast = useToast();
  const save = (next: Features) => {
    setF(next);
    start(async () => {
      const r = await setSetting("features", next);
      if (r.ok) toast(T.saved[L]);
      else toast((r as { error?: string }).error ?? "Error", "error");
    });
  };
  const groups: FeatureGroup[] = ["account", "scanner", "app", "astro", "passports", "shop", "community", "site", "admin"];
  return (
    <Card title={T.title[L]}>
      <p className="mb-5 max-w-3xl text-sm text-black/55 dark:text-white/55">{T.lead[L]}</p>
      <div className="grid gap-6 lg:grid-cols-2">
        {groups.map((g) => (
          <section key={g} className="rounded-xl border border-black/10 p-4 dark:border-white/10">
            <p className="mb-2 text-[11px] tracking-[0.2em] text-[#8A6A33] uppercase dark:text-[#C6A15B]">{T.groups[g][L]}</p>
            {FEATURE_DEFS.filter((d) => d.group === g).map((d) => {
              const on = f[d.key];
              return (
                <label key={d.key} id={`f-${d.key}`} className="flex scroll-mt-24 cursor-pointer items-start justify-between gap-4 border-b border-black/5 py-3 last:border-0 target:rounded-lg target:bg-[#C6A15B]/15 target:ring-2 target:ring-[#C6A15B] dark:border-white/10">
                  <span className="min-w-0">
                    <span className="block text-sm font-medium">{d.label[L]}</span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-black/50 dark:text-white/50">{d.hint[L]}</span>
                    <span className="mt-1 block text-[10px] tracking-wide text-black/40 uppercase dark:text-white/40">{T.def[L]}: {d.on ? T.on[L] : T.off[L]}</span>
                  </span>
                  <button type="button" role="switch" aria-checked={on} disabled={pending} onClick={() => save({ ...f, [d.key]: !on })} className={cn("relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors", on ? "bg-[#B08D57]" : "bg-black/15 dark:bg-white/20")}>
                    <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", on ? "left-[22px]" : "left-0.5")} />
                  </button>
                </label>
              );
            })}
          </section>
        ))}
      </div>
      <button type="button" disabled={pending} className={cn(btnGhost, "mt-5")} onClick={() => save(FEATURES_DEFAULT)}>{T.reset[L]}</button>
    </Card>
  );
}
