"use client";
import { NumInput } from "@/components/ui/NumInput";
import { useEffect, useMemo, useRef, useState } from "react";
import { DevicePreview } from "./DevicePreview";
import { setSetting } from "@/lib/save-setting";
import { cn } from "@/lib/cn";
import { HEADER_DEFAULT, HEADER_FONTS, HEADER_ORIGINAL, HEADER_SKINS, headerCss, headerFontsHref, normalizeHeader, type HeaderStyle, type ItemStyle } from "@/lib/header-style";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card, inputClass } from "./ui";
import { uploadMedia } from "@/lib/files/upload";

type Lg = "pl" | "en" | "it";
const T = {
  it: {
    skins: "Stili pronti", skinsLead: "Un tocco cambia l'aspetto; poi puoi ritoccare ogni valore qui sotto.", layout: "Disposizione", desk: "Computer", tablet: "Tablet", phone: "Telefono",
    lay: { auto: "Automatica (come prima)", "logo-left": "Logo a sinistra, menu accanto", "logo-center": "Menu a sinistra, logo al centro", "menu-right": "Logo a sinistra, menu a destra", "logo-right": "Logo a destra", stacked: "Logo sopra, menu sotto (rivista)" },
    logoL: "Logo a sinistra", logoC: "Logo al centro", box: "Spazi e larghezza", maxW: "Larghezza massima (0 = tutto lo schermo)", padX: "Margine a sinistra e a destra", padXM: "Margine sul telefono", height: "Altezza (0 = automatica)",
    bg: "Sfondo", bgs: { ivory: "Avorio velato", solid: "Pieno", glass: "Vetro", noir: "Nero", plum: "Prugna" }, border: "Linea sotto", shadow: "Ombra quando scorri", shrink: "Logo più piccolo quando scorri",
    menu: "Voci del menu", font: "Carattere", size: "Grandezza", weight: "Spessore", tracking: "Spaziatura lettere", gap: "Distanza tra le voci", upper: "MAIUSCOLO", italic: "Corsivo", color: "Colore (vuoto = del tema)", hoverColor: "Colore al passaggio",
    hover: "Effetto al passaggio", hovers: { fade: "Sfuma", underline: "Linea da sinistra", grow: "Linea dal centro", gold: "Oro", lift: "Si alza", none: "Nessuno" },
    enter: "Animazione all'apertura", enters: { none: "Nessuna", fade: "Dissolvenza", drop: "Cade dall'alto", stagger: "Una dopo l'altra" },
    drop: "Menu a tendina", dropW: "Larghezza di una colonna", dropS: "Grandezza testo", dropI: "Icone nelle voci",
    logo: "Logo", logoH: "Altezza", logoLight: "Logo per tema chiaro", logoDark: "Logo per tema scuro e sfondi scuri", upload: "Carica", remove: "Togli (torna al logo originale)", logoHover: "Effetto sul logo", logoHovers: { fade: "Sfuma", glow: "Bagliore oro", tilt: "Si inclina", none: "Nessuno" },
    right: "Parte destra", aSize: "Grandezza testi", aGap: "Distanza tra gli elementi (computer)", aGapM: "Spazio tra le icone (telefono)", iconM: "Grandezza icone (telefono)", clearM: "Spazio libero accanto al logo (telefono)", avM: "Grandezza cerchio profilo (telefono)", spreadM: "Distribuisci le icone fino al bordo (telefono)", gGapM: "Spazio tra le icone senza accesso (telefono)", sLoc: "Lingue", sCur: "Valute", sTheme: "Pulsante tema",
    items: "Ogni singola voce", itemsLead: "Cambia solo la voce scelta; vuoto = come le altre.", hide: "Nascondi", same: "come le altre",
    preview: "Anteprima dal vivo", save: "Salva", saved: "Salvato", reset: "Torna all'originale", resetAsk: "Tocca ancora per confermare", def: "Stile predefinito", unsaved: "Modifiche non salvate",
  },
  en: {
    skins: "Ready-made looks", skinsLead: "One tap changes the look; then fine-tune every value below.", layout: "Layout", desk: "Desktop", tablet: "Tablet", phone: "Phone",
    lay: { auto: "Automatic (as before)", "logo-left": "Logo left, menu beside it", "logo-center": "Menu left, logo centred", "menu-right": "Logo left, menu right", "logo-right": "Logo right", stacked: "Logo on top, menu below (magazine)" },
    logoL: "Logo left", logoC: "Logo centred", box: "Spacing and width", maxW: "Maximum width (0 = full screen)", padX: "Left and right margin", padXM: "Margin on phones", height: "Height (0 = automatic)",
    bg: "Background", bgs: { ivory: "Veiled ivory", solid: "Solid", glass: "Glass", noir: "Black", plum: "Plum" }, border: "Line below", shadow: "Shadow when scrolling", shrink: "Smaller logo when scrolling",
    menu: "Menu entries", font: "Typeface", size: "Size", weight: "Weight", tracking: "Letter spacing", gap: "Space between entries", upper: "UPPER CASE", italic: "Italic", color: "Colour (empty = theme)", hoverColor: "Hover colour",
    hover: "Hover effect", hovers: { fade: "Fade", underline: "Line from the left", grow: "Line from the centre", gold: "Gold", lift: "Lift", none: "None" },
    enter: "Opening animation", enters: { none: "None", fade: "Fade in", drop: "Drop from above", stagger: "One after another" },
    drop: "Drop-down menu", dropW: "Width of a column", dropS: "Text size", dropI: "Icons in entries",
    logo: "Logo", logoH: "Height", logoLight: "Logo for the light theme", logoDark: "Logo for the dark theme and dark backgrounds", upload: "Upload", remove: "Remove (back to the original logo)", logoHover: "Logo effect", logoHovers: { fade: "Fade", glow: "Gold glow", tilt: "Tilt", none: "None" },
    right: "Right side", aSize: "Text size", aGap: "Space between items (desktop)", aGapM: "Space between icons (phone)", iconM: "Icon size (phone)", clearM: "Free space beside the logo (phone)", avM: "Profile circle size (phone)", spreadM: "Spread the icons to the edge (phone)", gGapM: "Space between the icons when signed out (phone)", sLoc: "Languages", sCur: "Currencies", sTheme: "Theme button",
    items: "Each single entry", itemsLead: "Changes only that entry; empty = like the others.", hide: "Hide", same: "like the others",
    preview: "Live preview", save: "Save", saved: "Saved", reset: "Back to the original", resetAsk: "Tap again to confirm", def: "Default look", unsaved: "Unsaved changes",
  },
  pl: {
    skins: "Gotowe style", skinsLead: "Jedno dotknięcie zmienia wygląd; potem dopracuj każdą wartość poniżej.", layout: "Układ", desk: "Komputer", tablet: "Tablet", phone: "Telefon",
    lay: { auto: "Automatyczny (jak dawniej)", "logo-left": "Logo po lewej, menu obok", "logo-center": "Menu po lewej, logo w środku", "menu-right": "Logo po lewej, menu po prawej", "logo-right": "Logo po prawej", stacked: "Logo u góry, menu pod nim (magazyn)" },
    logoL: "Logo po lewej", logoC: "Logo w środku", box: "Odstępy i szerokość", maxW: "Maksymalna szerokość (0 = cały ekran)", padX: "Margines z lewej i prawej", padXM: "Margines na telefonie", height: "Wysokość (0 = automatyczna)",
    bg: "Tło", bgs: { ivory: "Mleczna kość słoniowa", solid: "Pełne", glass: "Szkło", noir: "Czarne", plum: "Śliwka" }, border: "Linia pod spodem", shadow: "Cień przy przewijaniu", shrink: "Mniejsze logo przy przewijaniu",
    menu: "Pozycje menu", font: "Krój pisma", size: "Rozmiar", weight: "Grubość", tracking: "Odstęp liter", gap: "Odstęp między pozycjami", upper: "WERSALIKI", italic: "Kursywa", color: "Kolor (puste = motyw)", hoverColor: "Kolor po najechaniu",
    hover: "Efekt po najechaniu", hovers: { fade: "Przygaszenie", underline: "Linia od lewej", grow: "Linia od środka", gold: "Złoto", lift: "Uniesienie", none: "Brak" },
    enter: "Animacja przy otwarciu", enters: { none: "Brak", fade: "Pojawienie", drop: "Spada z góry", stagger: "Jedna po drugiej" },
    drop: "Menu rozwijane", dropW: "Szerokość kolumny", dropS: "Rozmiar tekstu", dropI: "Ikony w pozycjach",
    logo: "Logo", logoH: "Wysokość", logoLight: "Logo dla jasnego motywu", logoDark: "Logo dla ciemnego motywu i ciemnego tła", upload: "Wgraj", remove: "Usuń (wraca oryginalne logo)", logoHover: "Efekt logo", logoHovers: { fade: "Przygaszenie", glow: "Złoty blask", tilt: "Przechylenie", none: "Brak" },
    right: "Prawa strona", aSize: "Rozmiar tekstów", aGap: "Odstęp między elementami (komputer)", aGapM: "Odstęp między ikonami (telefon)", iconM: "Rozmiar ikon (telefon)", clearM: "Wolne miejsce obok logo (telefon)", avM: "Rozmiar kółka profilu (telefon)", spreadM: "Rozłóż ikony do krawędzi (telefon)", gGapM: "Odstęp między ikonami bez logowania (telefon)", sLoc: "Języki", sCur: "Waluty", sTheme: "Przycisk motywu",
    items: "Każda pozycja osobno", itemsLead: "Zmienia tylko tę pozycję; puste = jak pozostałe.", hide: "Ukryj", same: "jak pozostałe",
    preview: "Podgląd na żywo", save: "Zapisz", saved: "Zapisano", reset: "Wróć do oryginału", resetAsk: "Dotknij ponownie, aby potwierdzić", def: "Styl domyślny", unsaved: "Niezapisane zmiany",
  },
} as const;

