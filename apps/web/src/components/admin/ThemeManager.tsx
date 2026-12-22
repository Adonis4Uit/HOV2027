"use client";
import { useLocale } from "next-intl";
import { useState, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { setSetting } from "@/lib/save-setting";
import { cn } from "@/lib/cn";
import { CURSOR_FX, FX_DEFAULT, NAV_FX, POINTER_FX, SKY_FX, SKINS, THEME_TOKENS, themePalettes, themeTexture, type Palette, type SiteFx, type SiteTheme, type ThemeToken } from "@/lib/site-themes";
import { TEX_NAME, TEXTURES, texUrl, type TextureId } from "@/lib/textures";
import { TAB_KEYS, TabIcon, type TabSet } from "@/components/icons/TabIcons";
import { useToast } from "./Toaster";
import { ImageUploader } from "./ImageUploader";
import { OpeningEditor } from "./OpeningEditor";
import { SITE_OPENING_DEFAULT } from "@/lib/opening";
import { btnGhost, btnPrimary, Card } from "./ui";

const L = {
  it: { skins: "Skin", custom: "Colori personalizzati", light: "Modo chiaro", dark: "Modo scuro", mode: "Modo predefinito per chi arriva", save: "Salva il tema", reset: "Togli le personalizzazioni", saved: "Tema salvato", note: "I colori personalizzati vincono sulla skin. Le parti con colori fissi (fotografie, hero scure) restano come sono.",
    tokens: { bg: "Sfondo", surface: "Superficie", ink: "Testo", muted: "Testo secondario", hairline: "Linee", gold: "Accento (oro)", plum: "Secondo accento", celeste: "Celeste", rose: "Rosa" } },
  en: { skins: "Skins", custom: "Custom colours", light: "Light mode", dark: "Dark mode", mode: "Default mode for new visitors", save: "Save the theme", reset: "Remove the customisations", saved: "Theme saved", note: "Custom colours win over the skin. Parts with fixed colours (photographs, dark heroes) stay as they are.",
    tokens: { bg: "Background", surface: "Surface", ink: "Text", muted: "Secondary text", hairline: "Lines", gold: "Accent (gold)", plum: "Second accent", celeste: "Celeste", rose: "Rose" } },
  pl: { skins: "Skórki", custom: "Własne kolory", light: "Tryb jasny", dark: "Tryb ciemny", mode: "Domyślny tryb dla nowych odwiedzających", save: "Zapisz motyw", reset: "Usuń zmiany", saved: "Motyw zapisany", note: "Własne kolory wygrywają ze skórką. Części o stałych kolorach (zdjęcia, ciemne nagłówki) zostają bez zmian.",
    tokens: { bg: "Tło", surface: "Powierzchnia", ink: "Tekst", muted: "Tekst drugorzędny", hairline: "Linie", gold: "Akcent (złoto)", plum: "Drugi akcent", celeste: "Błękit", rose: "Róż" } },
};

const FX = {
  it: { title: "Effetti", lead: "Come cambiano le pagine e cosa succede passando il mouse sulle schede. Il predefinito è l'aspetto di partenza.", nav: "Passaggio tra le pagine", cursor: "Scintille sulle schede (solo mouse)", save: "Salva gli effetti", reset: "Torna all'originale", def: "predefinito",
    navs: { orb: ["Sfera di Venere", "Il velo con la sfera dorata (com'era)"], curtain: ["Sipario di velluto", "Due tende bordeaux si chiudono e si riaprono"], stars: ["Pioggia di stelle", "Stelle che si aprono dal simbolo di Venere"], none: ["Nessuno", "Solo la linea dorata in alto"] },
    pointer: "Puntatore del mouse (solo computer)", sky: "Sfondo animato del cielo", opening: "Apertura del sito e web app installata", curtainTitle: "Sipario: colore, simbolo e logo", curtainColor: "Colore del velluto", curtainMark: "Simbolo al centro", curtainLogo: "Logo al posto del simbolo (facoltativo)", upload: "Carica il logo", uploading: "Carico…",
    pointers: { default: ["Normale", "La freccia del sistema (com'era)"], planet: ["Pianeta", "Un pianeta con l'anello"], star: ["Stella", "Una stella dorata"], venus: ["Venere", "Il simbolo ♀"], moon: ["Luna", "Una falce di luna"] },
    skies: { off: ["Spento", "Nessuno sfondo (com'era)"], stars: ["Stelle", "Stelle che brillano piano dietro le pagine"], today: ["Il cielo di oggi", "Stelle e i pianeti dove sono davvero oggi"] },
    cursors: { off: ["Spente", "Nessuna scintilla (com'era)"], stars: ["Stelle", "Piccole stelle dorate"], hearts: ["Cuori", "Cuori e stelle"] } },
  en: { title: "Effects", lead: "How pages change and what happens when the mouse moves over cards. The default is the original look.", nav: "Page change", cursor: "Sparkles on cards (mouse only)", save: "Save the effects", reset: "Back to the original", def: "default",
    navs: { orb: ["Venus orb", "The veil with the golden orb (as before)"], curtain: ["Velvet curtain", "Two bordeaux curtains close and open again"], stars: ["Star shower", "Stars bursting from the Venus sign"], none: ["None", "Only the golden line at the top"] },
    pointer: "Mouse pointer (computers only)", sky: "Animated sky background", opening: "Site opening and installed web app", curtainTitle: "Curtain: colour, symbol and logo", curtainColor: "Velvet colour", curtainMark: "Symbol in the middle", curtainLogo: "Logo instead of the symbol (optional)", upload: "Upload the logo", uploading: "Uploading…",
    pointers: { default: ["Normal", "The system arrow (as before)"], planet: ["Planet", "A ringed planet"], star: ["Star", "A golden star"], venus: ["Venus", "The ♀ sign"], moon: ["Moon", "A crescent moon"] },
    skies: { off: ["Off", "No background (as before)"], stars: ["Stars", "Stars twinkling softly behind the pages"], today: ["Today's sky", "Stars and the planets where they really are today"] },
    cursors: { off: ["Off", "No sparkles (as before)"], stars: ["Stars", "Small golden stars"], hearts: ["Hearts", "Hearts and stars"] } },
  pl: { title: "Efekty", lead: "Jak zmieniają się strony i co dzieje się, gdy mysz przesuwa się nad kartami. Domyślny jest wygląd początkowy.", nav: "Zmiana strony", cursor: "Iskry na kartach (tylko mysz)", save: "Zapisz efekty", reset: "Przywróć oryginał", def: "domyślne",
    navs: { orb: ["Kula Wenus", "Zasłona ze złotą kulą (jak dotąd)"], curtain: ["Aksamitna kurtyna", "Dwie bordowe kotary zasuwają się i rozsuwają"], stars: ["Deszcz gwiazd", "Gwiazdy wychodzące ze znaku Wenus"], none: ["Brak", "Tylko złota linia u góry"] },
    pointer: "Wskaźnik myszy (tylko komputer)", sky: "Animowane tło nieba", opening: "Otwarcie strony i zainstalowana aplikacja", curtainTitle: "Kurtyna: kolor, symbol i logo", curtainColor: "Kolor aksamitu", curtainMark: "Symbol na środku", curtainLogo: "Logo zamiast symbolu (opcjonalnie)", upload: "Wgraj logo", uploading: "Wgrywam…",
    pointers: { default: ["Zwykły", "Strzałka systemu (jak dotąd)"], planet: ["Planeta", "Planeta z pierścieniem"], star: ["Gwiazda", "Złota gwiazda"], venus: ["Wenus", "Znak ♀"], moon: ["Księżyc", "Sierp Księżyca"] },
    skies: { off: ["Wyłączone", "Bez tła (jak dotąd)"], stars: ["Gwiazdy", "Gwiazdy mrugające za stronami"], today: ["Niebo dziś", "Gwiazdy i planety tam, gdzie są dziś"] },
    cursors: { off: ["Wyłączone", "Bez iskier (jak dotąd)"], stars: ["Gwiazdy", "Małe złote gwiazdki"], hearts: ["Serca", "Serca i gwiazdy"] } },
};

const TX = {
  it: { title: "Sfondo della pagina", lead: "Una fotografia ferma dietro le pagine. Si vede dove le sezioni non hanno un colore proprio; la forza regola quanto.", own: "Della skin", none: "Nessuno", k: "Forza", def: "Torna al predefinito", kit: "Usa anche le icone coordinate nel menu in basso", kitOn: "Le icone coordinate sono già in uso", app: "Lo stesso stile per l'app è in HOV APP › Design."  },
  en: { title: "Page background", lead: "A still photograph behind the pages. It shows where sections have no colour of their own; the strength sets how much.", own: "The skin's", none: "None", k: "Strength", def: "Back to the default", kit: "Also use the matching icons in the bottom menu", kitOn: "The matching icons are already in use", app: "The same style for the app is in HOV APP › Design." },
  pl: { title: "Tło strony", lead: "Nieruchome zdjęcie za stronami. Widać je tam, gdzie sekcje nie mają własnego koloru; siła ustala, jak bardzo.", own: "Ze skórki", none: "Brak", k: "Siła", def: "Przywróć domyślne", kit: "Użyj też pasujących ikon w dolnym menu", kitOn: "Pasujące ikony są już w użyciu", app: "Ten sam styl dla aplikacji jest w HOV APP › Wygląd." },
};

function Preview({ p, tex }: { p: Palette; tex?: { url: string; k: number } | null }) {
  return (
    <div className="relative isolate overflow-hidden rounded-lg border" style={{ background: p.bg, color: p.ink, borderColor: p.hairline }}>
      {tex && <span aria-hidden className="absolute inset-0 -z-10 bg-cover bg-center" style={{ backgroundImage: `url(${tex.url})`, opacity: tex.k }} />}
      <div className="flex items-center justify-between border-b px-3 py-2" style={{ borderColor: p.hairline }}>
        <span className="font-display text-sm tracking-wide">VENUS</span>
        <span className="h-2 w-8 rounded-full" style={{ background: p.gold }} />
      </div>
      <div className="space-y-1.5 p-3">
        <p className="text-[9px] tracking-[0.2em] uppercase" style={{ color: p.gold }}>Kicker</p>
        <p className="font-display text-lg leading-none">Dress your Venus</p>
        <p className="text-[10px]" style={{ color: p.muted }}>Vintage 1 of 1 · couture</p>
        <div className="flex gap-1 pt-1">{(["surface", "plum", "celeste", "rose"] as const).map((k) => <span key={k} className="h-4 flex-1 rounded" style={{ background: p[k] }} />)}</div>
      </div>
    </div>
  );
}

export function ThemeManager({ initial, icons = "classic" }: { initial: SiteTheme; icons?: TabSet }) {
  const loc = useLocale();
  const t = L[(loc in L ? loc : "en") as keyof typeof L];
  const f = FX[(loc in FX ? loc : "en") as keyof typeof FX];
  const [theme, setTheme] = useState<SiteTheme>(initial);
  const x = TX[(loc in TX ? loc : "en") as keyof typeof TX];
  const [kit, setKit] = useState(false);
  const [iconsNow, setIconsNow] = useState<TabSet>(icons);
  const mine = SKINS.find((s) => s.id === theme.skin)?.icons;
  const tex = themeTexture(theme);
  const texOf = (id: TextureId | undefined, mode: "light" | "dark", k?: [number, number]) => (id ? { url: texUrl(id, mode), k: k ? k[mode === "light" ? 0 : 1] : 0.7 } : null);
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  const p = themePalettes(theme);
  const fx = theme.fx ?? FX_DEFAULT;
  const setFx = (v: Partial<SiteFx>) => setTheme((x) => ({ ...x, fx: { ...(x.fx ?? FX_DEFAULT), ...v } }));
  const setColour = (mode: "light" | "dark", k: ThemeToken, v: string) => setTheme((x) => ({ ...x, [mode]: { ...x[mode], [k]: v } }));
  const save = (v: SiteTheme) => start(async () => {
    try {
      const r = await setSetting("site_theme", v);
      if (!r.ok) { toast(r.error, "error"); return; }
      if (kit && mine && mine !== iconsNow) {
        const i = await setSetting("bottom_icon_set", mine);
        if (!i.ok) { toast(i.error, "error"); return; }
        setIconsNow(mine);
      }
      setKit(false);
      toast(t.saved); router.refresh();
    } catch { toast("Retry in a moment.", "error"); }
  });
  return (
    <div className="space-y-8">
      <Card title={t.skins}>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {SKINS.map((s) => (
            <button key={s.id} type="button" onClick={() => setTheme({ ...theme, skin: s.id, light: {}, dark: {}, tex: { id: "", k: null } })} className={cn("rounded-xl border p-3 text-left transition", theme.skin === s.id ? "border-[#C6A15B] bg-[#C6A15B]/10 ring-1 ring-[#C6A15B]" : "border-black/10 hover:border-black/30 dark:border-white/10")}>
              <span className="mb-2 block text-sm font-medium">{s.name[loc as "it"] ?? s.name.en}</span>
              <span className="grid grid-cols-2 gap-2"><Preview p={s.light} tex={texOf(s.tex, "light")} /><Preview p={s.dark} tex={texOf(s.tex, "dark")} /></span>
              {s.icons && <span className="mt-2.5 flex justify-between px-1">{TAB_KEYS.map((k) => <TabIcon key={k} set={s.icons!} name={k} className="h-5 w-5" />)}</span>}
            </button>
          ))}
        </div>
        {mine && (
          <div className="mt-5 rounded-xl border border-black/10 p-4 text-sm dark:border-white/10">
            <label className="flex items-center gap-3">
              <input type="checkbox" checked={kit || iconsNow === mine} disabled={iconsNow === mine} onChange={(e) => setKit(e.target.checked)} className="h-4 w-4 shrink-0 accent-[#B08D57]" />
              <span className="min-w-0">{iconsNow === mine ? x.kitOn : x.kit}</span>
            </label>
            <p className="mt-2 text-xs text-black/55 dark:text-white/55">{x.app}</p>
          </div>
        )}
        <div className="mt-5"><button type="button" disabled={pending} className={btnPrimary} onClick={() => save(theme)}>{t.save}</button></div>
      </Card>

      <Card title={x.title}>
        <p className="mb-4 max-w-3xl text-xs text-black/55 dark:text-white/55">{x.lead}</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-7">
          {(["", ...TEXTURES, "none"] as const).map((id) => {
            const show = id === "none" ? undefined : id || SKINS.find((s) => s.id === theme.skin)?.tex;
            return (
              <button key={id || "own"} type="button" onClick={() => setTheme((v) => ({ ...v, tex: { id, k: null } }))} className={cn("min-w-0 rounded-xl border p-2 text-left transition", (theme.tex?.id ?? "") === id ? "border-[#C6A15B] bg-[#C6A15B]/10 ring-1 ring-[#C6A15B]" : "border-black/10 hover:border-black/30 dark:border-white/10")}>
                <span className="grid h-16 grid-cols-2 overflow-hidden rounded-lg">
                  {(["light", "dark"] as const).map((m) => <span key={m} className="bg-cover bg-center" style={{ backgroundColor: p[m].bg, backgroundImage: show ? `url(${texUrl(show, m)})` : undefined }} />)}
                </span>
                <span className="mt-1.5 block truncate text-xs font-medium">{id === "" ? x.own : id === "none" ? x.none : TEX_NAME[id][loc as "it"] ?? TEX_NAME[id].en}</span>
              </button>
            );
          })}
        </div>
        {tex && (
          <div className="mt-5 grid gap-5 md:grid-cols-2">
            <div>
              <label className="block text-xs text-black/60 dark:text-white/60">{x.k} · {Math.round(tex.k[0] * 100)}%{theme.tex?.k == null && tex.k[1] !== tex.k[0] ? ` / ${Math.round(tex.k[1] * 100)}%` : ""}
                <input type="range" min={5} max={100} step={5} value={Math.round(tex.k[0] * 100)} onChange={(e) => setTheme((v) => ({ ...v, tex: { id: v.tex?.id ?? "", k: Number(e.target.value) / 100 } }))} className="mt-2 w-full accent-[#B08D57]" />
              </label>
              {theme.tex?.k != null && <button type="button" className="mt-2 text-xs underline underline-offset-2" onClick={() => setTheme((v) => ({ ...v, tex: { id: v.tex?.id ?? "", k: null } }))}>{x.def}</button>}
            </div>
            <div className="grid grid-cols-2 gap-2"><Preview p={p.light} tex={texOf(tex.id, "light", tex.k)} /><Preview p={p.dark} tex={texOf(tex.id, "dark", tex.k)} /></div>
          </div>
        )}
        <div className="mt-6"><button type="button" disabled={pending} className={btnPrimary} onClick={() => save(theme)}>{t.save}</button></div>
      </Card>

      <Card title={t.custom}>
        <p className="mb-5 text-xs text-black/55 dark:text-white/55">{t.note}</p>
        <div className="grid gap-8 lg:grid-cols-2">
          {(["light", "dark"] as const).map((mode) => (
            <div key={mode}>
              <p className="mb-3 text-sm font-medium">{mode === "light" ? t.light : t.dark}</p>
              <Preview p={p[mode]} tex={tex ? texOf(tex.id, mode, tex.k) : null} />
              <div className="mt-4 grid grid-cols-2 gap-3">
                {THEME_TOKENS.map((k) => (
                  <label key={k} className="flex items-center gap-2 text-xs">
                    <input type="color" value={p[mode][k]} onChange={(e) => setColour(mode, k, e.target.value)} className="h-8 w-10 cursor-pointer rounded border border-black/10 bg-transparent dark:border-white/15" />
                    <span className="min-w-0">
                      <span className="block truncate">{t.tokens[k]}</span>
                      <span className="font-mono text-[10px] text-black/45 uppercase dark:text-white/45">{p[mode][k]}{theme[mode][k] ? " •" : ""}</span>
                    </span>
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-6">
          <p className="mb-2 text-xs text-black/55 dark:text-white/55">{t.mode}</p>
          <div className="flex gap-2">
            {(["light", "dark"] as const).map((m) => <button key={m} type="button" onClick={() => setTheme({ ...theme, mode: m })} className={cn("rounded-lg border px-4 py-2 text-sm", theme.mode === m ? "border-[#C6A15B] bg-[#C6A15B]/10" : "border-black/10 dark:border-white/15")}>{m === "light" ? t.light : t.dark}</button>)}
          </div>
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" disabled={pending} className={btnPrimary} onClick={() => save(theme)}>{t.save}</button>
          <button type="button" disabled={pending} className={btnGhost} onClick={() => { const v = { ...theme, light: {}, dark: {} }; setTheme(v); save(v); }}>{t.reset}</button>
        </div>
      </Card>

      <Card title={f.title}>
        <p className="mb-5 max-w-3xl text-xs text-black/55 dark:text-white/55">{f.lead}</p>
        <p className="mb-2 text-sm font-medium">{f.nav}</p>
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
          {NAV_FX.map((k) => (
            <button key={k} type="button" onClick={() => setFx({ nav: k })} className={cn("min-w-0 rounded-xl border p-3 text-left transition", fx.nav === k ? "border-[#C6A15B] bg-[#C6A15B]/10 ring-1 ring-[#C6A15B]" : "border-black/10 hover:border-black/30 dark:border-white/10")}>
              <span className="block text-sm font-medium">{f.navs[k][0]}{k === FX_DEFAULT.nav && <span className="ml-1.5 text-[10px] tracking-wide text-black/45 uppercase dark:text-white/45">· {f.def}</span>}</span>
              <span className="mt-1 block text-xs leading-snug text-black/55 dark:text-white/55">{f.navs[k][1]}</span>
            </button>
          ))}
        </div>
        <p className="mt-6 mb-2 text-sm font-medium">{f.cursor}</p>
        <div className="grid gap-2 sm:grid-cols-3">
          {CURSOR_FX.map((k) => (
            <button key={k} type="button" onClick={() => setFx({ cursor: k })} className={cn("min-w-0 rounded-xl border p-3 text-left transition", fx.cursor === k ? "border-[#C6A15B] bg-[#C6A15B]/10 ring-1 ring-[#C6A15B]" : "border-black/10 hover:border-black/30 dark:border-white/10")}>
              <span className="block text-sm font-medium">{f.cursors[k][0]}{k === FX_DEFAULT.cursor && <span className="ml-1.5 text-[10px] tracking-wide text-black/45 uppercase dark:text-white/45">· {f.def}</span>}</span>
              <span className="mt-1 block text-xs leading-snug text-black/55 dark:text-white/55">{f.cursors[k][1]}</span>
            </button>
          ))}
        </div>
        {fx.nav === "curtain" && (
          <div className="mt-6 rounded-xl border border-black/10 p-4 dark:border-white/10">
            <p className="mb-3 text-sm font-medium">{f.curtainTitle}</p>
            <div className="grid gap-4 sm:grid-cols-[auto_minmax(0,1fr)_minmax(0,1.4fr)]">
              <label className="block text-xs text-black/60 dark:text-white/60">{f.curtainColor}
                <span className="mt-1.5 flex items-center gap-2">
                  <input type="color" value={fx.curtainColor} onChange={(e) => setFx({ curtainColor: e.target.value })} className="h-10 w-14 cursor-pointer rounded border border-black/10 bg-transparent dark:border-white/15" />
                  <span className="h-10 w-16 rounded" style={{ background: `linear-gradient(180deg, ${fx.curtainColor}, #000)` }} />
                </span>
              </label>
              <label className="block min-w-0 text-xs text-black/60 dark:text-white/60">{f.curtainMark}
                <input value={fx.curtainMark} maxLength={4} onChange={(e) => setFx({ curtainMark: e.target.value })} className="mt-1.5 h-10 w-full rounded-lg border border-black/10 bg-transparent px-3 text-lg dark:border-white/15" />
              </label>
              <div className="min-w-0 text-xs text-black/60 dark:text-white/60">{f.curtainLogo}
                <div className="mt-1.5"><ImageUploader value={fx.curtainLogo ? [fx.curtainLogo] : []} onChange={(v) => setFx({ curtainLogo: v[v.length - 1] ?? "" })} folder="theme" max={1} labels={{ upload: f.upload, uploading: f.uploading, help: "" }} /></div>
              </div>
            </div>
          </div>
        )}
        <p className="mt-6 mb-2 text-sm font-medium">{f.pointer}</p>
        <div className="grid gap-2 sm:grid-cols-3 xl:grid-cols-5">
          {POINTER_FX.map((k) => (
            <button key={k} type="button" onClick={() => setFx({ pointer: k })} className={cn("min-w-0 rounded-xl border p-3 text-left transition", fx.pointer === k ? "border-[#C6A15B] bg-[#C6A15B]/10 ring-1 ring-[#C6A15B]" : "border-black/10 hover:border-black/30 dark:border-white/10")}>
              <span className="block text-sm font-medium">{f.pointers[k][0]}{k === FX_DEFAULT.pointer && <span className="ml-1.5 text-[10px] tracking-wide text-black/45 uppercase dark:text-white/45">· {f.def}</span>}</span>
              <span className="mt-1 block text-xs leading-snug text-black/55 dark:text-white/55">{f.pointers[k][1]}</span>
            </button>
          ))}
        </div>
        <p className="mt-6 mb-2 text-sm font-medium">{f.sky}</p>
        <div className="grid gap-2 sm:grid-cols-3">
          {SKY_FX.map((k) => (
            <button key={k} type="button" onClick={() => setFx({ sky: k })} className={cn("min-w-0 rounded-xl border p-3 text-left transition", fx.sky === k ? "border-[#C6A15B] bg-[#C6A15B]/10 ring-1 ring-[#C6A15B]" : "border-black/10 hover:border-black/30 dark:border-white/10")}>
              <span className="block text-sm font-medium">{f.skies[k][0]}{k === FX_DEFAULT.sky && <span className="ml-1.5 text-[10px] tracking-wide text-black/45 uppercase dark:text-white/45">· {f.def}</span>}</span>
              <span className="mt-1 block text-xs leading-snug text-black/55 dark:text-white/55">{f.skies[k][1]}</span>
            </button>
          ))}
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" disabled={pending} className={btnPrimary} onClick={() => save(theme)}>{f.save}</button>
          <button type="button" disabled={pending} className={btnGhost} onClick={() => { const v = { ...theme, fx: FX_DEFAULT }; setTheme(v); save(v); }}>{f.reset}</button>
        </div>
      </Card>

      <Card title={f.opening}>
        <OpeningEditor kind="site" value={theme.opening ?? SITE_OPENING_DEFAULT} onChange={(v) => setTheme((x) => ({ ...x, opening: v }))} />
        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" disabled={pending} className={btnPrimary} onClick={() => save(theme)}>{f.save}</button>
        </div>
      </Card>
    </div>
  );
}
