"use client";
import { NumInput } from "@/components/ui/NumInput";
import { useLocale } from "next-intl";
import { useState, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { setSetting } from "@/lib/actions/admin";
import { cn } from "@/lib/cn";
import { NOTICES, noticeText, type Lang, type NoticeConfig, type NoticeDef } from "@/lib/notices";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card, inputClass } from "./ui";

const T = {
  it: { general: "Generale", master: "Avvisi attivi (tranne i necessari)", masterHint: "Spento: restano solo quelli segnati come necessari (salvataggi ed errori), che puoi comunque modificare.", position: "Posizione", style: "Stile", duration: "Durata (secondi)", icons: "Icona nel riquadro", list: "Gli avvisi", site: "Sito", admin: "Pannello", essential: "necessario", test: "Prova", save: "Salva", saved: "Salvato", reset: "Testo originale", placeholders: "Le parole tra graffe, es. {title}, vengono sostituite da solo.",
    pos: { "bottom-center": "In basso al centro", "bottom-right": "In basso a destra", "top-center": "In alto al centro", "top-right": "In alto a destra" }, styles: { noir: "Noir", ivory: "Avorio", gold: "Oro", glass: "Vetro" } },
  en: { general: "General", master: "Notices on (except the essential ones)", masterHint: "Off: only those marked essential stay (saves and errors), and you can still edit them.", position: "Position", style: "Style", duration: "Duration (seconds)", icons: "Icon in the card", list: "The notices", site: "Site", admin: "Dashboard", essential: "essential", test: "Try", save: "Save", saved: "Saved", reset: "Original text", placeholders: "Words in curly braces, e.g. {title}, are filled in by themselves.",
    pos: { "bottom-center": "Bottom centre", "bottom-right": "Bottom right", "top-center": "Top centre", "top-right": "Top right" }, styles: { noir: "Noir", ivory: "Ivory", gold: "Gold", glass: "Glass" } },
  pl: { general: "Ogólne", master: "Powiadomienia włączone (oprócz niezbędnych)", masterHint: "Wyłączone: zostają tylko niezbędne (zapisy i błędy), które nadal możesz edytować.", position: "Miejsce", style: "Styl", duration: "Czas (sekundy)", icons: "Ikona w okienku", list: "Powiadomienia", site: "Strona", admin: "Panel", essential: "niezbędne", test: "Wypróbuj", save: "Zapisz", saved: "Zapisano", reset: "Tekst oryginalny", placeholders: "Słowa w nawiasach klamrowych, np. {title}, uzupełniają się same.",
    pos: { "bottom-center": "Na dole, środek", "bottom-right": "Na dole, prawa", "top-center": "U góry, środek", "top-right": "U góry, prawa" }, styles: { noir: "Noir", ivory: "Kość słoniowa", gold: "Złoto", glass: "Szkło" } },
};
const SAMPLE = { detail: "test", to: "anna@example.com", n: "#5001", status: "paid", title: "Silk Corset Gown", h: 24, value: "#C9A46A" };

