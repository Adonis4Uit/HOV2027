"use client";
import { useLocale } from "next-intl";
import { useState, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { setSetting } from "@/lib/actions/admin";
import { cn } from "@/lib/cn";
import { SKINS, THEME_TOKENS, themePalettes, type Palette, type SiteTheme, type ThemeToken } from "@/lib/site-themes";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card } from "./ui";

const L = {
  it: { skins: "Skin", custom: "Colori personalizzati", light: "Modo chiaro", dark: "Modo scuro", mode: "Modo predefinito per chi arriva", save: "Salva il tema", reset: "Togli le personalizzazioni", saved: "Tema salvato", note: "I colori personalizzati vincono sulla skin. Le parti con colori fissi (fotografie, hero scure) restano come sono.",
    tokens: { bg: "Sfondo", surface: "Superficie", ink: "Testo", muted: "Testo secondario", hairline: "Linee", gold: "Accento (oro)", plum: "Secondo accento", celeste: "Celeste", rose: "Rosa" } },
  en: { skins: "Skins", custom: "Custom colours", light: "Light mode", dark: "Dark mode", mode: "Default mode for new visitors", save: "Save the theme", reset: "Remove the customisations", saved: "Theme saved", note: "Custom colours win over the skin. Parts with fixed colours (photographs, dark heroes) stay as they are.",
    tokens: { bg: "Background", surface: "Surface", ink: "Text", muted: "Secondary text", hairline: "Lines", gold: "Accent (gold)", plum: "Second accent", celeste: "Celeste", rose: "Rose" } },
  pl: { skins: "Skórki", custom: "Własne kolory", light: "Tryb jasny", dark: "Tryb ciemny", mode: "Domyślny tryb dla nowych odwiedzających", save: "Zapisz motyw", reset: "Usuń zmiany", saved: "Motyw zapisany", note: "Własne kolory wygrywają ze skórką. Części o stałych kolorach (zdjęcia, ciemne nagłówki) zostają bez zmian.",
    tokens: { bg: "Tło", surface: "Powierzchnia", ink: "Tekst", muted: "Tekst drugorzędny", hairline: "Linie", gold: "Akcent (złoto)", plum: "Drugi akcent", celeste: "Błękit", rose: "Róż" } },
};

function Preview({ p }: { p: Palette }) {
  return (
    <div className="overflow-hidden rounded-lg border" style={{ background: p.bg, color: p.ink, borderColor: p.hairline }}>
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

export function ThemeManager({ initial }: { initial: SiteTheme }) {
  const loc = useLocale();
  const t = L[(loc in L ? loc : "en") as keyof typeof L];
  const [theme, setTheme] = useState<SiteTheme>(initial);
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  const p = themePalettes(theme);
  const setColour = (mode: "light" | "dark", k: ThemeToken, v: string) => setTheme((x) => ({ ...x, [mode]: { ...x[mode], [k]: v } }));
  const save = (v: SiteTheme) => start(async () => {
    try {
      const r = await setSetting("site_theme", v);
      if (r.ok) { toast(t.saved); router.refresh(); } else toast(r.error, "error");
    } catch { toast("Retry in a moment.", "error"); }
  });
  return (
    <div className="space-y-8">
      <Card title={t.skins}>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {SKINS.map((s) => (
            <button key={s.id} type="button" onClick={() => setTheme({ ...theme, skin: s.id, light: {}, dark: {} })} className={cn("rounded-xl border p-3 text-left transition", theme.skin === s.id ? "border-[#C6A15B] bg-[#C6A15B]/10 ring-1 ring-[#C6A15B]" : "border-black/10 hover:border-black/30 dark:border-white/10")}>
              <span className="mb-2 block text-sm font-medium">{s.name[loc as "it"] ?? s.name.en}</span>
              <span className="grid grid-cols-2 gap-2"><Preview p={s.light} /><Preview p={s.dark} /></span>
            </button>
          ))}
        </div>
      </Card>

      <Card title={t.custom}>
        <p className="mb-5 text-xs text-black/55 dark:text-white/55">{t.note}</p>
        <div className="grid gap-8 lg:grid-cols-2">
          {(["light", "dark"] as const).map((mode) => (
            <div key={mode}>
              <p className="mb-3 text-sm font-medium">{mode === "light" ? t.light : t.dark}</p>
              <Preview p={p[mode]} />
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
    </div>
  );
}