const chip = (on: boolean) => cn("rounded-full border px-3 py-1.5 text-xs transition", on ? "border-[#7A1E4E] bg-[#7A1E4E] text-white" : "border-black/15 hover:border-black/40 dark:border-white/20");

export function HeaderLookEditor({ initial, items, locale }: { initial: HeaderStyle; items: { href: string; label: string }[]; locale: string }) {
  const t = T[(locale as Lg) in T ? (locale as Lg) : "en"];
  const lg = ((locale as Lg) in T ? locale : "en") as Lg;
  const [s, setS] = useState<HeaderStyle>(initial);
  const [saved, setSaved] = useState(JSON.stringify(initial));
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  const toast = useToast();
  const set = (p: Partial<HeaderStyle>) => setS((x) => ({ ...x, ...p, skin: p.skin ?? "custom" }));
  const css = useMemo(() => headerCss(s), [s]);
  const dirty = JSON.stringify(s) !== saved;

  // Live preview: the same stylesheet the header prints, injected into the iframe.
  const inject = () => {
    const d = frame.current?.contentDocument;
    if (!d?.head) return;
    let st = d.getElementById("hov-hd-css");
    if (!st) { st = d.createElement("style"); st.id = "hov-hd-css"; d.head.appendChild(st); }
    st.textContent = css;
    const href = headerFontsHref(s);
    let ln = d.getElementById("hov-hd-font-preview") as HTMLLinkElement | null;
    if (href) { if (!ln) { ln = d.createElement("link"); ln.id = "hov-hd-font-preview"; ln.rel = "stylesheet"; d.head.appendChild(ln); } ln.href = href; }
  };
  useEffect(inject);

  const save = async () => {
    setBusy(true);
    const v = normalizeHeader(s);
    const r = await setSetting("header_style", v);
    setBusy(false);
    if (!r.ok) return toast(r.error ?? "error", "error");
    setSaved(JSON.stringify(s));
    toast(t.saved, "ok");
  };
  const reset = () => {
    if (!ask) { setAsk(true); setTimeout(() => setAsk(false), 3500); return; }
    setAsk(false);
    setS({ ...HEADER_ORIGINAL });
  };
  const setItem = (href: string, p: Partial<ItemStyle>) => setS((x) => {
    const cur = { ...(x.items[href] ?? {}), ...p };
    for (const k of Object.keys(cur) as (keyof ItemStyle)[]) if (cur[k] === undefined || cur[k] === "" || cur[k] === 0) delete cur[k];
    const all = { ...x.items, [href]: cur };
    if (!Object.keys(cur).length) delete all[href];
    return { ...x, items: all, skin: "custom" };
  });

  const N = ({ k, label, min, max, step = 1, unit = "px" }: { k: keyof HeaderStyle; label: string; min: number; max: number; step?: number; unit?: string }) => (
    <label key={k} className="block text-xs">
      <span className="mb-1 flex justify-between text-black/60 dark:text-white/60"><span>{label}</span><b>{String(s[k])}{unit}</b></span>
      <NumInput type="range" min={min} max={max} step={step} value={Number(s[k])} onChange={(e) => set({ [k]: Number(e.target.value) } as Partial<HeaderStyle>)} className="w-full accent-[#B08D57]" />
    </label>
  );
  const B = ({ k, label }: { k: keyof HeaderStyle; label: string }) => (
    <label key={k} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={Boolean(s[k])} onChange={(e) => set({ [k]: e.target.checked } as Partial<HeaderStyle>)} className="accent-[#B08D57]" />{label}</label>
  );
  const Chips = ({ k, opts }: { k: keyof HeaderStyle; opts: Record<string, string> }) => (
    <div key={k} className="flex flex-wrap gap-2">{Object.entries(opts).map(([v, l]) => <button key={v} type="button" onClick={() => set({ [k]: v } as Partial<HeaderStyle>)} className={chip(String(s[k]) === v)}>{l}</button>)}</div>
  );
  const Colour = ({ k, label }: { k: "color" | "hoverColor"; label: string }) => (
    <label key={k} className="block text-xs">
      <span className="mb-1 block text-black/60 dark:text-white/60">{label}</span>
      <span className="flex items-center gap-2">
        <input type="color" value={/^#[0-9a-f]{6}$/i.test(s[k]) ? s[k] : "#17151a"} onChange={(e) => set({ [k]: e.target.value })} className="h-9 w-12 rounded border border-black/15" />
        <input value={s[k]} onChange={(e) => set({ [k]: e.target.value })} placeholder="—" className={cn(inputClass, "h-9")} />
        {s[k] && <button type="button" onClick={() => set({ [k]: "" })} className="text-xs text-black/50">✕</button>}
      </span>
    </label>
  );

  return (
    <div className="grid gap-6 2xl:grid-cols-[minmax(0,1fr)_560px]">
      <div className="space-y-6">
        <div className="sticky top-[calc(var(--admin-top,0px)+0.5rem)] z-10 flex flex-wrap items-center gap-2 rounded-xl border border-black/10 bg-white/90 p-3 backdrop-blur dark:border-white/10 dark:bg-[#17151A]/90">
          <button type="button" disabled={busy || !dirty} onClick={save} className={btnPrimary}>{t.save}</button>
          {dirty && <span className="text-xs text-[#7A1E4E]">● {t.unsaved}</span>}
          <span className="ml-auto flex gap-2">
            <button type="button" onClick={() => setS({ ...HEADER_DEFAULT })} className={btnGhost}>{t.def}</button>
            <button type="button" onClick={reset} className={cn(btnGhost, ask && "text-red-700")}>↺ {ask ? t.resetAsk : t.reset}</button>
          </span>
        </div>

        <Card title={t.skins}>
          <p className="mb-4 text-xs text-black/55 dark:text-white/55">{t.skinsLead}</p>
          <div className="grid gap-3 sm:grid-cols-3">
            {HEADER_SKINS.map((k) => (
              <button key={k.id} type="button" onClick={() => setS({ ...HEADER_DEFAULT, ...k.set, skin: k.id, logoLight: s.logoLight, logoDark: s.logoDark, items: s.items })} className={cn("rounded-xl border p-3 text-left transition", s.skin === k.id ? "border-[#7A1E4E] ring-2 ring-[#7A1E4E]/20" : "border-black/10 hover:border-black/30 dark:border-white/15")}>
                <span className={cn("mb-2 flex h-9 items-center justify-between rounded-md px-2 text-[9px] tracking-[0.18em] uppercase", k.set.bg === "noir" ? "bg-[#0C0B0D] text-[#EDE6DA]" : k.set.bg === "plum" ? "bg-[#3B1530] text-[#F3E9DD]" : k.set.bg === "glass" ? "bg-gradient-to-r from-[#e9e1d6] to-[#d9cbbb]" : "bg-[#F6F3EE] text-black")} style={{ fontFamily: HEADER_FONTS.find((f) => f.id === (k.set.font ?? HEADER_DEFAULT.font))?.family }}>
                  {k.set.layout === "menu-right" ? <><b className="font-serif text-xs">HoV</b><span>shop · venus</span></> : k.set.layout === "stacked" ? <span className="mx-auto">HoV / shop · venus</span> : <><span>shop · venus</span><b className="font-serif text-xs">HoV</b><span>bag</span></>}
                </span>
                <b className="block text-sm">{k.name[lg]}</b>
                <span className="text-xs text-black/55 dark:text-white/55">{k.note[lg]}</span>
              </button>
            ))}
          </div>
        </Card>

        <Card title={t.layout}>
          <div className="space-y-4">
            <div><p className="mb-2 text-xs text-black/55">{t.desk}</p>{Chips({ k: "layout", opts: t.lay })}</div>
            <div><p className="mb-2 text-xs text-black/55">{t.tablet}</p>{Chips({ k: "tabletLogo", opts: { left: t.logoL, center: t.logoC } })}</div>
            <div><p className="mb-2 text-xs text-black/55">{t.phone}</p>{Chips({ k: "mobileLogo", opts: { center: t.logoC, left: t.logoL } })}</div>
          </div>
        </Card>

        <Card title={t.box}>
          <div className="grid gap-5 sm:grid-cols-2">
            {N({ k: "maxWidth", label: t.maxW, min: 0, max: 2400, step: 20 })}
            {N({ k: "padX", label: t.padX, min: 0, max: 120 })}
            {N({ k: "padXMobile", label: t.padXM, min: 0, max: 40 })}
            {N({ k: "height", label: t.height, min: 0, max: 140 })}
          </div>
          <div className="mt-5"><p className="mb-2 text-xs text-black/55">{t.bg}</p>{Chips({ k: "bg", opts: t.bgs })}</div>
          <div className="mt-4 flex flex-wrap gap-5">{B({ k: "border", label: t.border })}{B({ k: "shadowOnScroll", label: t.shadow })}{B({ k: "shrinkOnScroll", label: t.shrink })}</div>
        </Card>

        <Card title={t.menu}>
          <p className="mb-2 text-xs text-black/55">{t.font}</p>
          <div className="mb-5 grid gap-2 sm:grid-cols-3">
            {HEADER_FONTS.map((f) => (
              <button key={f.id} type="button" onClick={() => set({ font: f.id })} className={cn("rounded-lg border px-3 py-2 text-left", s.font === f.id ? "border-[#7A1E4E] bg-[#7A1E4E]/5" : "border-black/10 dark:border-white/15")}>
                <span className="block text-[13px] tracking-[0.16em] uppercase" style={{ fontFamily: f.family }}>Shop · Venus</span>
                <span className="text-[11px] text-black/50">{f.name}</span>
              </button>
            ))}
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            {N({ k: "size", label: t.size, min: 7, max: 24, step: 0.5 })}
            {N({ k: "weight", label: t.weight, min: 100, max: 900, step: 100, unit: "" })}
            {N({ k: "tracking", label: t.tracking, min: -0.05, max: 0.6, step: 0.01, unit: "em" })}
            {N({ k: "gap", label: t.gap, min: 6, max: 80 })}
            {Colour({ k: "color", label: t.color })}
            {Colour({ k: "hoverColor", label: t.hoverColor })}
          </div>
          <div className="mt-4 flex flex-wrap gap-5">{B({ k: "upper", label: t.upper })}{B({ k: "italic", label: t.italic })}</div>
          <div className="mt-5"><p className="mb-2 text-xs text-black/55">{t.hover}</p>{Chips({ k: "hover", opts: t.hovers })}</div>
          <div className="mt-5"><p className="mb-2 text-xs text-black/55">{t.enter}</p>{Chips({ k: "enter", opts: t.enters })}</div>
        </Card>

        <Card title={t.drop}>
          <div className="grid gap-5 sm:grid-cols-2">{N({ k: "dropWidth", label: t.dropW, min: 300, max: 420 })}{N({ k: "dropSize", label: t.dropS, min: 8, max: 18, step: 0.5 })}</div>
          <div className="mt-4">{B({ k: "dropIcons", label: t.dropI })}</div>
        </Card>

        <Card title={t.logo}>
          <div className="grid gap-5 sm:grid-cols-3">
            {N({ k: "logoH", label: `${t.logoH} · ${t.desk}`, min: 16, max: 90 })}
            {N({ k: "logoHTablet", label: `${t.logoH} · ${t.tablet}`, min: 16, max: 80 })}
            {N({ k: "logoHMobile", label: `${t.logoH} · ${t.phone}`, min: 14, max: 60 })}
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <LogoField label={t.logoLight} value={s.logoLight} onChange={(v) => set({ logoLight: v })} t={t} dark={false} />
            <LogoField label={t.logoDark} value={s.logoDark} onChange={(v) => set({ logoDark: v })} t={t} dark />
          </div>
          <div className="mt-5"><p className="mb-2 text-xs text-black/55">{t.logoHover}</p>{Chips({ k: "logoHover", opts: t.logoHovers })}</div>
        </Card>

        <Card title={t.right}>
          <div className="grid gap-5 sm:grid-cols-2">{N({ k: "actionsSize", label: t.aSize, min: 8, max: 16, step: 0.5 })}{N({ k: "actionsGap", label: t.aGap, min: 0, max: 48 })}{N({ k: "actionsGapMobile", label: t.aGapM, min: 0, max: 24 })}{N({ k: "iconMobile", label: t.iconM, min: 22, max: 40 })}{N({ k: "logoClearMobile", label: t.clearM, min: 0, max: 60 })}{N({ k: "avatarMobile", label: t.avM, min: 24, max: 44 })}{N({ k: "guestGapMobile", label: t.gGapM, min: 0, max: 60 })}</div>
          <div className="mt-4">{B({ k: "spreadMobile", label: t.spreadM })}</div>
          <div className="mt-4 flex flex-wrap gap-5">{B({ k: "showLocale", label: t.sLoc })}{B({ k: "showCurrency", label: t.sCur })}{B({ k: "showTheme", label: t.sTheme })}</div>
        </Card>

        <Card title={t.items}>
          <p className="mb-4 text-xs text-black/55">{t.itemsLead}</p>
          <div className="space-y-3">
            {items.map((it) => {
              const o = s.items[it.href] ?? {};
              return (
                <div key={it.href} className="grid items-center gap-2 rounded-lg border border-black/10 p-3 sm:grid-cols-[1fr_repeat(5,auto)] dark:border-white/10">
                  <b className="text-sm">{it.label} <span className="font-mono text-[11px] font-normal text-black/40">{it.href}</span></b>
                  <select value={o.font ?? ""} onChange={(e) => setItem(it.href, { font: e.target.value || undefined })} className={cn(inputClass, "h-9 w-40")}>
                    <option value="">{t.font}: {t.same}</option>
                    {HEADER_FONTS.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                  </select>
                  <NumInput type="number" min={7} max={30} step={0.5} placeholder={t.size} value={o.size ?? ""} onChange={(e) => setItem(it.href, { size: Number(e.target.value) || undefined })} className={cn(inputClass, "h-9 w-20")} />
                  <select value={o.weight ?? ""} onChange={(e) => setItem(it.href, { weight: Number(e.target.value) || undefined })} className={cn(inputClass, "h-9 w-24")}>
                    <option value="">{t.weight}</option>
                    {[300, 400, 500, 600, 700, 800].map((w) => <option key={w} value={w}>{w}</option>)}
                  </select>
                  <input type="color" value={o.color && /^#[0-9a-f]{6}$/i.test(o.color) ? o.color : "#17151a"} onChange={(e) => setItem(it.href, { color: e.target.value })} title={t.color} className="h-9 w-10 rounded border border-black/15" />
                  <span className="flex items-center gap-3 text-xs">
                    <label className="flex items-center gap-1"><input type="checkbox" checked={o.italic ?? false} onChange={(e) => setItem(it.href, { italic: e.target.checked || undefined })} className="accent-[#B08D57]" />{t.italic}</label>
                    <label className="flex items-center gap-1"><input type="checkbox" checked={o.hide ?? false} onChange={(e) => setItem(it.href, { hide: e.target.checked || undefined })} className="accent-[#B08D57]" />{t.hide}</label>
                    {Object.keys(o).length > 0 && <button type="button" onClick={() => setS((x) => { const a = { ...x.items }; delete a[it.href]; return { ...x, items: a }; })} className="text-black/50">↺</button>}
                  </span>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      <aside className="2xl:sticky 2xl:top-[calc(var(--admin-top,0px)+1.5rem)] 2xl:self-start">
        <DevicePreview src={`/${locale}`} title={t.preview} locale={locale} initial="desktop" frameRef={frame} onLoad={inject} crop={520} maxHeight={560} />
      </aside>
    </div>
  );
}

function LogoField({ label, value, onChange, t, dark }: { label: string; value: string; onChange: (v: string) => void; t: { upload: string; remove: string }; dark: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const up = async (f?: File) => {
    if (!f) return;
    if (f.size > 1024 * 1024) return toast(`${f.name}: > 1 MB`, "error");
    setBusy(true);
    const sb = supabaseBrowser();
    const ext = (f.name.split(".").pop() ?? "png").toLowerCase().replace(/[^a-z0-9]/g, "") || "png";
    const path = `icons/logo-${crypto.randomUUID()}.${ext}`;
    const up = await uploadMedia(path, f);
    setBusy(false);
    if (!up.ok) return toast(up.error, "error");
    onChange(up.url);
  };
  return (
    <div className="rounded-lg border border-black/10 p-3 dark:border-white/10">
      <p className="mb-2 text-xs text-black/60">{label}</p>
      <div className={cn("mb-3 flex h-16 items-center justify-center rounded-md", dark ? "bg-[#0C0B0D]" : "bg-[#F6F3EE]")}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {value ? <img src={value} alt="" className="max-h-12 max-w-[80%]" /> : <span className={cn("font-serif text-sm", dark ? "text-[#EDE6DA]" : "text-black")}>HOUSE OF VENUS</span>}
      </div>
      <input ref={input} type="file" accept="image/svg+xml,image/png,image/webp" hidden onChange={(e) => up(e.target.files?.[0])} />
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={busy} onClick={() => input.current?.click()} className={btnGhost}>↑ {t.upload}</button>
        {value && <button type="button" onClick={() => onChange("")} className="text-xs text-black/55 underline">{t.remove}</button>}
      </div>
    </div>
  );
}
