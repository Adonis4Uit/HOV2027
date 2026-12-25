"use client";
import { NumInput } from "@/components/ui/NumInput";
/* eslint-disable @next/next/no-img-element */
import { useLocale } from "next-intl";
import { useState, useTransition, type CSSProperties } from "react";
import { Icon, type IconName } from "@/components/icons/Icon";
import { TabIcon, type TabSet } from "@/components/icons/TabIcons";
import { useRouter } from "@/i18n/navigation";
import { setSetting } from "@/lib/save-setting";
import {
  APP_BGS, APP_BRAND_DEFAULT, APP_SITE_DEFAULT, APP_DESIGNS, APP_DOCKS, APP_FONTS_BODY, APP_FONTS_DISPLAY, APP_HEADERS, APP_HOME_DEFAULT, APP_HOME_LABEL, APP_ICON_SETS, APP_TAB_ICON, appTabName, APP_TABS_DEFAULT,
  DESIGNS, FONT_CSS, FONT_LABEL, resolveLook, type AppBrand, type AppDesign, type AppTab, type L3,
} from "@/lib/app-brand";
import { APP_MATS, APP_SKINS, SKIN_SWATCH, type AppSkin } from "@/lib/app-skins";
import { cn } from "@/lib/cn";
import { isTexture, texUrl } from "@/lib/textures";
import { DevicePreview } from "./DevicePreview";
import { ImageUploader } from "./ImageUploader";
import { OpeningEditor } from "./OpeningEditor";
import { FxEditor } from "./FxEditor";
import { APP_FX_DEFAULT, type AppFx } from "@/lib/page-fx";
import { APP_OPENING_DEFAULT } from "@/lib/opening";
import { useToast } from "./Toaster";
import { OwnInput } from "./OwnInput";
import { btnGhost, btnPrimary, Card, inputClass, labelClass } from "./ui";

