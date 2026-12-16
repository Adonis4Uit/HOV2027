"use client";
import { useLocale } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Opening } from "@/components/brand/Opening";
import { cn } from "@/lib/cn";
import { APP_OPENING_DEFAULT, OPEN_STYLES, OPEN_WORDS, SITE_OPENING_DEFAULT, type Opening as OpeningCfg, type OpenStyle } from "@/lib/opening";
import { ImageUploader } from "./ImageUploader";
import { btnGhost, inputClass, labelClass } from "./ui";

type L3 = { pl: string; en: string; it: string };
const TX = {
  it: {
    web: "Nel browser (prima pagina della visita)", installed: "App installata (a ogni apertura)",
    webApp: "Nel browser (app non installata)",
    styles: { classic: ["Sipario classico", "Il simbolo sale e il velo si alza (com'era)"], orbit: ["Orbita", "Anelli e pianeti girano attorno al simbolo, il nome lettera per lettera, la barra di caricamento"], aurora: ["Aurora", "Luci morbide che si muovono e il simbolo che si accende"], zodiac: ["Zodiaco", "La ruota dei 12 segni gira tra le stelle"], none: ["Nessuna", "Si apre subito"] },
    def: "predefinito", seconds: "Nel browser: durata minima (secondi)", secondsHelp: "Aspetta anche che la pagina sia pronta, al massimo 2,6 s in più.", secondsApp: "App installata: durata dell'animazione (secondi)", secondsAppHelp: "Parte quando sparisce la schermata del telefono (sfondo con l'icona), così si vede tutta.",
    bg: "Colore di sfondo", accent: "Colore dei dettagli", byDefault: "Predefinito",
    title: "Nome sotto il simbolo", tagline: "Riga piccola", appName: "Nome dell'app installata (sotto l'icona)", empty: "vuoto = predefinito",
    logo: "Immagine al posto del simbolo (facoltativa)", upload: "Carica immagine", uploading: "Carico…",
    install: "Mostra «Installa l'app» (scheda in Io e invito in basso)",
    preview: "Anteprima", pWeb: "Come nel browser", pApp: "Come nell'app installata", tap: "Tocca per chiudere",
    reset: "Ripristina l'apertura predefinita",
    note: "L'apertura copre la pagina dal primo istante (niente più home che si vede e poi sparisce). Nell'app installata segue la schermata del telefono, quindi conviene uno stile diverso dal nero con il simbolo.",
  },
  en: {
    web: "In the browser (first page of a visit)", installed: "Installed app (each time it opens)",
    webApp: "In the browser (app not installed)",
    styles: { classic: ["Classic curtain", "The mark rises and the veil lifts (as before)"], orbit: ["Orbit", "Rings and planets circle the mark, the name letter by letter, a loading bar"], aurora: ["Aurora", "Soft moving lights and the mark lighting up"], zodiac: ["Zodiac", "The wheel of the 12 signs turning among the stars"], none: ["None", "Opens straight away"] },
    def: "default", seconds: "In the browser: minimum length (seconds)", secondsHelp: "It also waits for the page to be ready, at most 2.6 s more.", secondsApp: "Installed app: length of the animation (seconds)", secondsAppHelp: "It starts when the phone's own screen (background with the icon) has gone, so it is seen in full.",
    bg: "Background colour", accent: "Detail colour", byDefault: "Default",
    title: "Name under the mark", tagline: "Small line", appName: "Name of the installed app (under the icon)", empty: "empty = default",
    logo: "Picture instead of the mark (optional)", upload: "Upload picture", uploading: "Uploading…",
    install: "Show «Install the app» (card in Me and invitation at the bottom)",
    preview: "Preview", pWeb: "As in the browser", pApp: "As in the installed app", tap: "Tap to close",
    reset: "Back to the default opening",
    note: "The opening covers the page from the first instant (no more home showing and then vanishing). In the installed app it follows the phone's own splash, so a style other than black with the mark works best.",
  },
  pl: {
    web: "W przeglądarce (pierwsza strona wizyty)", installed: "Zainstalowana aplikacja (przy każdym otwarciu)",
    webApp: "W przeglądarce (aplikacja niezainstalowana)",
    styles: { classic: ["Klasyczna kurtyna", "Znak się wyłania, a zasłona unosi (jak dotąd)"], orbit: ["Orbita", "Pierścienie i planety krążą wokół znaku, nazwa litera po literze, pasek ładowania"], aurora: ["Zorza", "Miękkie, płynące światła i rozświetlający się znak"], zodiac: ["Zodiak", "Koło 12 znaków obraca się wśród gwiazd"], none: ["Brak", "Otwiera się od razu"] },
    def: "domyślnie", seconds: "W przeglądarce: minimalny czas (sekundy)", secondsHelp: "Czeka też, aż strona będzie gotowa, najwyżej 2,6 s dłużej.", secondsApp: "Zainstalowana aplikacja: czas animacji (sekundy)", secondsAppHelp: "Startuje, gdy zniknie ekran telefonu (tło z ikoną), więc widać ją w całości.",
    bg: "Kolor tła", accent: "Kolor detali", byDefault: "Domyślny",
    title: "Nazwa pod znakiem", tagline: "Mała linijka", appName: "Nazwa zainstalowanej aplikacji (pod ikoną)", empty: "puste = domyślne",
    logo: "Obraz zamiast znaku (opcjonalnie)", upload: "Wgraj obraz", uploading: "Wgrywam…",
    install: "Pokaż „Zainstaluj aplikację” (karta w Ja i zaproszenie na dole)",
    preview: "Podgląd", pWeb: "Jak w przeglądarce", pApp: "Jak w zainstalowanej aplikacji", tap: "Dotknij, aby zamknąć",
    reset: "Przywróć domyślne otwarcie",
    note: "Otwarcie zakrywa stronę od pierwszej chwili (koniec ze stroną główną, która mignie i zniknie). W zainstalowanej aplikacji pojawia się po ekranie telefonu, więc lepiej wybrać styl inny niż czarny ze znakiem.",
  },
};

