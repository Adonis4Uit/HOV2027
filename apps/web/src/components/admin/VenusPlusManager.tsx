"use client";
import { useLocale } from "next-intl";
import { useState, useTransition } from "react";
import { setSetting } from "@/lib/save-setting";
import { cn } from "@/lib/cn";
import { PLUS_DEFAULT, PLUS_TOOLS, type PlusTool, type VenusPlus } from "@/lib/venus-plus";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card, inputClass } from "./ui";

type L = "pl" | "en" | "it";
const W = (pl: string, en: string, it: string) => ({ pl, en, it });
export const TOOL: Record<PlusTool, { name: ReturnType<typeof W>; where: string }> = {
  planets: { name: W("Strony planet", "Planet pages", "Pagine dei pianeti"), where: "/astrology/planets" },
  houses: { name: W("Strony domów", "House pages", "Pagine delle case"), where: "/astrology/houses" },
  glossary: { name: W("Słownik nieba", "Glossary of the sky", "Glossario del cielo"), where: "/astrology/glossary" },
  calendar: { name: W("Kalendarz dobrych dni", "Calendar of good days", "Calendario dei giorni migliori"), where: "/astrology/calendar" },
  hour: { name: W("Godzina planetarna", "Planetary hour", "Ora planetaria"), where: "/astrology#hour" },
  seasons: { name: W("Koło pór roku", "Wheel of the seasons", "Ruota delle stagioni"), where: "/astrology#seasons" },
  sky3d: { name: W("Niebo w 3D (na żywo i urodzenia)", "Sky in 3D (live and birth)", "Cielo in 3D (dal vivo e di nascita)"), where: "/astrology#sky" },
  compare: { name: W("Porównanie rzeczy (do trzech)", "Compare pieces (up to three)", "Confronto dei capi (fino a tre)"), where: "/shop/compare" },
  signed: { name: W("Filtr «z metką projektanta»", "«Signed pieces» filter", "Filtro «pezzi firmati»"), where: "/shop" },
  sizeGuide: { name: W("Mój przewodnik rozmiarów", "My size guide", "La mia guida alle taglie"), where: "/account/profile" },
  flash: { name: W("Baner aukcji błyskawicznej (ostatnie 24 h)", "Flash auction banner (last 24 h)", "Banner dell’asta lampo (ultime 24 ore)"), where: "/shop" },
  icons: { name: W("Ikony mody i ich niebo", "Fashion icons and their sky", "Icone della moda e il loro cielo"), where: "/astrology/icons" },
  colours: { name: W("Kolory ze zdjęcia", "Colours from a photo", "Colori da una foto"), where: "/shop/colours" },
  reviewPhotos: { name: W("Zdjęcia w opiniach (moderowane)", "Photos in reviews (moderated)", "Foto nelle recensioni (moderate)"), where: "/shop/…#reviews" },
  story: { name: W("Historia domu mody (Wikipedia)", "Story of a fashion house (Wikipedia)", "Storia di una casa di moda (Wikipedia)"), where: "/shop/…" },
};
const T = {
  tools: W("Narzędzia strony", "Tools of the site", "Strumenti del sito"),
  toolsLead: W("Wyłączone narzędzie znika ze strony (strona daje 404, linki się chowają).", "A tool switched off disappears from the site (its page gives 404, its links hide).", "Uno strumento spento sparisce dal sito (la sua pagina dà 404, i link si nascondono)."),
  story: W("Historia domu mody · źródła", "Story of a fashion house · sources", "Storia di una casa di moda · fonti"),
  storyLead: W("Na stronie rzeczy krótki opis domu mody lub projektanta z Wikipedii, w języku strony, potem w językach zapasowych. Tekst na licencji CC BY-SA, zawsze z linkiem do źródła. Przeglądarka klienta nie łączy się z Wikipedią.", "On the piece page a short summary of the fashion house or designer from Wikipedia, in the page's language, then in the fallback languages. Text under CC BY-SA, always linked to its source. The visitor's browser never calls Wikipedia.", "Sulla pagina del capo un breve riassunto della maison o dello stilista da Wikipedia, nella lingua della pagina, poi nelle lingue di riserva. Testo con licenza CC BY-SA, sempre con il link alla fonte. Il browser della cliente non chiama mai Wikipedia."),
  fallback: W("Języki zapasowe", "Fallback languages", "Lingue di riserva"),
  need: W("Tylko strony o modzie (sprawdza słowa w opisie)", "Only pages about fashion (checks the words of the summary)", "Solo pagine sulla moda (controlla le parole del riassunto)"),
  map: W("Ręczne wybory", "Manual choices", "Scelte a mano"),
  mapLead: W("Dom mody (jak w polu «Dom mody» rzeczy) → tytuł strony Wikipedii. Wpisz «-», aby nigdy nie pokazywać historii.", "Fashion house (as in the piece's «House» field) → Wikipedia page title. Type «-» to never show a story.", "Maison (come nel campo «Maison» del capo) → titolo della pagina di Wikipedia. Scrivi «-» per non mostrare mai la storia."),
  maker: W("Dom mody", "House", "Maison"), title: W("Tytuł strony", "Page title", "Titolo della pagina"),
  add: W("Dodaj", "Add", "Aggiungi"), remove: W("Usuń", "Remove", "Rimuovi"),
  save: W("Zapisz", "Save", "Salva"), saved: W("Zapisano", "Saved", "Salvato"), reset: W("Przywróć domyślne", "Back to default", "Torna al predefinito"),
  open: W("Otwórz", "Open", "Apri"),
};

