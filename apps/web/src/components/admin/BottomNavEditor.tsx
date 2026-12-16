"use client";
import { useState, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { setSetting } from "@/lib/actions/admin";
import { cn } from "@/lib/cn";
import { normalizeBottomNav, type BottomNav } from "@/lib/settings";
import { IconUpload } from "./IconUpload";
import { useToast } from "./Toaster";
import { btnPrimary, Card } from "./ui";

const ICONS = ["star", "venus", "tarot", "matrix", "plus", "reading", "shop", "bag", "account", "heart", "moon", "sun", "gift", "calculator", "numerology", "atelier", "journal", "users", "search", "eye"];

const L = {
  it: { title: "Menu in basso (telefono)", lead: "Le schede della barra in fondo allo schermo: ordine e quali mostrare. Una scheda sparisce da sola se la sua sezione è spenta (lo shop, per esempio).", save: "Salva il menu", reset: "Torna all'origine", up: "Su", down: "Giù", tabs: { today: "Oggi (home)", venus: "Venere", oracle: "Oracolo", extra: "Extra (camerino 3D, scanner, app)", readings: "Letture", shop: "Negozio", profile: "Profilo" } },
  en: { title: "Bottom menu (phone)", lead: "The tabs of the bar at the foot of the screen: their order and which ones show. A tab disappears by itself when its section is off (the shop, for instance).", save: "Save the menu", reset: "Back to the original", up: "Up", down: "Down", tabs: { today: "Today (home)", venus: "Venus", oracle: "Oracle", extra: "Extra (3D fitting room, scanners, app)", readings: "Readings", shop: "Shop", profile: "Profile" } },
  pl: { title: "Dolne menu (telefon)", lead: "Zakładki paska na dole ekranu: kolejność i które są widoczne. Zakładka znika sama, gdy jej sekcja jest wyłączona (na przykład sklep).", save: "Zapisz menu", reset: "Wróć do oryginału", up: "W górę", down: "W dół", tabs: { today: "Dziś (strona główna)", venus: "Wenus", oracle: "Wyrocznia", extra: "Extra (przymierzalnia 3D, skanery, aplikacja)", readings: "Odczyty", shop: "Sklep", profile: "Profil" } },
} as const;

/** Admin › Sections: the phone's bottom bar, tab by tab. */
export function BottomNavEditor({ initial, locale, savedLabel, errorLabel, mode: initialMode = "choice" }: { initial: BottomNav; locale: string; savedLabel: string; errorLabel: string; mode?: "bar" | "menu" | "choice" }) {
  const [mode, setMode] = useState(initialMode);
  const MODES = { it: { bar: "Barra per tutti", menu: "Spenta: solo menu hamburger (nessuna scelta per gli utenti)", choice: "Sceglie l'utente" }, en: { bar: "Bar for everyone", menu: "Off: hamburger menu only (users cannot choose)", choice: "Each user chooses" }, pl: { bar: "Pasek dla wszystkich", menu: "Wyłączony: tylko menu hamburger (bez wyboru dla użytkowników)", choice: "Wybiera użytkownik" } }[locale as "it"] ?? { bar: "Bar for everyone", menu: "Off: hamburger menu only (users cannot choose)", choice: "Each user chooses" };
  const t = L[locale as keyof typeof L] ?? L.en;
  const [list, setList] = useState(initial);
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  const move = (i: number, j: number) => setList((l) => { if (j < 0 || j >= l.length) return l; const n = [...l]; [n[i], n[j]] = [n[j]!, n[i]!]; return n; });
  return (
    <Card title={t.title}>
      <p className="text-sm leading-relaxed text-black/60 dark:text-white/60">{t.lead}</p>
      <div className="mt-4 grid gap-2 sm:grid-cols-3">
        {(["bar", "menu", "choice"] as const).map((m) => (
          <button key={m} type="button" disabled={pending} onClick={() => { setMode(m); start(async () => { try { const r = await setSetting("mobile_nav", m); toast(r.ok ? savedLabel : errorLabel, r.ok ? "ok" : "error"); if (r.ok) router.refresh(); } catch { toast(errorLabel, "error"); } }); }} className={cn("rounded-lg border px-3 py-2.5 text-left text-sm transition", mode === m ? "border-[#B08D57] bg-[#B08D57]/10" : "border-black/10 dark:border-white/15")}>{MODES[m]}</button>
        ))}
      </div>
      <ul className="mt-4 divide-y divide-black/5 dark:divide-white/10">
        {list.map((x, i) => (
          <li key={x.key} className="flex flex-wrap items-center gap-2 py-2.5 sm:gap-3">
            <span className="w-6 text-center font-mono text-xs text-black/40 dark:text-white/40">{i + 1}</span>
            <span className={cn("min-w-0 basis-[calc(100%-2.5rem)] text-sm font-medium sm:basis-0 sm:flex-1 sm:truncate", !x.on && "opacity-40")}>{t.tabs[x.key]}</span>
            <span className="w-6 sm:hidden" aria-hidden />
            <select aria-label="icon" value={x.icon ?? ""} onChange={(e) => setList((l) => l.map((y) => (y.key === x.key ? { ...y, icon: e.target.value || undefined } : y)))} className="h-10 w-28 rounded-md border border-black/10 bg-transparent px-2 text-xs dark:border-white/15">
              <option value="">—</option>
              {ICONS.map((i) => <option key={i} value={i}>{i}</option>)}
            </select>
            <IconUpload value={x.iconUrl} onChange={(iconUrl) => setList((l) => l.map((y) => (y.key === x.key ? { ...y, iconUrl } : y)))} locale={locale} />
            <button type="button" aria-label={t.up} disabled={i === 0} onClick={() => move(i, i - 1)} className="h-10 w-10 rounded-md border border-black/10 disabled:opacity-30 dark:border-white/15">↑</button>
            <button type="button" aria-label={t.down} disabled={i === list.length - 1} onClick={() => move(i, i + 1)} className="h-10 w-10 rounded-md border border-black/10 disabled:opacity-30 dark:border-white/15">↓</button>
            <button type="button" role="switch" aria-checked={x.on} onClick={() => setList((l) => l.map((y) => (y.key === x.key ? { ...y, on: !y.on } : y)))} className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors", x.on ? "bg-[#B08D57]" : "bg-black/15 dark:bg-white/20")}>
              <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", x.on ? "left-[22px]" : "left-0.5")} />
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex justify-end">
        <button type="button" disabled={pending} className={btnPrimary} onClick={() => start(async () => { const r = await setSetting("bottom_nav", list); toast(r.ok ? savedLabel : `${errorLabel} (${r.ok ? "" : r.error})`, r.ok ? "ok" : "error"); if (r.ok) router.refresh(); })}>{t.save}</button>
        <button type="button" onClick={() => setList(normalizeBottomNav(null))} className="ml-3 rounded-full border border-black/15 px-3 py-1.5 text-xs dark:border-white/20">↺ {t.reset}</button>
      </div>
    </Card>
  );
}