type Loc = "pl" | "en" | "it";
const LANGS: Loc[] = ["pl", "en", "it"];
const T = {
  it: {
    designs: "Skin dell'app (solo admin)", designsLead: "Una skin cambia tutto l'aspetto della HOV APP: caratteri, menu, icone, testata, sfondo e forme. Chi usa l'app sceglie solo i colori (Vesti l'app).",
    tune: "Ritocca la skin", tuneLead: "Ogni voce parte dal valore della skin scelta: cambiala, oppure rimetti «Come la skin».",
    asSkin: "Come la skin", display: "Carattere dei titoli", body: "Carattere dei testi", dock: "Menu in basso", header: "Testata", bg: "Sfondo", icons: "Icone del menu", radius: "Angoli", labels: "Nomi sotto le icone", stars: "Quantità di stelle", premium: "Pulsante Premium in alto",
    docks: { pill: "Capsula", bar: "Barra piena", float: "Pillola fluttuante", orbit: "Orbita (cerchio sull'attivo)", glass: "Vetro dorato" },
    headers: { glass: "Vetro (logo a sinistra)", solid: "Piena (logo a sinistra)", center: "Logo al centro" },
    bgs: { stars: "Stelle", aurora: "Aurora", grain: "Grana della carta", velvet: "Velluto", plain: "Sobrio (una luce dall'alto)", mesh: "Sfumatura morbida (per il vetro)", marble: "Marmo (foto)", nacre: "Madreperla (foto)", silk: "Seta (foto)", damask: "Damasco (foto)", linen: "Lino (foto)", none: "Nessuno" },
    mix: "Mescola le skin", mixLead: "Prendi ogni parte da una skin diversa: per esempio i colori di Vetro artico e il menu di Studio. Vale per tutti quelli che usano l'app; «Come la skin» rimette la parte della skin scelta sopra.", mixColors: "Colori (per tutti, finché non li cambi)", mixMenu: "Menu come", mixHeader: "Testata come", mixBg: "Sfondo come", mixFonts: "Caratteri come", mixIcons: "Icone come", mixShape: "Angoli e nomi come", mixCards: "Schede come", mixMixed: "— misto —", mixAll: "Tutto come la skin scelta",
    mat: "Schede", mats: { std: "Luminose (classiche)", pro: "Pro: piatte e sobrie", glass: "Vetro satinato", couture: "Couture: morbide, bordo luminoso" },
    setNames: { house: "House of Venus", classic: "Linea", celeste: "Celeste", deco: "Déco", solid: "Piene", orbit: "Orbite", duo: "Due toni", gold: "Gioielli d'oro", enamel: "Smalto celeste", onyx: "Onice e oro", pearl: "Madreperla", thread: "Ricamo d'oro", cameo: "Cammei", gem: "Gemme", powder: "Cipria 3D" },
    on: "Sì", off: "No", brand: "Nome, titolo e icona dell'app", name: "Nome dell'app (logo)", sub: "Sottotitolo del logo", title: "Titolo nella scheda del browser", icon: "Icona dell'app installata (quadrata, 512 px)", iconHelp: "Vale per «Aggiungi a schermata Home». Vuoto: l'icona blu della HOV Venus App.", iconNow: "Icona in uso: quella della HOV Venus App (diversa da quella di House of Venus).", opening: "Apertura dell'app e app installata (HOV Venus App)", empty: "Vuoto = testo predefinito",
    colors: "Colori sopra la tavolozza", colorsLead: "Questi colori si posano sopra qualsiasi colorazione scelta dagli utenti. Vuoto = quelli della colorazione.",
    col: { accent: "Accento (oro)", glow: "Luce", ink: "Testo", bg: "Fondo", panel: "Pannelli" }, clear: "Togli",
    menu: "Menu in basso", menuLead: "Ordine, nomi, icone e visibilità delle voci. «Io» resta sempre visibile.", label: "Nome", iconPick: "Icona", iconDefault: "Quella della skin", upload: "Carica icona", uploading: "Carico…", visible: "Visibile",
    home: "Schermata Oggi", homeLead: "Ordine e visibilità dei blocchi della prima schermata.",
    save: "Salva", saved: "Salvato", reset: "Tutto come all'origine", confirmReset: "Riportare skin, nomi, colori, menu e Oggi come all'origine?", preview: "Anteprima della HOV APP", suggested: "Colori consigliati", previewNote: "Salva per vedere le modifiche nell'anteprima.",
  },
  en: {
    designs: "App skins (admins only)", designsLead: "A skin changes the whole look of the HOV APP: fonts, menu, icons, header, backdrop and shapes. Members only choose the colours (Dress the app).",
    tune: "Fine-tune the skin", tuneLead: "Every item starts from the chosen skin: change it, or put it back to “As the skin”.",
    asSkin: "As the skin", display: "Heading font", body: "Text font", dock: "Bottom menu", header: "Header", bg: "Backdrop", icons: "Menu icons", radius: "Corners", labels: "Names under the icons", stars: "Number of stars", premium: "Premium button at the top",
    docks: { pill: "Capsule", bar: "Solid bar", float: "Floating pill", orbit: "Orbit (circle on the active one)", glass: "Golden glass" },
    headers: { glass: "Glass (logo left)", solid: "Solid (logo left)", center: "Logo in the centre" },
    bgs: { stars: "Stars", aurora: "Aurora", grain: "Paper grain", velvet: "Velvet", plain: "Sober (one light from the top)", mesh: "Soft gradient (for glass)", marble: "Marble (photo)", nacre: "Mother-of-pearl (photo)", silk: "Silk (photo)", damask: "Damask (photo)", linen: "Linen (photo)", none: "None" },
    mix: "Mix the skins", mixLead: "Take each part from a different skin: for example the colours of Arctic glass and the menu of Studio. It applies to everyone who uses the app; “As the skin” puts back the part of the skin chosen above.", mixColors: "Colours (for everyone, until you change them)", mixMenu: "Menu like", mixHeader: "Header like", mixBg: "Backdrop like", mixFonts: "Fonts like", mixIcons: "Icons like", mixShape: "Corners and names like", mixCards: "Cards like", mixMixed: "— mixed —", mixAll: "Everything as the chosen skin",
    mat: "Cards", mats: { std: "Glowing (classic)", pro: "Pro: flat and sober", glass: "Frosted glass", couture: "Couture: soft, glowing edge" },
    setNames: { house: "House of Venus", classic: "Line", celeste: "Celestial", deco: "Deco", solid: "Solid", orbit: "Orbits", duo: "Two-tone", gold: "Gold charms", enamel: "Celestial enamel", onyx: "Onyx & gold", pearl: "Mother-of-pearl", thread: "Gold embroidery", cameo: "Cameos", gem: "Gemstones", powder: "Powder 3D" },
    on: "Yes", off: "No", brand: "App name, title and icon", name: "App name (logo)", sub: "Logo subtitle", title: "Browser tab title", icon: "Icon of the installed app (square, 512 px)", iconHelp: "Used for “Add to Home screen”. Empty: the blue HOV Venus App icon.", iconNow: "Icon in use: the HOV Venus App one (different from House of Venus).", opening: "App opening and installed app (HOV Venus App)", empty: "Empty = default text",
    colors: "Colours over the palette", colorsLead: "These colours sit on top of whatever palette members choose. Empty = the palette's own.",
    col: { accent: "Accent (gold)", glow: "Light", ink: "Text", bg: "Background", panel: "Panels" }, clear: "Clear",
    menu: "Bottom menu", menuLead: "Order, names, icons and visibility of the items. “Me” always stays visible.", label: "Name", iconPick: "Icon", iconDefault: "The skin's", upload: "Upload icon", uploading: "Uploading…", visible: "Visible",
    home: "Today screen", homeLead: "Order and visibility of the blocks of the first screen.",
    save: "Save", saved: "Saved", reset: "Everything back to the original", confirmReset: "Put skin, names, colours, menu and Today back to the original?", preview: "HOV APP preview", suggested: "Suggested colours", previewNote: "Save to see the changes in the preview.",
  },
  pl: {
    designs: "Skórki aplikacji (tylko admin)", designsLead: "Skórka zmienia cały wygląd HOV APP: kroje pisma, menu, ikony, nagłówek, tło i kształty. Użytkownicy wybierają tylko kolory (Ubierz aplikację).",
    tune: "Dopracuj skórkę", tuneLead: "Każda pozycja startuje od wybranej skórki: zmień ją albo przywróć „Jak skórka”.",
    asSkin: "Jak skórka", display: "Krój tytułów", body: "Krój tekstu", dock: "Menu na dole", header: "Nagłówek", bg: "Tło", icons: "Ikony menu", radius: "Narożniki", labels: "Nazwy pod ikonami", stars: "Liczba gwiazd", premium: "Przycisk Premium u góry",
    docks: { pill: "Kapsuła", bar: "Pełny pasek", float: "Pływająca pigułka", orbit: "Orbita (koło na aktywnej)", glass: "Złote szkło" },
    headers: { glass: "Szkło (logo z lewej)", solid: "Pełny (logo z lewej)", center: "Logo pośrodku" },
    bgs: { stars: "Gwiazdy", aurora: "Zorza", grain: "Ziarno papieru", velvet: "Aksamit", plain: "Stonowane (jedno światło z góry)", mesh: "Miękki gradient (do szkła)", marble: "Marmur (zdjęcie)", nacre: "Masa perłowa (zdjęcie)", silk: "Jedwab (zdjęcie)", damask: "Adamaszek (zdjęcie)", linen: "Len (zdjęcie)", none: "Brak" },
    mix: "Mieszaj skórki", mixLead: "Weź każdą część z innej skórki: np. kolory Szkła arktycznego i menu Studia. Dotyczy wszystkich korzystających z aplikacji; „Jak skórka” przywraca część skórki wybranej wyżej.", mixColors: "Kolory (dla wszystkich, dopóki ich nie zmienisz)", mixMenu: "Menu jak", mixHeader: "Nagłówek jak", mixBg: "Tło jak", mixFonts: "Kroje jak", mixIcons: "Ikony jak", mixShape: "Narożniki i nazwy jak", mixCards: "Karty jak", mixMixed: "— mieszane —", mixAll: "Wszystko jak wybrana skórka",
    mat: "Karty", mats: { std: "Świetliste (klasyczne)", pro: "Pro: płaskie i stonowane", glass: "Matowe szkło", couture: "Couture: miękkie, świetlista krawędź" },
    setNames: { house: "House of Venus", classic: "Linia", celeste: "Niebiańskie", deco: "Deco", solid: "Pełne", orbit: "Orbity", duo: "Dwa tony", gold: "Złote zawieszki", enamel: "Niebiańska emalia", onyx: "Onyks i złoto", pearl: "Masa perłowa", thread: "Złoty haft", cameo: "Kamee", gem: "Klejnoty", powder: "Pudrowe 3D" },
    on: "Tak", off: "Nie", brand: "Nazwa, tytuł i ikona aplikacji", name: "Nazwa aplikacji (logo)", sub: "Podtytuł logo", title: "Tytuł karty przeglądarki", icon: "Ikona zainstalowanej aplikacji (kwadrat, 512 px)", iconHelp: "Dla „Dodaj do ekranu głównego”. Puste: niebieska ikona HOV Venus App.", iconNow: "Używana ikona: HOV Venus App (inna niż House of Venus).", opening: "Otwarcie aplikacji i zainstalowana aplikacja (HOV Venus App)", empty: "Puste = tekst domyślny",
    colors: "Kolory nad paletą", colorsLead: "Te kolory kładą się na każdej palecie wybranej przez użytkowników. Puste = kolory palety.",
    col: { accent: "Akcent (złoto)", glow: "Światło", ink: "Tekst", bg: "Tło", panel: "Panele" }, clear: "Usuń",
    menu: "Menu na dole", menuLead: "Kolejność, nazwy, ikony i widoczność pozycji. „Ja” jest zawsze widoczne.", label: "Nazwa", iconPick: "Ikona", iconDefault: "Ze skórki", upload: "Wgraj ikonę", uploading: "Wgrywam…", visible: "Widoczne",
    home: "Ekran Dziś", homeLead: "Kolejność i widoczność bloków pierwszego ekranu.",
    save: "Zapisz", saved: "Zapisano", reset: "Wszystko jak na początku", confirmReset: "Przywrócić skórkę, nazwy, kolory, menu i Dziś do oryginału?", preview: "Podgląd HOV APP", suggested: "Sugerowane kolory", previewNote: "Zapisz, aby zobaczyć zmiany w podglądzie.",
  },
};
const ICON_CHOICES: IconName[] = ["sun", "moon", "star", "venus", "tarot", "matrix", "numerology", "atelier", "eye", "account", "heart", "gift", "reading", "calculator", "shop", "journal", "globe", "social", "drops", "search", "chart", "settings"];
const tabKeyLabel: Record<string, L3> = {
  today: { pl: "Dziś", en: "Today", it: "Oggi" }, venus: { pl: "Wenus", en: "Venus", it: "Venere" }, oracle: { pl: "Wyrocznia", en: "Oracle", it: "Oracolo" },
  fitting: { pl: "Przymierzalnia", en: "Fitting", it: "Camerino" }, scanner: { pl: "Skaner", en: "Scanner", it: "Scanner" }, me: { pl: "Ja", en: "Me", it: "Io" },
};

