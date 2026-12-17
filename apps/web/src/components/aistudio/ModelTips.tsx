"use client";
/**
 * «Suggested settings» card for the chosen image model, the same in both studios and for every service. It reads the
 * values the catalogue gives (steps, CFG, sampler, flow shift, negative, sizes) and, where the catalogue is silent,
 * the usual values for the model family (SDXL, SD 1.5, Flux, SD3, turbo / lightning…). One tap applies them; a
 * switch applies them by itself every time a model is chosen. Closed services that pick their own settings say so.
 */
import { useLocale } from "next-intl";
import { useEffect, useState } from "react";
import type { ImgModel } from "@/lib/ai-client";
import { Icon } from "./Icon";

export type Tip = { steps?: number; cfg?: number; sampler?: string; flow?: number; size?: string; negative?: string; family: string; managed: boolean };
export type TipCur = { steps?: string; cfg?: string; sampler?: string; flow?: string; size?: string; negative?: string };

const T = {
  en: { title: "Suggested settings", lead: "The best starting values for this model. Change them freely afterwards.", use: "Use the model's settings", def: "Service defaults", auto: "Apply automatically when I choose a model", managed: "This service picks steps and guidance by itself: only size and prompt matter.", steps: "Steps", cfg: "CFG", sampler: "Sampler", flow: "Flow shift", size: "Size", neg: "Negative prompt", has: "included", from: "From the catalogue", fam: "Usual for", unc: "Uncensored", adult: "18+", i2i: "From a photo", inp: "Retouch", ok: "In use", applied: "Settings applied" },
  it: { title: "Impostazioni consigliate", lead: "I valori di partenza migliori per questo modello. Poi puoi cambiarli come vuoi.", use: "Usa le impostazioni del modello", def: "Predefinite del servizio", auto: "Applica da sole quando scelgo un modello", managed: "Questo servizio sceglie da solo passi e guida: contano solo misura e prompt.", steps: "Passi", cfg: "CFG", sampler: "Sampler", flow: "Flow shift", size: "Misura", neg: "Prompt negativo", has: "incluso", from: "Dal catalogo", fam: "Tipiche per", unc: "Senza censura", adult: "18+", i2i: "Da foto", inp: "Ritocco", ok: "In uso", applied: "Impostazioni applicate" },
  pl: { title: "Zalecane ustawienia", lead: "Najlepsze wartości startowe dla tego modelu. Potem możesz je dowolnie zmienić.", use: "Użyj ustawień modelu", def: "Domyślne usługi", auto: "Stosuj automatycznie po wyborze modelu", managed: "Ta usługa sama dobiera kroki i prowadzenie: liczą się tylko rozmiar i opis.", steps: "Kroki", cfg: "CFG", sampler: "Sampler", flow: "Flow shift", size: "Rozmiar", neg: "Opis negatywny", has: "zawarty", from: "Z katalogu", fam: "Typowe dla", unc: "Bez cenzury", adult: "18+", i2i: "Ze zdjęcia", inp: "Retusz", ok: "W użyciu", applied: "Zastosowano ustawienia" },
};

const MANAGED = /dall-?e|gpt-image|imagen|gemini|nano[-_ ]?banana|ideogram|recraft|midjourney|seedream|qwen-image|hidream|kling|runway|firefly/i;

/** The suggested values for a model: the catalogue first, then the family's usual values. */
export function suggestFor(m: ImgModel): Tip {
  const s = `${m.id} ${m.name} ${m.type ?? ""}`;
  let family = m.type ?? "";
  let base: Partial<Tip> = {};
  if (/schnell/i.test(s)) { family = "Flux Schnell"; base = { steps: 4, cfg: 1 }; }
  else if (/turbo|lightning|hyper|lcm|dmd/i.test(s)) { family = "Turbo / Lightning"; base = { steps: 8, cfg: 2 }; }
  else if (/flux/i.test(s)) { family = "Flux"; base = { steps: 28, cfg: 3.5 }; }
  else if (/sd3|stable-diffusion-3|sd-3/i.test(s)) { family = "SD 3"; base = { steps: 28, cfg: 4.5 }; }
  else if (/pony/i.test(s)) { family = "Pony (SDXL)"; base = { steps: 28, cfg: 7, size: "1024x1024" }; }
  else if (/illustri|noob|animagine/i.test(s)) { family = "Illustrious (SDXL)"; base = { steps: 28, cfg: 6, size: "1024x1024" }; }
  else if (/sdxl|xl\b|juggernaut|realvis/i.test(s)) { family = "SDXL"; base = { steps: 30, cfg: 6, size: "1024x1024" }; }
  else if (/sd ?1\.5|sd15|v1-5|realistic.?vision|dreamshaper(?!.*xl)/i.test(s)) { family = "SD 1.5"; base = { steps: 25, cfg: 7, size: "512x768" }; }
  const managed = !m.steps && !m.cfg && !base.steps && (MANAGED.test(s) || m.provider !== "arliai");
  const sizes = m.sizes ?? [];
  const size = base.size && (!sizes.length || sizes.includes(base.size)) ? base.size : sizes[0];
  return {
    family: family || m.maker || m.provider, managed,
    steps: m.steps ?? base.steps, cfg: m.cfg ?? base.cfg, sampler: m.sampler, flow: m.flow, negative: m.negative, size,
  };
}

