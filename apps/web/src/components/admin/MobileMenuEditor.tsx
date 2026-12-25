"use client";
import { useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { MenuTree } from "@/components/layout/MenuTree";
import { Icon } from "@/components/icons/Icon";
import { NavIcon } from "@/components/icons/NavIcon";
import { NumInput } from "@/components/ui/NumInput";
import { cn } from "@/lib/cn";
import { HEADER_FONTS } from "@/lib/header-style";
import { MM_BG, MM_DEFAULT, MM_ICON, MM_OPEN, MM_SUB, mobileMenuFonts, mobileMenuVars, normalizeMobileMenu, resolveTree, type MMBlock, type MMItem, type MMOpen, type MMText, type MobileMenuCfg } from "@/lib/mobile-menu";
import { setSetting } from "@/lib/save-setting";
import type { L } from "@/lib/site-structure";
import { IconPicker } from "./IconPicker";
import { IconUpload } from "./IconUpload";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card, inputClass } from "./ui";

const LANGS: L[] = ["pl", "en", "it"];
const IT = {
  tabs: { items: "Voci", look: "Aspetto", fx: "Effetti", parts: "Parti del menu", classic: "Menu di prima" },
  save: "Salva", saved: "Salvato", unsaved: "Modifiche non salvate", reset: "Torna al predefinito", sure: "Tocca ancora per confermare", preview: "Anteprima", replay: "Riapri il menu", hide: "Chiudi anteprima",
  itemsLead: "Tocca una voce per aprirla. Con le frecce cambi l'ordine; «Sposta sotto» la mette dentro un'altra voce, dentro un suo sottomenu (per esempio Venere › Venus Lab) o la riporta fra le principali.",
  mode: "Quale menu mostrare", modes: { tree: "Voci con sottomenu", classic: "Menu di prima (elenco lungo)" },
  classicLead: "Il menu di prima mostra una dopo l'altra le voci del menu del computer, poi le categorie qui sotto. Queste impostazioni valgono solo se è scelto «Menu di prima» o se accendi la parte «Categorie».",
  add: "Aggiungi una voce", addSub: "Aggiungi una sottovoce", name: "Nome", link: "Pagina (link)", icon: "Simbolo", visible: "Visibile", shopOnly: "Solo con negozio aperto", start: "Aperta la prima volta", moveTo: "Sposta sotto", mainLevel: "Fra le principali", remove: "Elimina", removeAsk: "Tocca ancora per eliminare", ownSize: "Grandezza sua (vuoto = come le altre)", ownColor: "Colore suo", subs: "sottovoci", up: "Su", down: "Giù",
  main: "Voci principali", child: "Sottovoci", font: "Carattere", size: "Grandezza", weight: "Spessore", tracking: "Spazio fra le lettere", upper: "MAIUSCOLO", italic: "Corsivo", color: "Colore (vuoto = del tema)", pad: "Spazio sopra e sotto",
  layout: "Disposizione", padX: "Margine ai lati", bg: "Sfondo", bgs: { theme: "Del tema", noir: "Nero", plum: "Prugna", blush: "Cipria" }, align: "Allineamento", aligns: { left: "A sinistra", center: "Al centro" }, columns: "Sottovoci in colonne (telefono)", lines: "Linee fra le voci", numerals: "Numeri romani",
  icons: "Simboli", iconsOn: "Simboli delle voci", childIcons: "Simboli delle sottovoci", iconSize: "Grandezza del simbolo", shape: "Forma", shapes: { circle: "Cerchio", square: "Quadrato", none: "Senza bordo" }, arrow: "Freccia", arrows: { chevron: "Freccia", plus: "Più e meno" },
  fxOpen: "Apertura del menu", fxOpenLead: "Accendi quelli che vuoi. Con più di uno acceso, il menu ne usa uno diverso ogni volta.", opens: { fade: "Dissolvenza (di sempre)", curtain: "Sipario", slide: "Da sinistra", iris: "Cerchio che si allarga", unfold: "Si srotola in 3D", mist: "Dalla nebbia" },
  fxSub: "Apertura dei sottomenu", subsFx: { ease: "Semplice", cascade: "A cascata", fold: "Pieghe in 3D", side: "Da sinistra", bloom: "Sboccia" },
  fxIcon: "Il simbolo quando apri la voce", iconFx: { none: "Fermo", spin: "Gira", flip: "Si volta in 3D", pulse: "Pulsa", swing: "Oscilla", glow: "Si illumina" },
  ms: "Durata", behave: "Comportamento", single: "Una voce aperta per volta", remember: "Ricorda che cosa ha aperto ogni visitatore",
  partsLead: "Scegli che cosa c'è nel menu, sopra e sotto le voci, e in che ordine.", parts: { prefs: "Lingua, valuta e tema", installTop: "Invito a installare (in alto)", search: "Cerca", tree: "Le voci del menu", account: "Il tuo account (se sei dentro)", hovapp: "Pulsante HOV APP", extra: "Categorie del menu di prima", navChoice: "Scelta: barra in basso o solo menu", install: "Installa la web app", footnote: "Riga piccola in fondo" }, footnote: "Testo della riga in fondo (vuoto = quello del sito)", always: "sempre",
  tablet: "Vale per telefoni e tablet: tutti gli schermi più stretti di 1280 px, dove si vede il pulsante con le due linee.",
  previewNote: "Tocca le due linee per vedere l'apertura, tocca le voci per i sottomenu.",
};
type Tx = typeof IT;
const EN: Tx = {
  tabs: { items: "Entries", look: "Look", fx: "Effects", parts: "Parts of the menu", classic: "Earlier menu" },
  save: "Save", saved: "Saved", unsaved: "Unsaved changes", reset: "Back to the default", sure: "Tap again to confirm", preview: "Preview", replay: "Open the menu again", hide: "Close preview",
  itemsLead: "Tap an entry to open it. The arrows change the order; «Move under» puts it inside another entry, inside one of its sub-menus (for example Venus › Venus Lab) or back among the main ones.",
  mode: "Which menu to show", modes: { tree: "Entries with sub-menus", classic: "Earlier menu (long list)" },
  classicLead: "The earlier menu lists the entries of the computer menu one after the other, then the categories below. These settings count only when «Earlier menu» is chosen or the part «Categories» is on.",
  add: "Add an entry", addSub: "Add a sub-entry", name: "Name", link: "Page (link)", icon: "Symbol", visible: "Visible", shopOnly: "Only with the shop open", start: "Open the first time", moveTo: "Move under", mainLevel: "Among the main ones", remove: "Delete", removeAsk: "Tap again to delete", ownSize: "Its own size (empty = like the others)", ownColor: "Its own colour", subs: "sub-entries", up: "Up", down: "Down",
  main: "Main entries", child: "Sub-entries", font: "Typeface", size: "Size", weight: "Weight", tracking: "Letter spacing", upper: "UPPER CASE", italic: "Italic", color: "Colour (empty = theme)", pad: "Space above and below",
  layout: "Layout", padX: "Side margin", bg: "Background", bgs: { theme: "Theme", noir: "Black", plum: "Plum", blush: "Powder" }, align: "Alignment", aligns: { left: "Left", center: "Centred" }, columns: "Sub-entries in columns (phone)", lines: "Lines between entries", numerals: "Roman numerals",
  icons: "Symbols", iconsOn: "Symbols of the entries", childIcons: "Symbols of the sub-entries", iconSize: "Size of the symbol", shape: "Shape", shapes: { circle: "Circle", square: "Square", none: "No border" }, arrow: "Arrow", arrows: { chevron: "Arrow", plus: "Plus and minus" },
  fxOpen: "Opening of the menu", fxOpenLead: "Switch on the ones you like. With more than one on, the menu takes a different one each time.", opens: { fade: "Fade (as always)", curtain: "Curtain", slide: "From the left", iris: "Growing circle", unfold: "Unrolls in 3D", mist: "Out of the mist" },
  fxSub: "Opening of the sub-menus", subsFx: { ease: "Simple", cascade: "Cascade", fold: "Folds in 3D", side: "From the left", bloom: "Bloom" },
  fxIcon: "The symbol when you open the entry", iconFx: { none: "Still", spin: "Turns", flip: "Flips in 3D", pulse: "Pulses", swing: "Swings", glow: "Lights up" },
  ms: "Duration", behave: "Behaviour", single: "One entry open at a time", remember: "Remember what each visitor opened",
  partsLead: "Choose what the menu holds, above and below the entries, and in which order.", parts: { prefs: "Language, currency and theme", installTop: "Invitation to install (top)", search: "Search", tree: "The entries of the menu", account: "Your account (when signed in)", hovapp: "HOV APP button", extra: "Categories of the earlier menu", navChoice: "Choice: bottom bar or menu only", install: "Install the web app", footnote: "Small line at the bottom" }, footnote: "Text of the bottom line (empty = the site's)", always: "always",
  tablet: "For phones and tablets: every screen narrower than 1280 px, where the button with two lines shows.",
  previewNote: "Tap the two lines to see it open, tap the entries for the sub-menus.",
};
const PL: Tx = {
  tabs: { items: "Pozycje", look: "Wygląd", fx: "Efekty", parts: "Części menu", classic: "Poprzednie menu" },
  save: "Zapisz", saved: "Zapisano", unsaved: "Niezapisane zmiany", reset: "Przywróć domyślne", sure: "Dotknij ponownie, aby potwierdzić", preview: "Podgląd", replay: "Otwórz menu ponownie", hide: "Zamknij podgląd",
  itemsLead: "Dotknij pozycji, aby ją otworzyć. Strzałki zmieniają kolejność; «Przenieś pod» wkłada ją do innej pozycji, do jej podmenu (na przykład Wenus › Venus Lab) albo wraca do głównych.",
  mode: "Które menu pokazać", modes: { tree: "Pozycje z podmenu", classic: "Poprzednie menu (długa lista)" },
  classicLead: "Poprzednie menu pokazuje kolejno pozycje menu komputera, a potem kategorie poniżej. Te ustawienia działają tylko przy wybranym «Poprzednim menu» albo włączonej części «Kategorie».",
  add: "Dodaj pozycję", addSub: "Dodaj podpozycję", name: "Nazwa", link: "Strona (link)", icon: "Symbol", visible: "Widoczna", shopOnly: "Tylko przy otwartym sklepie", start: "Otwarta za pierwszym razem", moveTo: "Przenieś pod", mainLevel: "Wśród głównych", remove: "Usuń", removeAsk: "Dotknij ponownie, aby usunąć", ownSize: "Własny rozmiar (puste = jak inne)", ownColor: "Własny kolor", subs: "podpozycji", up: "W górę", down: "W dół",
  main: "Pozycje główne", child: "Podpozycje", font: "Krój pisma", size: "Rozmiar", weight: "Grubość", tracking: "Odstęp liter", upper: "WERSALIKI", italic: "Kursywa", color: "Kolor (puste = motyw)", pad: "Odstęp nad i pod",
  layout: "Układ", padX: "Margines boczny", bg: "Tło", bgs: { theme: "Motywu", noir: "Czarne", plum: "Śliwka", blush: "Pudrowe" }, align: "Wyrównanie", aligns: { left: "Do lewej", center: "Do środka" }, columns: "Podpozycje w kolumnach (telefon)", lines: "Linie między pozycjami", numerals: "Cyfry rzymskie",
  icons: "Symbole", iconsOn: "Symbole pozycji", childIcons: "Symbole podpozycji", iconSize: "Rozmiar symbolu", shape: "Kształt", shapes: { circle: "Koło", square: "Kwadrat", none: "Bez ramki" }, arrow: "Strzałka", arrows: { chevron: "Strzałka", plus: "Plus i minus" },
  fxOpen: "Otwarcie menu", fxOpenLead: "Włącz te, które chcesz. Przy kilku włączonych menu za każdym razem bierze inny.", opens: { fade: "Przenikanie (jak zawsze)", curtain: "Kurtyna", slide: "Od lewej", iris: "Rosnące koło", unfold: "Rozwija się w 3D", mist: "Z mgły" },
  fxSub: "Otwarcie podmenu", subsFx: { ease: "Proste", cascade: "Kaskada", fold: "Zagięcia 3D", side: "Od lewej", bloom: "Rozkwit" },
  fxIcon: "Symbol przy otwieraniu pozycji", iconFx: { none: "Nieruchomy", spin: "Obraca się", flip: "Odwraca się w 3D", pulse: "Pulsuje", swing: "Kołysze się", glow: "Rozświetla się" },
  ms: "Czas trwania", behave: "Zachowanie", single: "Jedna otwarta pozycja naraz", remember: "Pamiętaj, co otworzyła każda osoba",
  partsLead: "Wybierz, co jest w menu nad i pod pozycjami oraz w jakiej kolejności.", parts: { prefs: "Język, waluta i motyw", installTop: "Zachęta do instalacji (góra)", search: "Szukaj", tree: "Pozycje menu", account: "Twoje konto (po zalogowaniu)", hovapp: "Przycisk HOV APP", extra: "Kategorie poprzedniego menu", navChoice: "Wybór: dolny pasek albo samo menu", install: "Zainstaluj aplikację web", footnote: "Mała linia na dole" }, footnote: "Tekst dolnej linii (puste = ze strony)", always: "zawsze",
  tablet: "Dla telefonów i tabletów: wszystkie ekrany węższe niż 1280 px, gdzie widać przycisk z dwiema liniami.",
  previewNote: "Dotknij dwóch linii, aby zobaczyć otwarcie, dotknij pozycji, aby zobaczyć podmenu.",
};
const TX: Record<string, Tx> = { it: IT, en: EN, pl: PL };