const move = <X,>(a: X[], i: number, j: number) => {
  if (j < 0 || j >= a.length) return a;
  const n = [...a];
  [n[i], n[j]] = [n[j]!, n[i]!];
  return n;
};

/** Admin › HOV APP › Design (also inside the app at /hovapp/admin): skins of the app, brand, colours, menu, Today. */
/** Texts of the card «Link to the site» (the call to houseofvenus.pl inside the app). */
const SITE_T = {
  en: { title: "Link to the site", help: "The app stays apart from the site: these are the only calls to it. Empty texts use the default words («The House of Venus Site»).", profile: "Small banner at the top of Me", home: "Band at the end of Today", link: "Link next to the languages (Me)", label: "Small label / link name", big: "Title of the band", text: "Short text", url: "Address (empty = home page of the site)", img: "Picture (address; empty = none)" },
  it: { title: "Collegamento al sito", help: "L'app resta separata dal sito: questi sono gli unici richiami. I testi vuoti usano le parole predefinite («The House of Venus Site»).", profile: "Piccolo banner in cima a Io", home: "Fascia in fondo a Oggi", link: "Link accanto alle lingue (Io)", label: "Etichetta piccola / nome del link", big: "Titolo della fascia", text: "Testo breve", url: "Indirizzo (vuoto = home del sito)", img: "Immagine (indirizzo; vuoto = nessuna)" },
  pl: { title: "Link do strony", help: "Aplikacja jest oddzielona od strony: to jedyne odwołania do niej. Puste teksty używają domyślnych słów («The House of Venus Site»).", profile: "Mały baner na górze Ja", home: "Pas na końcu Dziś", link: "Link obok języków (Ja)", label: "Mała etykieta / nazwa linku", big: "Tytuł pasa", text: "Krótki tekst", url: "Adres (puste = strona główna)", img: "Obraz (adres; puste = brak)" },
};