/** Opening screen and installed web app, for the site (Admin › Theme) or the HOV APP (Admin › HOV APP › Design). */
export function OpeningEditor({ value, onChange, kind }: { value: OpeningCfg; onChange: (v: OpeningCfg) => void; kind: "site" | "app" }) {
  const loc = useLocale();
  const t = TX[(loc in TX ? loc : "en") as keyof typeof TX];
  const def = kind === "app" ? APP_OPENING_DEFAULT : SITE_OPENING_DEFAULT;
  const W = OPEN_WORDS[kind];
  const set = (p: Partial<OpeningCfg>) => onChange({ ...value, ...p });
  const [pv, setPv] = useState<"web" | "app" | null>(null);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!pv) return;
    const ms = (pv === "app" ? value.secondsApp : value.seconds) * 1000;
    const a = window.setTimeout(() => box.current?.querySelector(".hov-open")?.classList.add("is-out"), ms + 300);
    const b = window.setTimeout(() => setPv(null), ms + 1400);
    return () => { window.clearTimeout(a); window.clearTimeout(b); };
  }, [pv, value.seconds, value.secondsApp]);

  const picker = (label: string, k: "web" | "installed") => (
    <div>
      <p className="mb-2 text-sm font-medium">{label}</p>
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
        {OPEN_STYLES.map((s: OpenStyle) => (
          <button key={s} type="button" onClick={() => set({ [k]: s })} className={cn("min-w-0 rounded-xl border p-3 text-left transition", value[k] === s ? "border-[#C6A15B] bg-[#C6A15B]/10 ring-1 ring-[#C6A15B]" : "border-black/10 hover:border-black/30 dark:border-white/10")}>
            <span className="block text-sm font-medium break-words">{t.styles[s][0]}{s === def[k] && <span className="ml-1.5 text-[10px] tracking-wide text-black/45 uppercase dark:text-white/45">· {t.def}</span>}</span>
            <span className="mt-1 block text-xs leading-snug text-black/55 dark:text-white/55">{t.styles[s][1]}</span>
          </button>
        ))}
      </div>
    </div>
  );
  const l3 = (label: string, v: L3, on: (x: L3) => void, max: number, ph: string) => (
    <div className="min-w-0">
      <span className={labelClass}>{label}</span>
      <div className="grid gap-2 sm:grid-cols-3">
        {(["pl", "en", "it"] as const).map((l) => (
          <input key={l} value={v[l]} maxLength={max} placeholder={`${l.toUpperCase()} · ${ph || t.empty}`} onChange={(e) => on({ ...v, [l]: e.target.value })} className={inputClass} />
        ))}
      </div>
    </div>
  );
  const colour = (label: string, k: "bg" | "accent", fallback: string) => (
    <label className="block min-w-0 text-xs text-black/60 dark:text-white/60">{label}
      <span className="mt-1.5 flex flex-wrap items-center gap-2">
        <input type="color" value={value[k] || fallback} onChange={(e) => set({ [k]: e.target.value })} className="h-10 w-14 cursor-pointer rounded border border-black/10 bg-transparent dark:border-white/15" />
        <span className="font-mono text-[11px] uppercase">{value[k] || fallback}</span>
        {value[k] && <button type="button" onClick={() => set({ [k]: "" })} className="rounded-full border border-black/15 px-3 py-1 text-[11px] dark:border-white/20">↺ {t.byDefault}</button>}
      </span>
    </label>
  );

  return (
    <div className="space-y-6">
      <p className="max-w-3xl text-xs leading-relaxed text-black/55 dark:text-white/55">{t.note}</p>
      {picker(kind === "app" ? t.webApp : t.web, "web")}
      {picker(t.installed, "installed")}
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        <label className="block min-w-0 text-xs text-black/60 dark:text-white/60">{t.seconds}: <b className="text-black dark:text-white">{value.seconds.toFixed(1)}</b>
          <input type="range" min={1} max={6} step={0.1} value={value.seconds} onChange={(e) => set({ seconds: Number(e.target.value) })} className="mt-3 block w-full accent-[#C6A15B]" />
          <span className="mt-1 block text-[11px] leading-snug">{t.secondsHelp}</span>
        </label>
        <label className="block min-w-0 text-xs text-black/60 dark:text-white/60">{t.secondsApp}: <b className="text-black dark:text-white">{value.secondsApp.toFixed(1)}</b>
          <input type="range" min={1.5} max={8} step={0.1} value={value.secondsApp} onChange={(e) => set({ secondsApp: Number(e.target.value) })} className="mt-3 block w-full accent-[#C6A15B]" />
          <span className="mt-1 block text-[11px] leading-snug">{t.secondsAppHelp}</span>
        </label>
        {colour(t.bg, "bg", W.bg)}
        {colour(t.accent, "accent", W.accent)}
      </div>
      {l3(t.title, value.title, (v) => set({ title: v }), 40, W.name)}
      {l3(t.tagline, value.tagline, (v) => set({ tagline: v }), 70, "")}
      {l3(t.appName, value.appName, (v) => set({ appName: v }), 30, W.name)}
      <div className="max-w-md min-w-0 text-xs text-black/60 dark:text-white/60">{t.logo}
        <div className="mt-1.5"><ImageUploader value={value.logo ? [value.logo] : []} onChange={(v) => set({ logo: v[v.length - 1] ?? "" })} folder={kind === "app" ? "hovapp" : "theme"} max={1} labels={{ upload: t.upload, uploading: t.uploading, help: "" }} /></div>
      </div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-[#C6A15B]" checked={value.install} onChange={(e) => set({ install: e.target.checked })} />{t.install}</label>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={btnGhost} disabled={value.web === "none"} onClick={() => setPv("web")}>▶ {t.preview}: {t.pWeb}</button>
        <button type="button" className={btnGhost} disabled={value.installed === "none"} onClick={() => setPv("app")}>▶ {t.preview}: {t.pApp}</button>
        <button type="button" className={btnGhost} onClick={() => onChange({ ...def, title: { ...def.title }, tagline: { ...def.tagline }, appName: { ...def.appName } })}>↺ {t.reset}</button>
      </div>
      {pv && (
        <div ref={box} onClick={() => setPv(null)} className="cursor-pointer" title={t.tap}>
          <Opening key={pv + value.seconds + "-" + value.secondsApp} cfg={pv === "app" ? { ...value, seconds: value.secondsApp } : value} kind={kind} locale={loc} preview={pv} />
        </div>
      )}
    </div>
  );
}