const AUTO_KEY = "hov-model-auto";
export function useAutoTips(): [boolean, (v: boolean) => void] {
  const [on, setOn] = useState(true);
  useEffect(() => { try { setOn(localStorage.getItem(AUTO_KEY) !== "0"); } catch { /* private mode */ } }, []);
  return [on, (v) => { setOn(v); try { localStorage.setItem(AUTO_KEY, v ? "1" : "0"); } catch { /* private mode */ } }];
}

/** Tags of a model: uncensored, 18+, photo, retouch. */
export function ModelTags({ m, className }: { m: ImgModel; className?: string }) {
  const locale = useLocale();
  const t = T[(locale in T ? locale : "en") as keyof typeof T];
  const unc = (m.tags ?? []).includes("uncensored") || /uncensor|unfilter|nsfw/i.test(`${m.id} ${m.name}`);
  return (
    <span className={`flex flex-wrap gap-1 text-[10px] ${className ?? ""}`}>
      {unc && <span className="rounded bg-rose-500/15 px-1.5 text-rose-700 dark:text-rose-300">{t.unc}</span>}
      {m.nsfw && <span className="rounded bg-rose-600 px-1.5 font-semibold text-white">{t.adult}</span>}
      {m.i2i && <span className="rounded bg-sky-500/15 px-1.5">{t.i2i}</span>}
      {m.inpaint && <span className="rounded bg-violet-500/15 px-1.5">{t.inp}</span>}
      {m.type && <span className="rounded bg-black/5 px-1.5 dark:bg-white/10">{m.type}</span>}
    </span>
  );
}

/** The highlighted card. `apply(tip)` sets the values; `reset()` clears them so the service uses its own defaults. */
export function ModelTips({ m, cur, apply, reset, auto, setAuto }: { m: ImgModel; cur: TipCur; apply: (t: Tip) => void; reset: () => void; auto: boolean; setAuto: (v: boolean) => void }) {
  const locale = useLocale();
  const t = T[(locale in T ? locale : "en") as keyof typeof T];
  const tip = suggestFor(m);
  const [flash, setFlash] = useState(false);
  const rows: [string, string | undefined, string | undefined][] = [
    [t.steps, tip.steps != null ? String(tip.steps) : undefined, cur.steps],
    [t.cfg, tip.cfg != null ? String(tip.cfg) : undefined, cur.cfg],
    [t.sampler, tip.sampler, cur.sampler],
    [t.flow, tip.flow != null ? String(tip.flow) : undefined, cur.flow],
    [t.size, tip.size, cur.size],
  ];
  const shown = rows.filter(([, v]) => v);
  const same = shown.every(([, v, c]) => v === c) && (!tip.negative || cur.negative === tip.negative);
  const fromCat = !!(m.steps || m.cfg || m.sampler);
  return (
    <div className={`mt-3 rounded-xl border-2 p-3 text-[11px] leading-relaxed transition ${flash ? "border-emerald-500" : "border-[#B08D57]/70"} bg-gradient-to-br from-[#B08D57]/[0.12] to-[#6B4E7A]/[0.10]`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 font-display text-base"><Icon name="wand" size={16} className="text-[#B08D57]" />{t.title}</span>
        <span className="rounded-full bg-black/[0.06] px-2 py-0.5 text-[10px] dark:bg-white/10">{fromCat ? t.from : `${t.fam} ${tip.family}`}</span>
        <ModelTags m={m} />
      </div>
      <p className="mt-1 opacity-70">{tip.managed && !shown.length ? t.managed : t.lead}</p>
      {(shown.length > 0 || tip.negative) && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {shown.map(([k, v, c]) => (
            <span key={k} className={`inline-flex items-center gap-1 rounded-full px-2 py-1 ${v === c ? "bg-emerald-500/15 text-emerald-800 dark:text-emerald-200" : "bg-white/80 dark:bg-black/30"}`}>
              <b>{k}</b> {v}{v === c && <Icon name="check" size={12} />}
            </span>
          ))}
          {tip.negative && <span className={`inline-flex items-center gap-1 rounded-full px-2 py-1 ${cur.negative === tip.negative ? "bg-emerald-500/15" : "bg-white/80 dark:bg-black/30"}`}><b>{t.neg}</b> {t.has}</span>}
        </div>
      )}
      <div className="mt-2.5 flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => { apply(tip); setFlash(true); window.setTimeout(() => setFlash(false), 900); }} className={`inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-medium ${same ? "border border-emerald-500/50 text-emerald-700 dark:text-emerald-300" : "bg-[#B08D57] text-white shadow"}`}>
          <Icon name={same ? "check" : "wand"} size={14} />{same ? t.ok : t.use}
        </button>
        <button type="button" onClick={reset} className="h-9 rounded-full border border-black/10 px-3 text-xs dark:border-white/15">{t.def}</button>
        <label className="flex min-w-0 items-center gap-1.5"><input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} className="accent-[#B08D57]" />{t.auto}</label>
      </div>
      {flash && <p className="mt-1 text-emerald-700 dark:text-emerald-300">{t.applied}</p>}
    </div>
  );
}