export function AppDesignEditor({ initial, defaultSkin, inApp = false, fontClass, skinNames, onPalette }: { initial: AppBrand; defaultSkin: string; inApp?: boolean; fontClass?: string; skinNames?: Record<string, string>; onPalette?: (k: AppSkin) => void }) {
  const locale = useLocale();
  const L = (LANGS.includes(locale as Loc) ? locale : "en") as Loc;
  const t = T[L];
  const toast = useToast();
  const router = useRouter();
  const [b, setB] = useState<AppBrand>(initial);
  const [pending, start] = useTransition();
  const [reload, setReload] = useState(0);
  const look = resolveLook(b);
  const set = (p: Partial<AppBrand>) => setB((x) => ({ ...x, ...p }));
  const save = (value: AppBrand) =>
    start(async () => {
      const r = await setSetting("app_brand", value);
      toast(r.ok ? t.saved : `Error (${r.ok ? "" : r.error})`, r.ok ? "ok" : "error");
      if (r.ok) {
        setReload((k) => k + 1);
        router.refresh();
      }
    });
  const up = { upload: t.upload, uploading: t.uploading, help: "" };
  const sel = (label: string, value: string, opts: [string, string][], on: (v: string) => void) => (
    <label className="block min-w-0">
      <span className={labelClass}>{label}</span>
      <select value={value} onChange={(e) => on(e.target.value)} className={inputClass}>
        <option value="">{t.asSkin}</option>
        {opts.map(([k, n]) => <option key={k} value={k}>{n}</option>)}
      </select>
    </label>
  );
  const l3 = (label: string, v: L3, on: (x: L3) => void) => (
    <div>
      <span className={labelClass}>{label}</span>
      <div className="grid gap-2 sm:grid-cols-3">
        {LANGS.map((l) => (
          <input key={l} value={v[l]} maxLength={60} placeholder={`${l.toUpperCase()} · ${t.empty}`} onChange={(e) => on({ ...v, [l]: e.target.value })} className={inputClass} />
        ))}
      </div>
    </div>
  );

  return (
    <div className={cn("grid gap-6", !inApp && "2xl:grid-cols-[minmax(0,1fr)_420px]", fontClass)}>
      <div className="min-w-0 space-y-6">
        {/* Skins */}
        <Card title={t.designs}>
          <p className="mb-4 max-w-3xl text-sm text-black/55 dark:text-white/55">{t.designsLead}</p>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
            {APP_DESIGNS.map((k) => (
              <DesignCard key={k} k={k} on={b.design === k} onPick={() => set({ design: k })} locale={L} skin={defaultSkin} />
            ))}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-black/50 dark:text-white/50">
            <span>{t.suggested}: {skinNames?.[DESIGNS[b.design].skin] ?? DESIGNS[b.design].skin}</span>
            {onPalette && defaultSkin !== DESIGNS[b.design].skin && <button type="button" onClick={() => onPalette(DESIGNS[b.design].skin)} className="rounded-full border border-[#C6A15B] px-3 py-1.5 text-[#8a6a2f] dark:text-[#E3C27E]">{{ pl: "Użyj tych kolorów", en: "Use these colours", it: "Usa questi colori" }[L]}</button>}
          </div>
        </Card>

        {/* Mix the skins */}
        <Card title={t.mix}>
          <p className="mb-4 max-w-3xl text-sm text-black/55 dark:text-white/55">{t.mixLead}</p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {onPalette && (
              <label className="block min-w-0">
                <span className={labelClass}>{t.mixColors}</span>
                <span className="flex items-center gap-2">
                  <span aria-hidden className="h-9 w-9 shrink-0 rounded-md border border-black/10 dark:border-white/15" style={{ background: `radial-gradient(120% 80% at 50% 0%, ${SKIN_SWATCH[defaultSkin as AppSkin]?.halo ?? "#333"}, ${SKIN_SWATCH[defaultSkin as AppSkin]?.bg ?? "#000"} 70%)` }} />
                  <select value={defaultSkin} onChange={(e) => onPalette(e.target.value as AppSkin)} className={inputClass}>
                    {APP_SKINS.map((k) => <option key={k} value={k}>{skinNames?.[k] ?? k}</option>)}
                  </select>
                </span>
              </label>
            )}
            {([
              [t.mixMenu, (d: (typeof DESIGNS)[AppDesign]) => ({ dock: d.dock }), (x: AppBrand) => x.dock ? { dock: x.dock } : null],
              [t.mixHeader, (d: (typeof DESIGNS)[AppDesign]) => ({ header: d.header }), (x: AppBrand) => x.header ? { header: x.header } : null],
              [t.mixBg, (d: (typeof DESIGNS)[AppDesign]) => ({ bg: d.bg }), (x: AppBrand) => x.bg ? { bg: x.bg } : null],
              [t.mixFonts, (d: (typeof DESIGNS)[AppDesign]) => ({ display: d.display, body: d.body }), (x: AppBrand) => x.display || x.body ? { display: x.display, body: x.body } : null],
              [t.mixIcons, (d: (typeof DESIGNS)[AppDesign]) => ({ icons: d.icons }), (x: AppBrand) => x.icons ? { icons: x.icons } : null],
              [t.mixShape, (d: (typeof DESIGNS)[AppDesign]) => ({ radius: d.radius, labels: d.labels }), (x: AppBrand) => x.radius !== null || x.labels !== null ? { radius: x.radius, labels: x.labels } : null],
              [t.mixCards, (d: (typeof DESIGNS)[AppDesign]) => ({ mat: d.mat }), (x: AppBrand) => x.mat ? { mat: x.mat } : null],
            ] as [string, (d: (typeof DESIGNS)[AppDesign]) => Partial<AppBrand>, (x: AppBrand) => Partial<AppBrand> | null][]).map(([label, part, mine]) => {
              const cur = mine(b);
              const same = (k: AppDesign) => JSON.stringify(part(DESIGNS[k])) === JSON.stringify(cur);
              const from = !cur || same(b.design) ? "" : APP_DESIGNS.filter((k) => k !== b.design).find(same) ?? "__mixed";
              const clear = Object.fromEntries(Object.keys(part(DESIGNS.maison)).map((k) => [k, k === "radius" || k === "labels" ? null : ""])) as Partial<AppBrand>;
              return (
                <label key={label} className="block min-w-0">
                  <span className={labelClass}>{label}</span>
                  <select value={from} onChange={(e) => set(e.target.value === "" ? clear : part(DESIGNS[e.target.value as AppDesign]))} className={inputClass}>
                    <option value="">{t.asSkin} · {DESIGNS[b.design].name[L]}</option>
                    {from === "__mixed" && <option value="__mixed" disabled>{t.mixMixed}</option>}
                    {APP_DESIGNS.filter((k) => k !== b.design).map((k) => <option key={k} value={k}>{DESIGNS[k].name[L]}</option>)}
                  </select>
                </label>
              );
            })}
          </div>
          <button type="button" onClick={() => set({ display: "", body: "", dock: "", bg: "", header: "", icons: "", radius: null, labels: null, mat: "" })} className="mt-4 text-xs underline underline-offset-2 opacity-70 hover:opacity-100">{t.mixAll}</button>
        </Card>

        {/* Fine-tune */}
        <Card title={t.tune}>
          <p className="mb-4 text-sm text-black/55 dark:text-white/55">{t.tuneLead}</p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sel(t.display, b.display, APP_FONTS_DISPLAY.map((f) => [f, FONT_LABEL[f]]), (v) => set({ display: v as AppBrand["display"] }))}
            {sel(t.body, b.body, APP_FONTS_BODY.map((f) => [f, FONT_LABEL[f]]), (v) => set({ body: v as AppBrand["body"] }))}
            {sel(t.dock, b.dock, APP_DOCKS.map((k) => [k, t.docks[k]]), (v) => set({ dock: v as AppBrand["dock"] }))}
            {sel(t.header, b.header, APP_HEADERS.map((k) => [k, t.headers[k]]), (v) => set({ header: v as AppBrand["header"] }))}
            {sel(t.bg, b.bg, APP_BGS.map((k) => [k, t.bgs[k]]), (v) => set({ bg: v as AppBrand["bg"] }))}
            {sel(t.mat, b.mat, APP_MATS.map((k) => [k, t.mats[k]]), (v) => set({ mat: v as AppBrand["mat"] }))}
            {sel(t.icons, b.icons, APP_ICON_SETS.map((k) => [k, t.setNames[k as keyof typeof t.setNames] ?? k]), (v) => set({ icons: v as AppBrand["icons"] }))}
            <label className="block">
              <span className={labelClass}>{t.labels}</span>
              <select value={b.labels === null ? "" : b.labels ? "1" : "0"} onChange={(e) => set({ labels: e.target.value === "" ? null : e.target.value === "1" })} className={inputClass}>
                <option value="">{t.asSkin}</option>
                <option value="1">{t.on}</option>
                <option value="0">{t.off}</option>
              </select>
            </label>
            <label className="block">
              <span className={labelClass}>{t.radius} · {look.radius.toFixed(2)}</span>
              <span className="flex items-center gap-2">
                <NumInput type="range" min={0.2} max={2} step={0.05} value={look.radius} onChange={(e) => set({ radius: Number(e.target.value) })} className="w-full accent-[#B08D57]" />
                {b.radius !== null && <button type="button" onClick={() => set({ radius: null })} className="shrink-0 text-xs underline">{t.asSkin}</button>}
              </span>
            </label>
            <label className="block">
              <span className={labelClass}>{t.stars} · {b.stars.toFixed(1)}</span>
              <NumInput type="range" min={0} max={2} step={0.1} value={b.stars} onChange={(e) => set({ stars: Number(e.target.value) })} className="w-full accent-[#B08D57]" />
            </label>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-black/5 pt-4 dark:border-white/10">
            <span className="text-sm">{t.icons}:</span>
            {(["today", "venus", "oracle", "fitting", "scanner", "me"] as const).map((k) => (
              <span key={k} className="flex h-10 w-10 items-center justify-center rounded-full border border-black/10 dark:border-white/15">
                {look.icons === "house" ? <Icon name={APP_TAB_ICON[k] as IconName} className="h-5 w-5" /> : <TabIcon set={look.icons as TabSet} name={appTabName(look.icons, k)} className="h-5 w-5" />}
              </span>
            ))}
            <label className="ml-auto flex items-center gap-2 text-sm">
              <input type="checkbox" checked={b.premium} onChange={(e) => set({ premium: e.target.checked })} className="h-4 w-4 accent-[#B08D57]" /> {t.premium}
            </label>
          </div>
        </Card>

        {/* Brand */}
        <Card title={t.brand}>
          <div className="space-y-4">
            {l3(t.name, b.name, (v) => set({ name: v }))}
            {l3(t.sub, b.sub, (v) => set({ sub: v }))}
            {l3(t.title, b.title, (v) => set({ title: v }))}
            <div>
              <span className={labelClass}>{t.icon}</span>
              <ImageUploader value={b.icon ? [b.icon] : []} onChange={(v) => set({ icon: v[v.length - 1] ?? "" })} folder="hovapp" max={1} labels={{ ...up, help: t.iconHelp }} />
              {!b.icon && (
                <span className="mt-2 flex items-center gap-3 text-xs text-black/55 dark:text-white/55">
                  <img src="/brand/hovapp-192.png" alt="" className="h-12 w-12 rounded-[0.9rem]" />
                  {t.iconNow}
                </span>
              )}
            </div>
          </div>
        </Card>

        {/* Opening screen and the installed web app */}
        <Card title={t.opening}>
          <OpeningEditor kind="app" value={b.opening ?? APP_OPENING_DEFAULT} onChange={(v) => set({ opening: v })} />
        </Card>

        {/* Page changes, openings, scrolling and touch */}
        <Card title={({ it: "Effetti", en: "Effects", pl: "Efekty" } as Record<string, string>)[L] ?? "Effects"}>
          <FxEditor groups={["nav", "enter", "scroll", "tap"]} value={b.fx ?? APP_FX_DEFAULT} defaults={APP_FX_DEFAULT} onChange={(v) => set({ fx: { ...(b.fx ?? APP_FX_DEFAULT), ...(v as Partial<AppFx>) } })} />
        </Card>

        {/* Colours */}
        <Card title={t.colors}>
          <p className="mb-4 text-sm text-black/55 dark:text-white/55">{t.colorsLead}</p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {(["accent", "glow", "ink", "bg", "panel"] as const).map((k) => (
              <div key={k}>
                <span className={labelClass}>{t.col[k]}</span>
                <span className="flex items-center gap-2">
                  <input type="color" value={b.colors[k] || "#7EA2FF"} onChange={(e) => set({ colors: { ...b.colors, [k]: e.target.value.toUpperCase() } })} className="h-10 w-12 shrink-0 cursor-pointer rounded border border-black/10 bg-transparent dark:border-white/15" />
                  <span className="min-w-0 flex-1 truncate font-mono text-xs">{b.colors[k] || "—"}</span>
                  {b.colors[k] && <button type="button" onClick={() => set({ colors: { ...b.colors, [k]: "" } })} className="shrink-0 text-xs underline">{t.clear}</button>}
                </span>
              </div>
            ))}
          </div>
        </Card>

        {/* Menu */}
        <Card title={t.menu}>
          <p className="mb-4 text-sm text-black/55 dark:text-white/55">{t.menuLead}</p>
          <ul className="space-y-3">
            {b.tabs.map((x, i) => (
              <TabRow key={x.key} x={x} i={i} n={b.tabs.length} t={t} L={L} up={up} look={look.icons}
                onChange={(p) => set({ tabs: b.tabs.map((y) => (y.key === x.key ? { ...y, ...p } : y)) })}
                onMove={(d) => set({ tabs: move(b.tabs, i, i + d) })} />
            ))}
          </ul>
          <button type="button" onClick={() => set({ tabs: APP_TABS_DEFAULT.map((x) => ({ ...x, label: { ...x.label } })) })} className={cn(btnGhost, "mt-4")}>{t.reset}</button>
        </Card>

        {/* Today */}
        <Card title={t.home}>
          <p className="mb-4 text-sm text-black/55 dark:text-white/55">{t.homeLead}</p>
          <ul className="space-y-2">
            {b.home.map((h, i) => (
              <li key={h.key} className="flex items-center gap-3 rounded-lg border border-black/[0.06] px-3 py-2 dark:border-white/10">
                <span className="flex flex-col">
                  <button type="button" aria-label="↑" disabled={i === 0} onClick={() => set({ home: move(b.home, i, i - 1) })} className="px-1 text-xs disabled:opacity-25">▲</button>
                  <button type="button" aria-label="↓" disabled={i === b.home.length - 1} onClick={() => set({ home: move(b.home, i, i + 1) })} className="px-1 text-xs disabled:opacity-25">▼</button>
                </span>
                <span className="min-w-0 flex-1 text-sm">{APP_HOME_LABEL[h.key][L]}</span>
                <button type="button" role="switch" aria-checked={h.on} aria-label={APP_HOME_LABEL[h.key][L]} onClick={() => set({ home: b.home.map((y) => (y.key === h.key ? { ...y, on: !y.on } : y)) })} className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors", h.on ? "bg-[#B08D57]" : "bg-black/15 dark:bg-white/20")}>
                  <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", h.on ? "left-[22px]" : "left-0.5")} />
                </button>
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => set({ home: APP_HOME_DEFAULT.map((x) => ({ ...x })) })} className={cn(btnGhost, "mt-4")}>{t.reset}</button>
        </Card>

        <Card title={SITE_T[L].title}>
          <p className="mb-4 text-xs text-black/55 dark:text-white/55">{SITE_T[L].help}</p>
          <div className="grid gap-2 sm:grid-cols-3">
            {(["profile", "home", "link"] as const).map((k) => (
              <label key={k} className="flex min-w-0 items-center gap-2 text-sm"><input type="checkbox" checked={b.site[k]} onChange={(e) => set({ site: { ...b.site, [k]: e.target.checked } })} className="h-4 w-4 shrink-0 accent-[#B08D57]" /><span className="min-w-0 break-words">{SITE_T[L][k]}</span></label>
            ))}
          </div>
          <div className="mt-4 space-y-4">
            {l3(SITE_T[L].label, b.site.label, (v) => set({ site: { ...b.site, label: v } }))}
            {l3(SITE_T[L].big, b.site.title, (v) => set({ site: { ...b.site, title: v } }))}
            <div>
              <span className={labelClass}>{SITE_T[L].text}</span>
              <div className="grid gap-2 sm:grid-cols-3">
                {LANGS.map((l) => <textarea key={l} rows={2} maxLength={200} value={b.site.text[l]} placeholder={`${l.toUpperCase()} · ${t.empty}`} onChange={(e) => set({ site: { ...b.site, text: { ...b.site.text, [l]: e.target.value } } })} className={inputClass + " h-auto py-2"} />)}
              </div>
            </div>
            <label className="block"><span className={labelClass}>{SITE_T[L].url}</span><input value={b.site.url} placeholder="https://houseofvenus.pl" onChange={(e) => set({ site: { ...b.site, url: e.target.value.trim() } })} className={inputClass} /></label>
            <label className="block"><span className={labelClass}>{SITE_T[L].img}</span><input value={b.site.img} placeholder="https://… / /…" onChange={(e) => set({ site: { ...b.site, img: e.target.value.trim() } })} className={inputClass} /></label>
          </div>
          <button type="button" onClick={() => set({ site: { ...APP_SITE_DEFAULT, label: { ...APP_SITE_DEFAULT.label }, title: { ...APP_SITE_DEFAULT.title }, text: { ...APP_SITE_DEFAULT.text } } })} className={cn(btnGhost, "mt-4")}>{t.reset}</button>
        </Card>

        <div className={cn("flex flex-wrap justify-end gap-3", inApp && "sticky bottom-[calc(6.5rem+env(safe-area-inset-bottom))] z-30 rounded-xl border border-white/10 bg-[color:var(--app-panel)]/90 p-3 backdrop-blur")}>
          <button type="button" disabled={pending} onClick={() => { if (window.confirm(t.confirmReset)) { setB(APP_BRAND_DEFAULT); save(APP_BRAND_DEFAULT); } }} className={btnGhost}>{t.reset}</button>
          <button type="button" disabled={pending} onClick={() => save(b)} className={btnPrimary}>{t.save}</button>
        </div>
      </div>

      {!inApp && (
        <div className="2xl:sticky 2xl:top-[calc(var(--admin-top,0px)+1.5rem)] 2xl:self-start">
          <DevicePreview src={`/${locale}/hovapp`} title={t.preview} locale={locale} initial="phone" reloadKey={reload} maxHeight={760} note={t.previewNote} />
        </div>
      )}
    </div>
  );
}

function TabRow({ x, i, n, t, L, up, look, onChange, onMove }: { x: AppTab; i: number; n: number; t: (typeof T)["en"]; L: Loc; up: { upload: string; uploading: string; help: string }; look: string; onChange: (p: Partial<AppTab>) => void; onMove: (d: number) => void }) {
  return (
    <li className="rounded-lg border border-black/[0.06] p-3 dark:border-white/10">
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex flex-col">
          <button type="button" aria-label="↑" disabled={i === 0} onClick={() => onMove(-1)} className="px-1 text-xs disabled:opacity-25">▲</button>
          <button type="button" aria-label="↓" disabled={i === n - 1} onClick={() => onMove(1)} className="px-1 text-xs disabled:opacity-25">▼</button>
        </span>
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-black/10 dark:border-white/15">
          {x.img ? <img src={x.img} alt="" className="h-6 w-6 object-contain" /> : x.icon ? <Icon name={x.icon as IconName} className="h-5 w-5" /> : look === "house" ? <Icon name={APP_TAB_ICON[x.key] as IconName} className="h-5 w-5" /> : <TabIcon set={look as TabSet} name={appTabName(look, x.key)} className="h-5 w-5" />}
        </span>
        <span className="min-w-0 flex-1 text-sm font-medium">{x.label[L] || tabKeyLabel[x.key]![L]}</span>
        <label className="flex items-center gap-2 text-xs">
          <input type="checkbox" checked={x.on} disabled={x.key === "me"} onChange={(e) => onChange({ on: e.target.checked })} className="h-4 w-4 accent-[#B08D57]" /> {t.visible}
        </label>
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        {LANGS.map((l) => (
          <OwnInput key={l} value={x.label[l]} maxLength={18} base={tabKeyLabel[x.key]![l]} label={`${tabKeyLabel[x.key]![l]} · ${l.toUpperCase()}`} onChange={(y) => onChange({ label: { ...x.label, [l]: y } })} />
        ))}
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-[minmax(0,14rem)_1fr] sm:items-start">
        <label className="block">
          <span className={labelClass}>{t.iconPick}</span>
          <select value={x.icon} onChange={(e) => onChange({ icon: e.target.value })} className={inputClass}>
            <option value="">{t.iconDefault}</option>
            {ICON_CHOICES.map((k) => <option key={k} value={k}>{k}</option>)}
          </select>
        </label>
        <ImageUploader value={x.img ? [x.img] : []} onChange={(v) => onChange({ img: v[v.length - 1] ?? "" })} folder="hovapp" max={1} labels={up} />
      </div>
    </li>
  );
}

/** A small phone that shows the skin: its header, a card in its font and its bottom menu. */
function DesignCard({ k, on, onPick, locale, skin }: { k: AppDesign; on: boolean; onPick: () => void; locale: Loc; skin: string }) {
  const d = DESIGNS[k];
  const w = SKIN_SWATCH[d.skin] ?? SKIN_SWATCH[skin as keyof typeof SKIN_SWATCH] ?? SKIN_SWATCH.cobalt;
  const r = d.radius;
  const disp = FONT_CSS[d.display], body = FONT_CSS[d.body];
  return (
    <button type="button" onClick={onPick} className={cn("group overflow-hidden rounded-xl border-2 text-left transition", on ? "border-[#B08D57] shadow-[0_12px_30px_-14px_rgba(176,141,87,.8)]" : "border-transparent hover:border-black/20 dark:hover:border-white/25")}>
      <span className="relative block aspect-[9/13] overflow-hidden" style={{ background: `radial-gradient(120% 70% at 50% -10%, ${w.halo}, ${w.bg} 62%)`, color: "#EDE6DA" } as CSSProperties}>
        {d.bg === "stars" && <span aria-hidden className="absolute inset-0 opacity-70" style={{ backgroundImage: "radial-gradient(1px 1px at 20% 30%, #fff, transparent), radial-gradient(1px 1px at 70% 20%, #fff, transparent), radial-gradient(1px 1px at 40% 70%, #fff, transparent), radial-gradient(1px 1px at 85% 60%, #fff, transparent), radial-gradient(1px 1px at 55% 45%, #fff, transparent)" }} />}
        {d.bg === "aurora" && <span aria-hidden className="absolute -inset-4 opacity-70 blur-xl" style={{ background: `radial-gradient(40% 30% at 25% 35%, ${w.accent}, transparent 70%), radial-gradient(40% 30% at 75% 25%, ${w.halo}, transparent 70%)` }} />}
        {d.bg === "velvet" && <span aria-hidden className="absolute inset-0" style={{ background: "repeating-linear-gradient(90deg, rgba(0,0,0,.3) 0 6%, rgba(255,255,255,.05) 9%, rgba(0,0,0,.25) 14%)" }} />}
        {d.bg === "mesh" && <span aria-hidden className="absolute inset-0" style={{ background: `radial-gradient(60% 40% at 10% 10%, ${w.halo}, transparent 70%), radial-gradient(55% 40% at 95% 30%, ${w.accent}55, transparent 70%), radial-gradient(70% 45% at 40% 100%, ${w.halo}aa, transparent 70%)` }} />}
        {isTexture(d.bg) && <span aria-hidden className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${texUrl(d.bg, "dark")})`, opacity: 0.9 }} />}
        {d.bg === "grain" && <span aria-hidden className="absolute inset-0 opacity-20" style={{ backgroundImage: "radial-gradient(rgba(255,255,255,.4) 1px, transparent 1px)", backgroundSize: "3px 3px" }} />}
        <span className={cn("absolute inset-x-0 top-0 flex h-8 items-center gap-1.5 px-2.5", d.header === "solid" && "bg-black/40", d.header === "center" && "justify-center")}>
          <span className="h-4 w-4 rounded-[5px]" style={{ background: `radial-gradient(circle at 30% 25%, #fff, ${w.accent} 55%, ${w.halo})` }} />
          <span className="text-[9px] tracking-[0.08em]" style={{ fontFamily: disp }}>HOV · APP</span>
        </span>
        <span className={cn("absolute inset-x-2.5 top-11 block border p-2", d.mat === "glass" ? "border-white/30 bg-white/[0.14] shadow-[inset_0_1px_0_rgba(255,255,255,.35)] backdrop-blur-md" : d.mat === "pro" ? "border-white/[0.08] bg-black/35" : "border-white/15 bg-white/[0.06]")} style={{ borderRadius: `${0.9 * r}rem` }}>
          <span className="block text-[7px] tracking-[0.2em] uppercase" style={{ color: w.accent, fontFamily: body }}>Venus</span>
          <span className="mt-0.5 block text-[15px] leading-[1.05]" style={{ fontFamily: disp }}>Venus in Libra</span>
          <span className="mt-1 block h-1 w-3/4 rounded bg-white/20" />
          <span className="mt-1 block h-1 w-1/2 rounded bg-white/15" />
        </span>
        <span className="absolute inset-x-2.5 top-[6.6rem] grid grid-cols-2 gap-1.5">
          {[0, 1].map((i) => <span key={i} className={cn("h-9 border", d.mat === "glass" ? "border-white/25 bg-white/[0.12] backdrop-blur-md" : d.mat === "pro" ? "border-white/[0.08] bg-black/35" : "border-white/10 bg-white/[0.05]")} style={{ borderRadius: `${0.6 * r}rem` }} />)}
        </span>
        <Dock kind={d.dock} accent={w.accent} r={r} />
      </span>
      <span className="block p-2.5">
        <span className="block text-sm font-medium" style={{ fontFamily: disp }}>{d.name[locale]}</span>
        <span className="mt-0.5 block text-[11px] leading-snug text-black/55 dark:text-white/55">{d.desc[locale]}</span>
      </span>
    </button>
  );
}

function Dock({ kind, accent, r }: { kind: string; accent: string; r: number }) {
  const dots = Array.from({ length: 5 }, (_, i) => i);
  if (kind === "bar") return <span className="absolute inset-x-0 bottom-0 flex h-7 items-center justify-around border-t border-white/15 bg-black/50">{dots.map((i) => <span key={i} className="h-2 w-2 rounded-full" style={{ background: i === 0 ? accent : "rgba(255,255,255,.4)" }} />)}</span>;
  if (kind === "float") return <span className="absolute bottom-2 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full border border-white/15 bg-black/50 p-1">{dots.map((i) => <span key={i} className={i === 0 ? "h-3 w-6 rounded-full" : "h-3 w-3 rounded-full"} style={{ background: i === 0 ? accent : "rgba(255,255,255,.3)" }} />)}</span>;
  if (kind === "orbit") return <span className="absolute inset-x-2 bottom-1.5 flex h-6 items-end justify-around rounded-lg border border-white/15 bg-black/50 pb-1">{dots.map((i) => <span key={i} className={i === 2 ? "-mt-3 h-5 w-5 rounded-full" : "h-2 w-2 rounded-full"} style={{ background: i === 2 ? accent : "rgba(255,255,255,.4)" }} />)}</span>;
  return <span className={cn("absolute inset-x-2 bottom-1.5 flex h-6 items-center justify-around border bg-black/50", kind === "glass" ? "border-[#C9A46A]/60" : "border-white/15")} style={{ borderRadius: `${0.8 * r}rem` }}>{dots.map((i) => <span key={i} className="h-2 w-2 rounded-full" style={{ background: i === 0 ? accent : "rgba(255,255,255,.4)" }} />)}</span>;
}
