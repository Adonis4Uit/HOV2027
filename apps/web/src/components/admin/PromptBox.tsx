"use client";
// A text sent to the AI models, to read and change: shows the text of the house until it is changed; «default» puts it back (saved empty).
import { useId } from "react";
import { cn } from "@/lib/cn";
import { btnGhost, textareaClass } from "./ui";

type L = "pl" | "en" | "it";
const T = {
  def: { pl: "Przywróć domyślny", en: "Back to default", it: "Torna al predefinito" }, mine: { pl: "zmieniony", en: "changed", it: "modificato" }, house: { pl: "domyślny", en: "default", it: "predefinito" },
  braces: { pl: "Wypełniane przy wysyłce", en: "Filled in when sent", it: "Riempiti al momento dell'invio" },
  lost: { pl: "Brakuje: {x}. Dane i tak zostaną dopisane na końcu.", en: "Missing: {x}. The data are added at the end anyway.", it: "Manca: {x}. I dati vengono comunque aggiunti alla fine." },
  lang: { pl: "Modele najlepiej rozumieją polecenia po angielsku, ale możesz pisać też po polsku: tekst dla klientki zawsze powstaje w jej języku.", en: "Models follow instructions best in English, but you can write them in any language: the text for the client is always in her language.", it: "I modelli seguono meglio le istruzioni in inglese, ma puoi scriverle anche in italiano: il testo per il cliente esce sempre nella sua lingua." },
} as const;
export const PROMPT_LANG = T.lang;

export function PromptBox({ L, label, info, value, def, onChange, braces = [], need = [], rows = 6 }: { L: L; label: string; info?: string; /** Empty = the default. */ value: string; def: string; onChange: (v: string) => void; braces?: { k: string; what: string }[]; /** Braces that carry the data. */ need?: string[]; rows?: number }) {
  const id = useId(), own = !!value.trim() && value.trim() !== def.trim(), shown = value.trim() ? value : def, lost = need.filter((k) => !shown.includes(`{${k}}`));
  return (
    <div>
      <div className="mb-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
        <label htmlFor={id} className="text-[15px] font-medium">{label}</label>
        <span className={cn("rounded-full px-2.5 py-0.5 text-xs", own ? "bg-[#B08D57]/20 text-[#7A5C2C] dark:text-[#E3C384]" : "bg-black/[0.05] dark:bg-white/10")}>{own ? T.mine[L] : T.house[L]}</span>
        {own && <button type="button" onClick={() => onChange("")} className={cn(btnGhost, "ml-auto h-9 px-3 text-[13px]")}>{T.def[L]}</button>}
      </div>
      {info && <p className="mb-2 max-w-3xl text-[13px] leading-relaxed text-black/65 dark:text-white/65">{info}</p>}
      <textarea id={id} rows={rows} spellCheck={false} value={shown} onChange={(e) => onChange(e.target.value.trim() === def.trim() ? "" : e.target.value)} className={cn(textareaClass, "field-sizing-content max-h-[32rem] min-h-28 font-mono text-[13px] leading-relaxed")} />
      {braces.length > 0 && <p className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-black/65 dark:text-white/65"><span>{T.braces[L]}:</span>{braces.map((b) => <span key={b.k}><code className="rounded bg-black/[0.06] px-1 dark:bg-white/10">{`{${b.k}}`}</code> {b.what}</span>)}</p>}
      {lost.length > 0 && <p className="mt-1.5 text-[13px] text-amber-700 dark:text-amber-300">{T.lost[L].replace("{x}", lost.map((k) => `{${k}}`).join(", "))}</p>}
    </div>
  );
}
