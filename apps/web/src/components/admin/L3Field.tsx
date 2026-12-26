"use client";
// A text in three languages for the dashboard: one tab per language, a dot where it is missing, and the translation of what is missing.
import { useLocale } from "next-intl";
import { useState } from "react";
import { adminLang } from "@/lib/admin-print-text";
import { aiErrText, askAi, jsonOf } from "@/lib/ai-client";
import { cn } from "@/lib/cn";
import { LANGS3, type L3p, type Lang3 } from "@/lib/l3";
import { useToast } from "./Toaster";
import { OwnInput } from "./OwnInput";
import { inputClass, textareaClass } from "./ui";

const NAME = { pl: "Polish", en: "English", it: "Italian" } as const, TAB = { pl: "Polski", en: "English", it: "Italiano" } as const;
const T = {
  pl: { go: "Przetłumacz brakujące", busy: "Tłumaczę…", read: "Przetłumaczone: przeczytaj przed zapisaniem.", bad: "Tłumaczenie przyszło w złej formie. Spróbuj jeszcze raz.", miss: "brakuje" },
  en: { go: "Translate what is missing", busy: "Translating…", read: "Translated: read it before saving.", bad: "The translation came back in the wrong form. Try again.", miss: "missing" },
  it: { go: "Traduci quello che manca", busy: "Traduco…", read: "Tradotto: rileggilo prima di salvare.", bad: "La traduzione è arrivata in una forma sbagliata. Riprova.", miss: "manca" },
} as const;

/** What is missing in `v`, translated from the first text there is. Throws the message to show. */
export async function fillL3(v: L3p, about: string): Promise<L3p> {
  const from = LANGS3.find((l) => v[l]?.trim()), to = LANGS3.filter((l) => !v[l]?.trim());
  if (!from || !to.length) return v;
  const r = await askAi("translate", [{ role: "user", content: `Translate this text of the site of House of Venus (${about}) from ${NAME[from]} into ${to.map((l) => NAME[l]).join(" and ")}. Natural words, elegant and simple, the same facts and nothing added, same person and tone; no long dashes; correct Polish cases. Reply only with JSON: {${to.map((l) => `"${l}": "…"`).join(", ")}}.\n\nTEXT:\n${v[from]}` }], to[0]!, undefined, { plain: true });
  if (!r.ok) throw new Error(aiErrText(r.error));
  const j = jsonOf<Record<string, unknown>>(r.reply);
  if (!j) throw new Error("json");
  const out = { ...v };
  for (const l of to) if (typeof j[l] === "string" && (j[l] as string).trim()) out[l] = (j[l] as string).trim();
  return out;
}

export function L3Field({ label, value, onChange, about, rows = 1, max = 300, placeholder, base, help, ai = true }: { label: string; value: L3p; onChange: (v: L3p) => void; /** What the text is, for the translation. */ about: string; rows?: number; max?: number; placeholder?: L3p; /** The original words: already in the field, ready to be corrected. */ base?: L3p; help?: string; ai?: boolean }) {
  const L = adminLang(useLocale()), t = T[L], toast = useToast(), [tab, setTab] = useState<Lang3>(L), [busy, setBusy] = useState(false);
  const some = LANGS3.some((l) => value[l]?.trim()), miss = some && LANGS3.some((l) => !value[l]?.trim());
  const fill = async () => { setBusy(true); try { onChange(await fillL3(value, about)); toast(t.read); } catch (e) { const m = (e as Error).message; toast(m === "json" ? t.bad : m, "error"); } setBusy(false); };
  const p = { lang: tab, value: value[tab] ?? "", maxLength: max, placeholder: placeholder?.[tab], "aria-label": `${label} · ${TAB[tab]}`, onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange({ ...value, [tab]: e.target.value }) };
  return (
    <div>
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
        <span className="text-[13px] font-medium">{label}</span>
        <span className="flex gap-1">{LANGS3.map((l) => <button key={l} type="button" aria-pressed={tab === l} aria-label={`${TAB[l]}${some && !value[l]?.trim() ? `, ${t.miss}` : ""}`} onClick={() => setTab(l)} className={cn("relative min-h-9 rounded-md px-3 text-[13px] uppercase", tab === l ? "bg-black/8 font-medium dark:bg-white/14" : "text-black/60 hover:bg-black/4 dark:text-white/60 dark:hover:bg-white/8")}>{l}{some && !value[l]?.trim() && <i aria-hidden className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-amber-500" />}</button>)}</span>
      </div>
      {base?.[tab] ? <OwnInput key={tab} long={rows > 1} rows={rows} value={value[tab]} base={base[tab]} maxLength={max} label={p["aria-label"]} onChange={(x) => onChange({ ...value, [tab]: x })} /> : rows > 1 ? <textarea {...p} rows={rows} className={textareaClass} /> : <input {...p} className={inputClass} />}
      {(help || (miss && ai)) && <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[13px] text-black/60 dark:text-white/60"><span>{help}</span>{miss && ai && <button type="button" disabled={busy} onClick={() => void fill()} className="min-h-9 underline underline-offset-4 disabled:opacity-50">{busy ? t.busy : t.go}</button>}</div>}
    </div>
  );
}
