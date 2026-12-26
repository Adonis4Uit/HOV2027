"use client";
// E18: five sentences to approve. Every so many days the AI writes the texts the brain needs most, in three languages; nothing goes in without your yes.
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { askAi } from "@/lib/ai-client";
import { EVERY, type Five, fiveDue, type FiveItem } from "@/lib/brain-five";
import { type BrainRules, findBanned, rulesLine } from "@/lib/brain-rules";
import { cn } from "@/lib/cn";
import type { LibGroup } from "@/lib/library";
import { setSetting } from "@/lib/save-setting";
import type { Lang } from "@/lib/tarot";
import { useToast } from "../Toaster";
import { btnGhost, btnPrimary, Card, inputClass, textareaClass } from "../ui";
import { l, LANG_NAME, LANGS, pill, soft, studio, useL } from "./kit";

const T = {
  lead: l("Co kilka dni AI pisze teksty, których mózg najbardziej potrzebuje: brakujące, zbyt krótkie, powtórzone. Ty mówisz tak albo nie.", "Every few days the AI writes the texts the brain needs most: missing, too short, repeated. You say yes or no.", "Ogni tanti giorni l'IA scrive i testi che servono di più al cervello: mancanti, troppo corti, ripetuti. Tu dici sì o no."),
  on: l("Propozycje włączone", "Proposals on", "Proposte accese"), off: l("Propozycje wyłączone", "Proposals off", "Proposte spente"), every: l("Co ile dni", "Every how many days", "Ogni quanti giorni"), own: l("Własny odstęp", "Your own interval", "Un intervallo tuo"), many: l("Ile naraz", "How many at a time", "Quante per volta"), now: l("Zaproponuj teraz", "Propose now", "Proponi adesso"), busy: l("AI pisze", "The AI is writing", "L'IA scrive"),
  auto: l("Nowa seria powstaje, gdy otworzysz tę stronę po upływie wybranych dni.", "A new round is written when you open this page after the days you chose.", "Una serie nuova si scrive quando apri questa pagina dopo i giorni che hai scelto."), next: l("Następna seria od:", "Next round from:", "Prossima serie dal:"),
  yes: l("Tak, dodaj", "Yes, add it", "Sì, aggiungi"), no: l("Nie", "No", "No"), redo: l("Napisz inaczej", "Write it differently", "Scrivila diversa"), was: l("Teraz", "Now", "Adesso"), saved: l("Dodane do biblioteki", "Added to the library", "Aggiunta alla biblioteca"), none: l("Żadna propozycja nie czeka na odpowiedź.", "No proposal is waiting for an answer.", "Nessuna proposta aspetta una risposta."), fail: l("AI nie odpowiedziała poprawnie. Spróbuj ponownie.", "The AI did not answer properly. Try again.", "L'IA non ha risposto bene. Riprova."), ban: l("Zawiera niechciane słowo:", "It holds an unwanted word:", "Contiene una parola che non vuoi:"),
  empty: l("Brakowało tekstu", "The text was missing", "Il testo mancava"), lang: l("Nieprzetłumaczony", "Not translated", "Non tradotto"), same: l("Powtórzony gdzie indziej", "Repeated somewhere else", "Ripetuto altrove"), short: l("Krótszy niż podobne", "Shorter than its sisters", "Più corto degli altri uguali"), richer: l("Może być bogatszy", "It could be richer", "Può essere più ricco"),
} as const;
type Target = Omit<FiveItem, "text"> & { like: { sheet: string; text: Record<Lang, string> }[] };
const ask = (x: Target, rules: BrainRules, old?: string) => `Write ONE short text for the reading library of House of Venus, a refined second-hand fashion and astrology boutique in Warsaw.
Sheet: "${x.sheet}". Field: "${x.label}". Part of the library: ${x.group}.
The text now: ${JSON.stringify(x.now)}
${x.like.length ? `Two sisters of the same field, for voice and length:\n${x.like.map((s) => `- ${s.sheet}: ${JSON.stringify(s.text)}`).join("\n")}` : ""}
${old ? `Your last attempt was refused, write something really different: ${old}` : ""}
Rules: true to the tradition of tarot, numerology or astrology for that subject; concrete, warm, everyday words; speaks to «you» without revealing a gender (in Polish and Italian avoid forms ending in -łaś/-łeś or -ato/-ata about the reader); one to three sentences, 90–260 characters; no predictions about health, death or money won; no clichés, no exclamation marks, no lists, no quotes around it. Keep every gap such as {a} exactly as it is. The brand is always «House of Venus», never «the house», «la casa», «dom».${LANGS.map((g) => rulesLine(rules, g).replace("NEVER", `In ${LANG_NAME[g].en} NEVER`)).join("")}
Polish, English and Italian must each sound native, not translated word for word.
Answer ONLY with JSON: {"pl":"…","en":"…","it":"…"}`;
const parse = (s: string): Record<Lang, string> | null => { try { const o = JSON.parse(s.slice(s.indexOf("{"), s.lastIndexOf("}") + 1)) as Record<Lang, unknown>, t = Object.fromEntries(LANGS.map((g) => [g, String(o[g] ?? "").replace(/^[«"“]|[»"”]$/g, "").trim()])) as Record<Lang, string>; return LANGS.every((g) => t[g].length > 11 && t[g].length < 900) ? t : null; } catch { return null; } };