const move = <T,>(a: T[], i: number, j: number) => { if (j < 0 || j >= a.length) return a; const n = [...a]; n.splice(j, 0, n.splice(i, 1)[0]!); return n; };
const chip = (on: boolean) => cn("rounded-full border px-3.5 py-2 text-sm transition", on ? "border-[#17151A] bg-[#17151A] text-white dark:border-[#C6A15B] dark:bg-[#C6A15B] dark:text-black" : "border-black/15 text-black/70 hover:border-black/40 dark:border-white/20 dark:text-white/70");

function Chips<T extends string>({ label, opts, value, onPick }: { label?: string; opts: Record<T, string>; value: T | T[]; onPick: (k: T) => void }) {
  return (
    <div>
      {label && <p className="mb-2 text-xs text-black/55 dark:text-white/55">{label}</p>}
      <div className="flex flex-wrap gap-2">{(Object.keys(opts) as T[]).map((k) => { const on = Array.isArray(value) ? value.includes(k) : value === k; return <button key={k} type="button" aria-pressed={on} onClick={() => onPick(k)} className={chip(on)}>{Array.isArray(value) && <span className="mr-1.5">{on ? "✓" : "+"}</span>}{opts[k]}</button>; })}</div>
    </div>
  );
}
function Num({ label, value, min, max, step = 1, unit = "px", onChange }: { label: string; value: number; min: number; max: number; step?: number; unit?: string; onChange: (v: number) => void }) {
  return (
    <label className="block min-w-0 text-xs">
      <span className="mb-1.5 flex items-baseline justify-between gap-2 text-black/60 dark:text-white/60"><span>{label}</span><span className="font-mono tabular-nums">{value}{unit}</span></span>
      <span className="flex items-center gap-3">
        <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="h-6 min-w-0 flex-1 accent-[#B08D57]" />
        <span className="w-20 shrink-0"><NumInput type="number" min={min} max={max} step={step} value={value} onChange={(e) => { const v = Number(e.target.value); if (e.target.value !== "" && Number.isFinite(v)) onChange(Math.min(max, Math.max(min, v))); }} className={cn(inputClass, "h-9")} /></span>
      </span>
    </label>
  );
}
function Tick({ label, on, onChange }: { label: string; on: boolean; onChange: (v: boolean) => void }) {
  return <label className="flex min-h-9 cursor-pointer items-center gap-2 text-sm"><input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 shrink-0 accent-[#B08D57]" /> {label}</label>;
}
function Colour({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="text-xs"><span className="mb-1.5 block text-black/60 dark:text-white/60">{label}</span>
      <span className="flex items-center gap-2"><input type="color" aria-label={label} value={/^#[0-9a-f]{6}$/i.test(value) ? value : "#7a1e4e"} onChange={(e) => onChange(e.target.value)} className="h-9 w-12 shrink-0 rounded border border-black/15" /><input value={value} onChange={(e) => onChange(e.target.value.trim())} placeholder="—" className={cn(inputClass, "h-9 min-w-0")} />{value && <button type="button" onClick={() => onChange("")} className="px-2 py-2" aria-label="×">✕</button>}</span>
    </div>
  );
}
function TextLook({ title, v, set, pad, setPad, t }: { title: string; v: MMText; set: (x: MMText) => void; pad: number; setPad: (n: number) => void; t: Tx }) {
  return (
    <Card title={title}>
      <label className="block text-xs"><span className="mb-1.5 block text-black/60 dark:text-white/60">{t.font}</span>
        <select value={v.font} onChange={(e) => set({ ...v, font: e.target.value })} className={inputClass}>{HEADER_FONTS.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select>
      </label>
      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <Num label={t.size} value={v.size} min={9} max={60} onChange={(size) => set({ ...v, size })} />
        <Num label={t.weight} value={v.weight} min={100} max={900} step={100} unit="" onChange={(weight) => set({ ...v, weight })} />
        <Num label={t.tracking} value={v.tracking} min={-0.05} max={0.6} step={0.01} unit="em" onChange={(tracking) => set({ ...v, tracking })} />
        <Num label={t.pad} value={pad} min={4} max={title === t.main ? 32 : 28} onChange={setPad} />
        <Colour label={t.color} value={v.color} onChange={(color) => set({ ...v, color })} />
        <div className="flex flex-wrap items-end gap-x-5"><Tick label={t.upper} on={v.upper} onChange={(upper) => set({ ...v, upper })} /><Tick label={t.italic} on={v.italic} onChange={(italic) => set({ ...v, italic })} /></div>
      </div>
    </Card>
  );
}

const sbtn = "grid h-9 w-9 shrink-0 place-items-center rounded-md text-black/50 transition hover:bg-black/5 disabled:opacity-20 dark:text-white/60 dark:hover:bg-white/10";

/** One entry (main or sub): a closed line with the name; open, all its fields. */
function EntryRow({ it, i, n, locale, t, set, up, down, remove, parents, onMoveTo, level, onSub, children }: {
  it: MMItem; i: number; n: number; locale: string; t: Tx; set: (x: MMItem) => void; up: () => void; down: () => void; remove: () => void;
  parents: { id: string; name: string }[]; onMoveTo: (id: string) => void; level: 0 | 1 | 2; /** Only for a sub-entry without anything inside: makes it a sub-menu. */ onSub?: () => void; children?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [ask, setAsk] = useState(false);
  const name = it.label?.[locale as L] || it.label?.en || it.href;
  return (
    <div className={cn("min-w-0 rounded-xl border border-black/10 dark:border-white/15", level === 0 ? "bg-white dark:bg-white/[0.03]" : "bg-black/[0.02] dark:bg-white/[0.02]", it.visible === false && "opacity-55")}>
      <div className="flex min-w-0 items-center gap-1 p-1.5">
        <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-lg px-2 text-left hover:bg-black/[0.03] dark:hover:bg-white/5">
          <NavIcon name={it.icon} url={it.iconUrl} className="h-5 w-5 shrink-0 text-[#B08D57]" />
          <span className="min-w-0 flex-1"><span className={cn("block truncate", level === 0 ? "text-[15px] font-medium" : "text-sm")}>{name}</span><span className="block truncate font-mono text-[11px] text-black/45 dark:text-white/45">{it.href}{it.children?.length ? ` · ${it.children.length} ${t.subs}` : ""}</span></span>
        </button>
        <button type="button" disabled={i === 0} onClick={up} aria-label={t.up} className={sbtn}><Icon name="arrow" className="h-3.5 w-3.5 -rotate-90" /></button>
        <button type="button" disabled={i === n - 1} onClick={down} aria-label={t.down} className={sbtn}><Icon name="arrow" className="h-3.5 w-3.5 rotate-90" /></button>
      </div>
      {open && (
        <div className="space-y-4 border-t border-black/10 p-3 dark:border-white/10">
          <div className="grid gap-2 sm:grid-cols-3">
            {LANGS.map((l) => <label key={l} className="block text-xs"><span className="mb-1 block text-black/55 dark:text-white/55">{t.name} · {l.toUpperCase()}</span><input value={it.label?.[l] ?? ""} onChange={(e) => set({ ...it, label: { ...it.label, [l]: e.target.value } })} className={cn(inputClass, "h-10")} /></label>)}
          </div>
          <label className="block text-xs"><span className="mb-1 block text-black/55 dark:text-white/55">{t.link}</span><input value={it.href} onChange={(e) => set({ ...it, href: e.target.value.trim() })} placeholder="/venus" className={cn(inputClass, "h-10 font-mono")} /></label>
          <div className="flex flex-wrap items-center gap-2"><IconPicker value={it.icon} label={t.icon} onChange={(v) => set({ ...it, icon: v as MMItem["icon"], iconUrl: undefined })} /><IconUpload value={it.iconUrl} onChange={(iconUrl) => set({ ...it, iconUrl })} locale={locale} /></div>
          <div className="flex flex-wrap gap-x-5"><Tick label={t.visible} on={it.visible !== false} onChange={(visible) => set({ ...it, visible })} /><Tick label={t.shopOnly} on={!!it.shopOnly} onChange={(v) => set({ ...it, shopOnly: v || undefined })} />{level === 0 && !!it.children?.length && <Tick label={t.start} on={!!it.start} onChange={(v) => set({ ...it, start: v || undefined })} />}</div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-xs"><span className="mb-1.5 block text-black/60 dark:text-white/60">{t.ownSize}</span><input type="number" min={9} max={60} value={it.size ?? ""} onChange={(e) => set({ ...it, size: e.target.value ? Number(e.target.value) : undefined })} placeholder="—" className={cn(inputClass, "h-9")} /></label>
            <Colour label={t.ownColor} value={it.color ?? ""} onChange={(color) => set({ ...it, color: color || undefined })} />
          </div>
          <div className="flex flex-wrap items-end gap-3">
            {(level > 0 || !it.children?.length) && (
              <label className="block min-w-0 flex-1 text-xs"><span className="mb-1 block text-black/55 dark:text-white/55">{t.moveTo}</span>
                <select value="" onChange={(e) => e.target.value && onMoveTo(e.target.value)} className={cn(inputClass, "h-10")}><option value="">—</option>{level > 0 && <option value=":main">{t.mainLevel}</option>}{parents.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
              </label>
            )}
            {onSub && <button type="button" onClick={onSub} className={btnGhost}><Icon name="plus" className="h-4 w-4" /> {t.addSub}</button>}
            <button type="button" onClick={() => (ask ? remove() : setAsk(true))} onBlur={() => setAsk(false)} className={cn(btnGhost, "text-red-700 dark:text-red-300")}><Icon name="trash" className="h-4 w-4" /> {ask ? t.removeAsk : t.remove}</button>
          </div>
        </div>
      )}
      {children}
    </div>
  );
}

const fresh = (level: 0 | 1 | 2): MMItem => ({ id: `n${Date.now().toString(36)}`, href: "/", icon: "star", visible: true, label: { pl: "Nowa pozycja", en: "New entry", it: "Nuova voce" }, ...(level === 0 ? { children: [] } : {}) });

/** Admin › Menus › Phone and tablet: entries with sub-menus, look, effects and parts, with a phone that really opens. */
export function MobileMenuEditor({ initial, locale, shopEnabled, note, classic }: { initial: MobileMenuCfg; locale: string; shopEnabled: boolean; /** The site's own bottom line. */ note: string; /** Settings of the earlier menu. */ classic: ReactNode }) {
  const t = TX[locale] ?? EN;
  const [s, setS] = useState<MobileMenuCfg>(initial);
  const [base, setBase] = useState(JSON.stringify(initial));
  const [tab, setTab] = useState<keyof Tx["tabs"]>("items");
  const [busy, setBusy] = useState(false);
  const [ask, setAsk] = useState(false);
  const [sheet, setSheet] = useState(false);
  const toast = useToast();
  const dirty = JSON.stringify(s) !== base;
  const set = (p: Partial<MobileMenuCfg>) => setS((x) => ({ ...x, ...p }));
  const save = async (v = s) => {
    setBusy(true);
    const clean = normalizeMobileMenu(v);
    const r = await setSetting("mobile_menu", clean);
    setBusy(false);
    if (r.ok) { setS(clean); setBase(JSON.stringify(clean)); toast(t.saved); } else toast(r.error, "error");
  };
  const setTree = (f: (a: MMItem[]) => MMItem[]) => setS((x) => ({ ...x, tree: f(x.tree) }));
  const setKids = (i: number, f: (a: MMItem[]) => MMItem[]) => setTree((a) => a.map((x, k) => (k === i ? { ...x, children: f(x.children ?? []) } : x)));
  // Where an entry can go: among the main ones, under a main one, or inside a sub-menu («Venus › Venus Lab»). A sub-menu itself can only change main entry.
  const places = (skip: string, group: boolean) => s.tree.flatMap((p) => [...(p.id === skip ? [] : [{ id: p.id, name: nameOf(p) }]), ...(group ? [] : (p.children ?? []).filter((c) => c.children?.length && `${p.id}/${c.id}` !== skip).map((c) => ({ id: `${p.id}/${c.id}`, name: `${nameOf(p)} › ${nameOf(c)}` })))]);
  const uniq = (list: MMItem[], x: MMItem): MMItem => { let id = x.id; while (list.some((y) => y.id === id)) id += "-m"; return { ...x, id }; };
  /** Takes an entry from its place (main/sub/inner) and puts it in another. */
  const carry = (from: [string, string?], x: MMItem, to: string) => setTree((a) => {
    const cut = a.map((m0) => (m0.id !== from[0] ? m0 : { ...m0, children: (m0.children ?? []).flatMap((c) => (from[1] ? (c.id === from[1] ? [{ ...c, children: (c.children ?? []).filter((g) => g.id !== x.id) }] : [c]) : c.id === x.id ? [] : [c])) }));
    if (to === ":main") return [...cut, uniq(cut, x)];
    const [main, sub] = to.split("/");
    return cut.map((m0) => (m0.id !== main ? m0 : { ...m0, children: sub ? (m0.children ?? []).map((c) => (c.id === sub ? { ...c, children: [...(c.children ?? []), uniq(c.children ?? [], x)] } : c)) : [...(m0.children ?? []), uniq(m0.children ?? [], x)] }));
  });
  const nameOf = (x: MMItem) => x.label?.[locale as L] || x.label?.en || x.href;
  const toggleFx = <K extends "open" | "sub">(k: K, v: MobileMenuCfg[K][number]) => setS((x) => { const a = x[k] as string[]; const n = a.includes(v) ? a.filter((y) => y !== v) : [...a, v]; return n.length ? { ...x, [k]: n } : x; });
  const phone = <PhonePreview cfg={s} locale={locale} shopEnabled={shopEnabled} note={note} t={t} />;

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
      <div className="min-w-0 space-y-5">
        <div className="sticky top-[calc(var(--admin-top,0px)+3.5rem)] z-10 flex flex-wrap items-center gap-2 rounded-xl border border-black/10 bg-white/95 p-3 backdrop-blur dark:border-white/10 dark:bg-[#17151A]/95">
          <button type="button" disabled={busy || !dirty} onClick={() => save()} className={btnPrimary}>{t.save}</button>
          <button type="button" onClick={() => setSheet(true)} className={cn(btnGhost, "xl:hidden")}><Icon name="eye" className="h-4 w-4" /> {t.preview}</button>
          <button type="button" disabled={busy} onClick={() => { if (!ask) { setAsk(true); window.setTimeout(() => setAsk(false), 4000); return; } setAsk(false); void save(MM_DEFAULT); }} className={cn(btnGhost, "ml-auto", ask && "text-red-700 dark:text-red-300")}>↺ {ask ? t.sure : t.reset}</button>
          {dirty && <span className="w-full text-xs text-[#7A1E4E] dark:text-[#E0A9C6]">● {t.unsaved}</span>}
        </div>
        <p className="text-sm text-black/60 dark:text-white/60">{t.tablet}</p>
        <div className="hov-tabs hov-noscrollbar -mx-1 flex gap-1 overflow-x-auto px-1 pb-1">{(Object.keys(t.tabs) as (keyof Tx["tabs"])[]).map((k) => <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)} className={cn("shrink-0 rounded-full px-4 py-2 text-sm transition", tab === k ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "text-black/60 hover:bg-black/5 dark:text-white/60")}>{t.tabs[k]}</button>)}</div>

        {tab === "items" && (
          <Card>
            <Chips label={t.mode} opts={t.modes} value={s.mode} onPick={(mode) => set({ mode })} />
            <p className="mt-5 mb-4 text-sm leading-relaxed text-black/60 dark:text-white/60">{t.itemsLead}</p>
            <div className="space-y-2">
              {s.tree.map((it, i) => (
                <EntryRow key={it.id} it={it} i={i} n={s.tree.length} level={0} locale={locale} t={t} set={(x) => setTree((a) => a.map((y, k) => (k === i ? x : y)))} up={() => setTree((a) => move(a, i, i - 1))} down={() => setTree((a) => move(a, i, i + 1))} remove={() => s.tree.length > 1 && setTree((a) => a.filter((_, k) => k !== i))}
                  parents={places(it.id, false)}
                  onMoveTo={(id) => { setTree((a) => a.filter((x) => x.id !== it.id)); carry([":none"], { ...it, children: undefined, start: undefined }, id); }}>
                  <details className="border-t border-black/5 dark:border-white/10">
                    <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 px-4 text-xs text-black/55 dark:text-white/55 [&::-webkit-details-marker]:hidden"><Icon name="plus" className="h-3.5 w-3.5" /> {(it.children ?? []).length} {t.subs}</summary>
                    <div className="space-y-2 p-2 pl-4 sm:pl-8">
                      {(it.children ?? []).map((c, j, all) => (
                        <EntryRow key={c.id} it={c} i={j} n={all.length} level={1} locale={locale} t={t} set={(x) => setKids(i, (a) => a.map((y, k) => (k === j ? x : y)))} up={() => setKids(i, (a) => move(a, j, j - 1))} down={() => setKids(i, (a) => move(a, j, j + 1))} remove={() => setKids(i, (a) => a.filter((_, k) => k !== j))}
                          parents={places(it.id, !!c.children?.length)} onSub={c.children?.length ? undefined : () => setKids(i, (a) => a.map((y, k) => (k === j ? { ...y, children: [{ ...y, id: `${y.id}-own`, children: undefined }, fresh(2)] } : y)))}
                          onMoveTo={(id) => carry([it.id], c, id)}>
                          {!!c.children?.length && (
                            <details className="border-t border-black/5 dark:border-white/10">
                              <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 px-4 text-xs text-black/55 dark:text-white/55 [&::-webkit-details-marker]:hidden"><Icon name="plus" className="h-3.5 w-3.5" /> {c.children.length} {t.subs}</summary>
                              <div className="space-y-2 p-2 pl-3 sm:pl-8">
                                {c.children.map((g, n, inside) => { const put = (f: (a: MMItem[]) => MMItem[]) => setKids(i, (a) => a.map((y, k) => (k === j ? { ...y, children: f(y.children ?? []) } : y))); return (
                                  <EntryRow key={g.id} it={g} i={n} n={inside.length} level={2} locale={locale} t={t} set={(x) => put((a) => a.map((y, k) => (k === n ? x : y)))} up={() => put((a) => move(a, n, n - 1))} down={() => put((a) => move(a, n, n + 1))} remove={() => put((a) => a.filter((_, k) => k !== n))} parents={places(`${it.id}/${c.id}`, false)} onMoveTo={(id) => carry([it.id, c.id], g, id)} />
                                ); })}
                                <button type="button" onClick={() => setKids(i, (a) => a.map((y, k) => (k === j ? { ...y, children: [...(y.children ?? []), fresh(2)] } : y)))} className="flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-dashed border-black/20 text-xs dark:border-white/20"><Icon name="plus" className="h-3.5 w-3.5" /> {t.addSub}</button>
                              </div>
                            </details>
                          )}
                        </EntryRow>
                      ))}
                      <button type="button" onClick={() => setKids(i, (a) => [...a, fresh(1)])} className="flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-dashed border-black/20 text-xs dark:border-white/20"><Icon name="plus" className="h-3.5 w-3.5" /> {t.addSub}</button>
                    </div>
                  </details>
                </EntryRow>
              ))}
            </div>
            <button type="button" onClick={() => setTree((a) => [...a, fresh(0)])} className={cn(btnGhost, "mt-4")}><Icon name="plus" className="h-4 w-4" /> {t.add}</button>
          </Card>
        )}

        {tab === "look" && (
          <>
            <TextLook title={t.main} v={s.main} set={(main) => set({ main })} pad={s.padMain} setPad={(padMain) => set({ padMain })} t={t} />
            <TextLook title={t.child} v={s.child} set={(child) => set({ child })} pad={s.padChild} setPad={(padChild) => set({ padChild })} t={t} />
            <Card title={t.layout}>
              <div className="space-y-5">
                <Chips label={t.bg} opts={Object.fromEntries(MM_BG.map((k) => [k, t.bgs[k]])) as Tx["bgs"]} value={s.bg} onPick={(bg) => set({ bg })} />
                <Chips label={t.align} opts={t.aligns} value={s.align} onPick={(align) => set({ align })} />
                <Chips<"1" | "2"> label={t.columns} opts={{ "1": "1", "2": "2" }} value={s.columns === 2 ? "2" : "1"} onPick={(v) => set({ columns: Number(v) as 1 | 2 })} />
                <Num label={t.padX} value={s.padX} min={10} max={48} onChange={(padX) => set({ padX })} />
                <div className="flex flex-wrap gap-x-5"><Tick label={t.lines} on={s.lines} onChange={(lines) => set({ lines })} /><Tick label={t.numerals} on={s.numerals} onChange={(numerals) => set({ numerals })} /></div>
              </div>
            </Card>
            <Card title={t.icons}>
              <div className="space-y-5">
                <div className="flex flex-wrap gap-x-5"><Tick label={t.iconsOn} on={s.icons} onChange={(icons) => set({ icons })} /><Tick label={t.childIcons} on={s.childIcons} onChange={(childIcons) => set({ childIcons })} /></div>
                <Num label={t.iconSize} value={s.iconSize} min={24} max={64} onChange={(iconSize) => set({ iconSize })} />
                <Chips label={t.shape} opts={t.shapes} value={s.iconShape} onPick={(iconShape) => set({ iconShape })} />
                <Chips label={t.arrow} opts={t.arrows} value={s.arrow} onPick={(arrow) => set({ arrow })} />
              </div>
            </Card>
          </>
        )}

        {tab === "fx" && (
          <>
            <Card title={t.fxOpen}><p className="mb-4 text-sm text-black/60 dark:text-white/60">{t.fxOpenLead}</p><Chips<MMOpen> opts={Object.fromEntries(MM_OPEN.map((k) => [k, t.opens[k]])) as Tx["opens"]} value={s.open} onPick={(k) => toggleFx("open", k)} /><div className="mt-5"><Num label={t.ms} value={s.openMs} min={150} max={1500} step={50} unit=" ms" onChange={(openMs) => set({ openMs })} /></div></Card>
            <Card title={t.fxSub}><p className="mb-4 text-sm text-black/60 dark:text-white/60">{t.fxOpenLead}</p><Chips opts={Object.fromEntries(MM_SUB.map((k) => [k, t.subsFx[k]])) as Tx["subsFx"]} value={s.sub} onPick={(k) => toggleFx("sub", k)} /><div className="mt-5"><Num label={t.ms} value={s.subMs} min={150} max={1500} step={20} unit=" ms" onChange={(subMs) => set({ subMs })} /></div></Card>
            <Card title={t.fxIcon}><Chips opts={Object.fromEntries(MM_ICON.map((k) => [k, t.iconFx[k]])) as Tx["iconFx"]} value={s.icon} onPick={(icon) => set({ icon })} /><div className="mt-5"><Num label={t.ms} value={s.iconMs} min={150} max={2000} step={50} unit=" ms" onChange={(iconMs) => set({ iconMs })} /></div></Card>
            <Card title={t.behave}><Tick label={t.single} on={s.single} onChange={(single) => set({ single })} /><Tick label={t.remember} on={s.remember} onChange={(remember) => set({ remember })} /></Card>
          </>
        )}

        {tab === "parts" && (
          <Card>
            <p className="mb-4 text-sm text-black/60 dark:text-white/60">{t.partsLead}</p>
            <div className="space-y-2">
              {s.blocks.map((b, i) => (
                <div key={b.id} className={cn("flex min-h-12 items-center gap-2 rounded-xl border border-black/10 py-1 pr-1.5 pl-3 dark:border-white/15", !b.on && "opacity-60")}>
                  <input type="checkbox" aria-label={t.parts[b.id]} disabled={b.id === "tree"} checked={b.on} onChange={(e) => set({ blocks: s.blocks.map((x, k) => (k === i ? { ...x, on: e.target.checked } : x)) })} className="h-5 w-5 shrink-0 accent-[#B08D57]" />
                  <span className="min-w-0 flex-1 text-sm">{t.parts[b.id]}{b.id === "tree" && <span className="ml-2 text-xs text-black/45 dark:text-white/45">{t.always}</span>}</span>
                  <button type="button" disabled={i === 0} aria-label={t.up} onClick={() => set({ blocks: move(s.blocks, i, i - 1) })} className={sbtn}><Icon name="arrow" className="h-3.5 w-3.5 -rotate-90" /></button>
                  <button type="button" disabled={i === s.blocks.length - 1} aria-label={t.down} onClick={() => set({ blocks: move(s.blocks, i, i + 1) })} className={sbtn}><Icon name="arrow" className="h-3.5 w-3.5 rotate-90" /></button>
                </div>
              ))}
            </div>
            <p className="mt-6 mb-2 text-xs text-black/55 dark:text-white/55">{t.footnote}</p>
            <div className="grid gap-2 sm:grid-cols-3">{LANGS.map((l) => <label key={l} className="block text-xs"><span className="mb-1 block text-black/55 dark:text-white/55">{l.toUpperCase()}</span><input value={s.footnote[l] ?? ""} maxLength={120} onChange={(e) => set({ footnote: { ...s.footnote, [l]: e.target.value } })} className={inputClass} /></label>)}</div>
          </Card>
        )}

        {tab === "classic" && <><p className="text-sm leading-relaxed text-black/60 dark:text-white/60">{t.classicLead}</p>{classic}</>}
      </div>

      <aside className="hidden xl:sticky xl:top-[calc(var(--admin-top,0px)+5rem)] xl:block xl:self-start">{phone}</aside>
      {sheet && (
        <div className="fixed inset-0 z-[90] overflow-y-auto bg-black/70 p-4 xl:hidden" data-lenis-prevent>
          <button type="button" onClick={() => setSheet(false)} className="mx-auto mb-3 flex h-11 items-center gap-2 rounded-full bg-white px-5 text-sm text-black">✕ {t.hide}</button>
          <div className="mx-auto w-full max-w-[400px]">{phone}</div>
        </div>
      )}
    </div>
  );
}

/** A phone with the real entries, texts and effects; the parts around them are drawn as simple samples. */
function PhonePreview({ cfg, locale, shopEnabled, note, t }: { cfg: MobileMenuCfg; locale: string; shopEnabled: boolean; note: string; t: Tx }) {
  const [open, setOpen] = useState(true);
  const [fx, setFx] = useState<MMOpen>(cfg.open[0]!);
  const turn = useRef(0);
  const [dark, setDark] = useState(false);
  const rows = useMemo(() => resolveTree(cfg.tree, locale, (x) => shopEnabled || !x.shopOnly), [cfg.tree, locale, shopEnabled]);
  const fonts = mobileMenuFonts(cfg);
  const play = () => { setFx(cfg.open[turn.current++ % cfg.open.length]!); setOpen(false); window.setTimeout(() => setOpen(true), cfg.openMs + 120); };
  const pill = "flex h-11 items-center gap-3 rounded-full border border-hairline px-4 text-xs text-muted";
  const part: Record<Exclude<MMBlock, "tree">, ReactNode> = {
    prefs: <div className="flex gap-2 border-b border-hairline pb-4"><span className="flex-1 border border-hairline py-2 text-center font-mono text-[10px]">PL · EN · IT</span><span className="border border-hairline px-3 py-2 font-mono text-[10px]">zł · €</span><span className="border border-hairline px-3 py-2 font-mono text-[10px]">☀ ☾</span></div>,
    installTop: <div className="rounded-xl border border-gold/50 px-4 py-3 text-xs">{t.parts.installTop}</div>,
    search: <div className={pill}><Icon name="search" className="h-4 w-4 text-gold" /> {t.parts.search}</div>,
    account: <div className={pill}><Icon name="account" className="h-4 w-4 text-gold" /> {t.parts.account}</div>,
    hovapp: <div className="flex h-11 items-center gap-3 rounded-full border border-gold/50 bg-gold/10 px-4 text-xs"><Icon name="venus" className="h-4 w-4 text-gold" /> HOV APP</div>,
    extra: <div className="border-t border-hairline pt-3 font-display text-lg">{t.parts.extra}</div>,
    navChoice: <div className="border border-hairline py-2.5 text-center text-[11px]">{t.parts.navChoice}</div>,
    install: <div className={pill}><Icon name="plus" className="h-4 w-4 text-gold" /> {t.parts.install}</div>,
    footnote: <p className="border-t border-hairline py-4 font-mono text-[9px] tracking-[0.18em] text-muted uppercase">{cfg.footnote[locale as L]?.trim() || note}</p>,
  };
  return (
    <div>
      {fonts && <link rel="stylesheet" href={fonts} precedence="default" />}
      <div data-theme={dark ? "dark" : "light"} className="relative mx-auto h-[720px] max-h-[82dvh] w-full max-w-[390px] overflow-hidden rounded-[34px] border-[7px] border-[#17151A] bg-bg text-ink shadow-[0_30px_70px_-30px_rgba(0,0,0,.55)]">
        <div className="relative z-10 flex h-14 items-center justify-between border-b border-hairline bg-bg px-4">
          <button type="button" aria-label={t.replay} onClick={() => (open ? setOpen(false) : (setFx(cfg.open[turn.current++ % cfg.open.length]!), requestAnimationFrame(() => requestAnimationFrame(() => setOpen(true)))))} className="flex h-10 w-10 flex-col items-center justify-center gap-[5px]"><span className={cn("h-px w-5 bg-ink transition-transform duration-500", open && "translate-y-[3px] rotate-45")} /><span className={cn("h-px w-5 bg-ink transition-transform duration-500", open && "-translate-y-[3px] -rotate-45")} /></button>
          <span className="font-display text-sm tracking-[0.16em]">HOUSE OF VENUS</span><span className="w-10" />
        </div>
        <div className="absolute inset-x-0 top-14 bottom-0 grid place-items-center bg-surface"><Icon name="venus" className="h-24 w-24 text-gold/40" /></div>
        <div data-lenis-prevent data-open={open ? "1" : "0"} data-fx={fx} data-bg={cfg.bg} style={mobileMenuVars(cfg) as CSSProperties} className="hov-mp absolute inset-x-0 top-14 bottom-0 flex flex-col overflow-x-hidden overflow-y-auto overscroll-contain bg-bg text-ink">
          {cfg.blocks.filter((b) => b.on).map((b) => b.id === "tree" ? (
            <div key="tree" className="shrink-0 pt-3"><MenuTree key={JSON.stringify(cfg.tree.map((x) => [x.id, !!x.start]))} rows={rows} cfg={{ ...cfg, remember: false }} shown={open} openLabel={t.tabs.items} link={(href, cls, kids, style, tab) => <button type="button" title={href} tabIndex={tab} className={cls} style={style}>{kids}</button>} /></div>
          ) : <div key={b.id} className="shrink-0 pt-4" style={{ paddingInline: cfg.padX }}>{part[b.id]}</div>)}
        </div>
      </div>
      <div className="mt-3 flex items-center justify-center gap-2"><button type="button" onClick={play} className={cn(btnGhost, "bg-white dark:bg-[#17151A]")}>↻ {t.replay}</button><button type="button" onClick={() => setDark((d) => !d)} aria-pressed={dark} aria-label="light / dark" className={cn(btnGhost, "bg-white px-3 dark:bg-[#17151A]")}>{dark ? "☾" : "☀"}</button></div>
      <p className="mt-2 text-center text-xs text-black/50 max-xl:text-white/70 dark:text-white/50">{t.previewNote}</p>
    </div>
  );
}