/** Admin › Venus Plus: on/off for every tool of the site, and the sources of «The story of the house». */
export function VenusPlusManager({ initial }: { initial: VenusPlus }) {
  const loc = useLocale();
  const l = (["pl", "en", "it"].includes(loc) ? loc : "en") as L;
  const toast = useToast();
  const [v, setV] = useState<VenusPlus>(initial);
  const [pending, start] = useTransition();
  const [mk, setMk] = useState("");
  const [ti, setTi] = useState("");
  const save = (next: VenusPlus) => {
    setV(next);
    start(async () => { const r = await setSetting("venus_plus", next); toast(r.ok ? T.saved[l] : r.error, r.ok ? "ok" : "error"); });
  };
  return (
    <div className="space-y-6">
      <Card title={T.tools[l]}>
        <p className="mb-4 text-sm text-black/60 dark:text-white/60">{T.toolsLead[l]}</p>
        <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {PLUS_TOOLS.map((k) => (
            <li key={k}>
              <label className={cn("flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition", v.tools[k] ? "border-[#B08D57]/60 bg-[#B08D57]/5" : "border-black/10 opacity-70 dark:border-white/15")}>
                <input type="checkbox" checked={v.tools[k]} disabled={pending} onChange={(e) => save({ ...v, tools: { ...v.tools, [k]: e.target.checked } })} className="h-5 w-5 shrink-0 accent-[#B08D57]" />
                <span className="min-w-0 flex-1"><span className="block text-sm font-medium leading-snug">{TOOL[k].name[l]}</span><span className="block truncate font-mono text-[11px] text-black/45 dark:text-white/45">{TOOL[k].where}</span></span>
                {!TOOL[k].where.includes("…") && <a href={`/${l}${TOOL[k].where}`} target="_blank" rel="noreferrer" className="shrink-0 text-[11px] underline" onClick={(e) => e.stopPropagation()}>{T.open[l]}</a>}
              </label>
            </li>
          ))}
        </ul>
      </Card>

      <Card title={T.story[l]}>
        <p className="mb-4 text-sm leading-relaxed text-black/60 dark:text-white/60">{T.storyLead[l]}</p>
        <p className="text-xs font-medium">{T.fallback[l]}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {(["en", "it", "pl", "fr"] as const).map((x) => {
            const on = v.story.fallback.includes(x);
            return <button key={x} type="button" onClick={() => { const f = on ? v.story.fallback.filter((y) => y !== x) : [...v.story.fallback, x]; save({ ...v, story: { ...v.story, fallback: f.length ? f : ["en"] } }); }} className={cn("h-9 rounded-full border px-4 font-mono text-xs uppercase", on ? "border-[#B08D57] bg-[#B08D57] text-white" : "border-black/10 dark:border-white/15")}>{x}</button>;
          })}
        </div>
        <label className="mt-4 flex items-center gap-2 text-sm"><input type="checkbox" checked={v.story.needWords} onChange={(e) => save({ ...v, story: { ...v.story, needWords: e.target.checked } })} className="h-5 w-5 accent-[#B08D57]" /> {T.need[l]}</label>
        <p className="mt-5 text-xs font-medium">{T.map[l]}</p>
        <p className="mt-1 text-xs text-black/50 dark:text-white/50">{T.mapLead[l]}</p>
        <ul className="mt-3 space-y-1.5">
          {Object.entries(v.story.map).map(([k, x]) => (
            <li key={k} className="flex items-center gap-2 text-sm"><span className="min-w-0 flex-1 truncate font-mono text-xs">{k} → {x}</span><button type="button" onClick={() => { const m = { ...v.story.map }; delete m[k]; save({ ...v, story: { ...v.story, map: m } }); }} className="text-xs text-red-600 underline">{T.remove[l]}</button></li>
          ))}
        </ul>
        <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
          <input value={mk} onChange={(e) => setMk(e.target.value)} placeholder={T.maker[l]} className={inputClass} />
          <input value={ti} onChange={(e) => setTi(e.target.value)} placeholder={`${T.title[l]} / -`} className={inputClass} />
          <button type="button" disabled={!mk.trim() || !ti.trim()} onClick={() => { save({ ...v, story: { ...v.story, map: { ...v.story.map, [mk.trim().toLowerCase()]: ti.trim() } } }); setMk(""); setTi(""); }} className={btnPrimary}>{T.add[l]}</button>
        </div>
      </Card>

      <button type="button" disabled={pending} onClick={() => save(PLUS_DEFAULT)} className={btnGhost}>{T.reset[l]}</button>
    </div>
  );
}