export function FiveTab({ initial, groups, rules: first }: { initial: Five; groups: Record<LibGroup, string>; rules: BrainRules }) {
  const L = useL(), t = (k: keyof typeof T) => T[k][L], toast = useToast(), router = useRouter(), [f, setF] = useState(initial), [busy, setBusy] = useState(0), [rules, setRules] = useState(first), [wait, setWait] = useState(""), began = useRef(false), live = useRef(f); live.current = f;
  const store = useCallback(async (next: Five) => { setF(next); live.current = next; const r = await setSetting("brain_five", next); if (!r.ok) toast(`✗ ${r.error}`, "error"); return r.ok; }, [toast]);
  const write = useCallback(async (x: Target, r: BrainRules, old?: string) => { for (let i = 0; i < 2; i++) { const a = await askAi("write", [{ role: "user", content: ask(x, r, old) }], "en", undefined, { system: "You are the writer of House of Venus. You answer only with the JSON that is asked.", plain: true, place: "text", maxTokens: 1200 }).catch(() => null), text = a?.ok ? parse(a.reply) : null; if (text) return text; } return null; }, []);
  const round = useCallback(async () => {
    const now = live.current; setBusy(1);
    const r = await studio<{ list: Target[]; rules: BrainRules }>({ op: "five", n: now.many, skip: [...now.no, ...now.items.map((x) => x.key)], ui: L });
    if (!r.ok) { setBusy(0); return toast(`✗ ${r.error}`, "error"); }
    setRules(r.rules); const made: FiveItem[] = [];
    for (const [i, x] of r.list.entries()) { setBusy(i + 1); const text = await write(x, r.rules); if (text) { made.push({ key: x.key, sheet: x.sheet, label: x.label, group: x.group, why: x.why, now: x.now, text }); setF((v) => ({ ...v, items: [...now.items, ...made] })); } }
    setBusy(0);
    if (!made.length) return toast(t("fail"), "error");
    await store({ ...live.current, items: [...now.items, ...made].slice(0, 10), last: new Date().toISOString() });
  }, [L, store, toast, write]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!began.current && fiveDue(initial)) { began.current = true; void round(); } }, [initial, round]);
  const put = (key: string, g: Lang, v: string) => setF((x) => ({ ...x, items: x.items.map((i) => (i.key === key ? { ...i, text: { ...i.text, [g]: v } } : i)) }));
  const yes = async (x: FiveItem) => { setWait(x.key); const r = await studio({ op: "apply", ui: L, why: "five", changes: LANGS.map((g) => ({ key: x.key, lang: g, to: x.text[g], sheet: x.sheet, label: x.label, from: x.now[g] })) }); setWait(""); if (!r.ok) return toast(`✗ ${r.error}`, "error"); await store({ ...live.current, items: live.current.items.filter((i) => i.key !== x.key) }); toast(t("saved"), "ok"); router.refresh(); };
  const no = (x: FiveItem) => void store({ ...f, items: f.items.filter((i) => i.key !== x.key), no: [...f.no, x.key] });
  const redo = async (x: FiveItem) => { setWait(x.key); const text = await write({ ...x, like: [] }, rules, x.text.en); setWait(""); if (!text) return toast(t("fail"), "error"); await store({ ...live.current, items: live.current.items.map((i) => (i.key === x.key ? { ...i, text } : i)) }); };
  return (
    <div className="space-y-6">
      <Card>
        <p className={cn(soft, "max-w-3xl")}>{t("lead")}</p>
        <button type="button" role="switch" aria-checked={f.on} onClick={() => void store({ ...f, on: !f.on })} className={cn(pill(f.on), "mt-5")}>{t(f.on ? "on" : "off")}</button>
        <p className="mt-6 mb-2 text-[15px] font-medium">{t("every")}</p>
        <div className="flex flex-wrap items-center gap-2">{EVERY.map((n) => <button key={n} type="button" aria-pressed={f.every === n} onClick={() => void store({ ...f, every: n })} className={cn(pill(f.every === n), "min-w-12 justify-center")}>{n}</button>)}
          <label className="flex items-center gap-2 text-[15px] sm:ml-3">{t("own")}<input key={f.every} type="number" min={1} max={31} defaultValue={f.every} onBlur={(e) => { const n = Math.min(31, Math.max(1, Math.round(Number(e.target.value)) || f.every)); if (n !== f.every) void store({ ...f, every: n }); }} className={cn(inputClass, "w-20 text-[16px]")} /></label></div>
        <p className="mt-6 mb-2 text-[15px] font-medium">{t("many")}</p><div className="flex flex-wrap gap-2">{[3, 5, 8, 10].map((n) => <button key={n} type="button" aria-pressed={f.many === n} onClick={() => void store({ ...f, many: n })} className={cn(pill(f.many === n), "min-w-12 justify-center")}>{n}</button>)}</div>
        <div className="mt-6 flex flex-wrap items-center gap-4"><button type="button" disabled={busy > 0 || f.items.length >= 10} onClick={() => void round()} className={btnPrimary}>{busy ? `${t("busy")} ${busy}/${f.many}…` : t("now")}</button><p className={cn(soft, "min-w-0 flex-1 basis-64")}>{f.on && f.last ? `${t("next")} ${new Date(Date.parse(f.last) + f.every * 86_400_000).toLocaleDateString(L, { day: "numeric", month: "long" })}. ` : ""}{t("auto")}</p></div>
      </Card>
      {!f.items.length && !busy && <p className="px-1 text-[16px] text-black/60 dark:text-white/60">{t("none")}</p>}
      {f.items.map((x) => { const bad = LANGS.flatMap((g) => findBanned(x.text[g], g, rules).map((w) => w.word)); return (
        <Card key={x.key}>
          <p className="text-[15px] text-black/60 dark:text-white/60">{groups[x.group as LibGroup] ?? x.group} · {t(x.why in T ? (x.why as "short") : "richer")}</p><h2 className="mt-1 font-display text-[1.6rem] leading-tight">{x.sheet}: {x.label}</h2>
          {x.now[L] && <p className="mt-3 text-[16px] leading-relaxed text-black/60 dark:text-white/60">{t("was")}: {x.now[L]}</p>}
          <div className="mt-4 grid gap-4 lg:grid-cols-3">{LANGS.map((g) => <label key={g} className="block min-w-0"><span className="mb-1.5 block text-[15px] font-medium">{LANG_NAME[g][L]}</span><textarea lang={g} rows={4} value={x.text[g]} onChange={(e) => put(x.key, g, e.target.value)} className={cn(textareaClass, "w-full text-[16px] leading-relaxed [field-sizing:content]")} /></label>)}</div>
          {bad.length > 0 && <p className="mt-3 text-[15px] text-red-700 dark:text-red-300">{t("ban")} {bad.join(", ")}</p>}
          <div className="mt-5 flex flex-wrap gap-2"><button type="button" disabled={!!wait} onClick={() => void yes(x)} className={btnPrimary}>{t("yes")}</button><button type="button" disabled={!!wait} onClick={() => void redo(x)} className={btnGhost}>{wait === x.key ? `${t("busy")}…` : t("redo")}</button><button type="button" disabled={!!wait} onClick={() => no(x)} className={btnGhost}>{t("no")}</button></div>
        </Card>
      ); })}
    </div>
  );
}