export function NoticesManager({ initial }: { initial: NoticeConfig }) {
  const loc = useLocale();
  const t = T[(loc in T ? loc : "en") as keyof typeof T];
  const [cfg, setCfg] = useState<NoticeConfig>(initial);
  const [lang, setLang] = useState<Lang>((["pl", "en", "it"].includes(loc) ? loc : "en") as Lang);
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  const setItem = (k: string, patch: { on?: boolean; text?: Partial<Record<Lang, string>> }) => setCfg((c) => ({ ...c, items: { ...c.items, [k]: { ...c.items[k], ...patch, text: { ...c.items[k]?.text, ...patch.text } } } }));
  const save = () => start(async () => {
    try { const r = await setSetting("notices", cfg); if (r.ok) { toast(t.saved); router.refresh(); } else toast(r.error, "error"); } catch { toast("Retry in a moment.", "error"); }
  });
  const entries = Object.entries(NOTICES) as [string, NoticeDef][];
  return (
    <div className="grid gap-8 xl:grid-cols-[380px_1fr]">
      <Card title={t.general}>
        <div className="space-y-5 text-sm">
          <label className="flex items-start justify-between gap-3"><span>{t.master}<span className="mt-1 block text-[11px] text-black/50 dark:text-white/50">{t.masterHint}</span></span><input type="checkbox" checked={cfg.enabled} onChange={(e) => setCfg({ ...cfg, enabled: e.target.checked })} className="mt-1" /></label>
          <div>
            <p className="mb-2 text-xs text-black/55 dark:text-white/55">{t.position}</p>
            <div className="grid grid-cols-2 gap-2">{(Object.keys(t.pos) as (keyof typeof t.pos)[]).map((p) => <button key={p} type="button" onClick={() => setCfg({ ...cfg, position: p })} className={cn("rounded-lg border px-3 py-2 text-xs", cfg.position === p ? "border-[#C6A15B] bg-[#C6A15B]/10" : "border-black/10 dark:border-white/15")}>{t.pos[p]}</button>)}</div>
          </div>
          <div>
            <p className="mb-2 text-xs text-black/55 dark:text-white/55">{t.style}</p>
            <div className="grid grid-cols-2 gap-2">{(Object.keys(t.styles) as (keyof typeof t.styles)[]).map((s) => <button key={s} type="button" onClick={() => setCfg({ ...cfg, style: s })} className={cn("rounded-lg border px-3 py-2 text-xs", cfg.style === s ? "border-[#C6A15B] bg-[#C6A15B]/10" : "border-black/10 dark:border-white/15")}>{t.styles[s]}</button>)}</div>
          </div>
          <label className="block"><span className="text-xs text-black/55 dark:text-white/55">{t.duration}: {(cfg.duration / 1000).toFixed(1)}</span><NumInput type="range" min={1500} max={12000} step={500} value={cfg.duration} onChange={(e) => setCfg({ ...cfg, duration: Number(e.target.value) })} className="mt-2 w-full accent-[#C6A15B]" /></label>
          <label className="flex items-center justify-between gap-3">{t.icons}<input type="checkbox" checked={cfg.icons} onChange={(e) => setCfg({ ...cfg, icons: e.target.checked })} /></label>
          <button type="button" disabled={pending} onClick={save} className={btnPrimary}>{t.save}</button>
          <p className="text-[11px] text-black/45 dark:text-white/45">{t.placeholders}</p>
        </div>
      </Card>

      <Card title={t.list} action={<div className="flex gap-1">{(["pl", "en", "it"] as const).map((l) => <button key={l} type="button" onClick={() => setLang(l)} className={cn("rounded-md px-2 py-1 text-xs", lang === l ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "text-black/50 dark:text-white/50")}>{l.toUpperCase()}</button>)}</div>}>
        <ul className="divide-y divide-black/5 dark:divide-white/10">
          {entries.map(([k, def]) => {
            const own = cfg.items[k];
            const on = own?.on !== false && (def.essential || cfg.enabled);
            return (
              <li key={k} className={cn("py-4", !on && "opacity-55")}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={cn("rounded-full px-2 py-0.5 text-[10px] tracking-[0.12em] uppercase", def.scope === "site" ? "bg-[#6E2340]/10 text-[#6E2340] dark:text-[#E3A9B5]" : "bg-black/5 text-black/60 dark:bg-white/10 dark:text-white/60")}>{def.scope === "site" ? t.site : t.admin}</span>
                  {def.essential && <span className="rounded-full bg-[#C6A15B]/15 px-2 py-0.5 text-[10px] tracking-[0.12em] text-[#8A6A33] uppercase dark:text-[#E3C98F]">{t.essential}</span>}
                  <code className="text-xs text-black/45 dark:text-white/45">{k}</code>
                  <span className="ml-auto flex items-center gap-2">
                    <button type="button" onClick={() => { const text = noticeText({ ...cfg, enabled: true, items: { ...cfg.items, [k]: { ...own, on: true } } }, k, lang, SAMPLE); if (text) toast(text, def.kind); }} className={btnGhost}>{t.test}</button>
                    <input type="checkbox" aria-label={k} checked={own?.on !== false} onChange={(e) => setItem(k, { on: e.target.checked })} />
                  </span>
                </div>
                <div className="mt-2 flex gap-2">
                  <input value={own?.text?.[lang] ?? ""} placeholder={def.text[lang]} onChange={(e) => setItem(k, { text: { [lang]: e.target.value } })} className={inputClass} />
                  {own?.text?.[lang] && <button type="button" onClick={() => setItem(k, { text: { [lang]: "" } })} className="shrink-0 text-xs text-black/50 hover:underline dark:text-white/50">{t.reset}</button>}
                </div>
              </li>
            );
          })}
        </ul>
        <button type="button" disabled={pending} onClick={save} className={cn(btnPrimary, "mt-4")}>{t.save}</button>
      </Card>
    </div>
  );
}
