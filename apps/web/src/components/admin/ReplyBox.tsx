"use client";
// Ready answers: pick one, it is filled in with the client's data and in the client's language; copy it or open it in the e-mail program.
// Nothing is sent from here. Administrators can change the texts (all three languages), add new ones and go back to the default ones.
import { useLocale } from "next-intl";
import { useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import { fillReply, REPLY_DEFAULT, replyTitle, type ReplyLang, type ReplyTemplate } from "@/lib/reply-templates";
import { setSetting } from "@/lib/save-setting";
import { ThreeTones } from "./ThreeTones";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card, inputClass, labelClass, textareaClass } from "./ui";

const L = {
  pl: { title: "Gotowe odpowiedzi", pick: "Wybierz odpowiedź", lang: "Język", subject: "Temat", body: "Treść", copy: "Kopiuj", copied: "Skopiowano", mail: "Otwórz w poczcie", edit: "Zmień szablony", back: "Gotowe", save: "Zapisz szablony", saved: "Zapisano", reset: "Przywróć domyślne", add: "Nowa", del: "Usuń", name: "Nazwa (tylko dla Ciebie)", vars: "Słowa w nawiasach wypełniają się same: {name} {number} {total} {tracking}", miss: "Brakuje: uzupełnij przed wysłaniem", none: "Nowa odpowiedź" },
  en: { title: "Ready answers", pick: "Choose an answer", lang: "Language", subject: "Subject", body: "Text", copy: "Copy", copied: "Copied", mail: "Open in e-mail", edit: "Change the templates", back: "Done", save: "Save the templates", saved: "Saved", reset: "Back to default", add: "New", del: "Delete", name: "Name (only for you)", vars: "Words in braces fill in by themselves: {name} {number} {total} {tracking}", miss: "Missing: fill in before sending", none: "New answer" },
  it: { title: "Risposte pronte", pick: "Scegli una risposta", lang: "Lingua", subject: "Oggetto", body: "Testo", copy: "Copia", copied: "Copiato", mail: "Apri nella posta", edit: "Cambia i modelli", back: "Fatto", save: "Salva i modelli", saved: "Salvato", reset: "Torna ai predefiniti", add: "Nuova", del: "Elimina", name: "Nome (solo per te)", vars: "Le parole tra graffe si riempiono da sole: {name} {number} {total} {tracking}", miss: "Manca: completa prima di inviare", none: "Nuova risposta" },
} as const;
const LANGS: ReplyLang[] = ["pl", "en", "it"];

export function ReplyBox({ initial, email, lang, vars, canEdit }: { initial: ReplyTemplate[]; email: string; /** The client's language. */ lang: string; vars: Record<string, string>; canEdit: boolean }) {
  const loc = useLocale();
  const t = L[(loc in L ? loc : "en") as keyof typeof L];
  const toast = useToast();
  const [list, setList] = useState(initial);
  const [id, setId] = useState("");
  const [l, setL] = useState<ReplyLang>(LANGS.includes(lang as ReplyLang) ? (lang as ReplyLang) : "pl");
  const [edit, setEdit] = useState(false);
  const [mine, setMine] = useState<{ subject: string; body: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const cur = list.find((x) => x.id === id) ?? null;
  const filled = useMemo(() => (cur ? { subject: fillReply(cur.text[l].subject, vars), body: fillReply(cur.text[l].body, vars) } : null), [cur, l, vars]);
  const out = mine ?? filled;
  const missing = cur ? ["name", "number", "total", "tracking"].filter((k) => `${cur.text[l].subject} ${cur.text[l].body}`.includes(`{${k}}`) && !vars[k]) : [];
  const patch = (p: Partial<ReplyTemplate>) => setList((a) => a.map((x) => (x.id === id ? { ...x, ...p } : x)));
  const text = (p: Partial<{ subject: string; body: string }>) => cur && patch({ text: { ...cur.text, [l]: { ...cur.text[l], ...p } } });
  const save = async (next: ReplyTemplate[]) => { setBusy(true); const r = await setSetting("reply_templates", next); setBusy(false); toast(r.ok ? t.saved : (r.error ?? "error"), r.ok ? "ok" : "error"); };
  return (
    <Card title={t.title} action={canEdit ? <button type="button" onClick={() => { setEdit((x) => !x); setMine(null); }} className="min-h-9 text-xs text-black/55 underline underline-offset-4 dark:text-white/55">{edit ? t.back : t.edit}</button> : undefined}>
      <div className="flex gap-2">
        <select aria-label={t.pick} value={id} onChange={(e) => { setId(e.target.value); setMine(null); }} className={cn(inputClass, "min-w-0 flex-1")}>
          <option value="">{t.pick}…</option>
          {list.map((x) => <option key={x.id} value={x.id}>{replyTitle(x, loc)}</option>)}
        </select>
        {edit && <button type="button" onClick={() => { const n: ReplyTemplate = { id: `t${Date.now().toString(36)}`, title: { pl: L.pl.none, en: L.en.none, it: L.it.none }, text: { pl: { subject: "", body: "" }, en: { subject: "", body: "" }, it: { subject: "", body: "" } } }; setList((a) => [...a, n]); setId(n.id); }} className={btnGhost}>+ {t.add}</button>}
      </div>
      {cur && out && (
        <div className="mt-4 space-y-3">
          <div role="group" aria-label={t.lang} className="flex gap-1.5">{LANGS.map((x) => <button key={x} type="button" aria-pressed={x === l} onClick={() => { setL(x); setMine(null); }} className={cn("h-10 w-12 rounded-md border text-xs uppercase", x === l ? "border-[#B08D57] bg-[#B08D57] text-white" : "border-black/10 dark:border-white/15")}>{x}</button>)}</div>
          {edit && <label className="block"><span className={labelClass}>{t.name}</span><input value={cur.title[loc as ReplyLang] ?? ""} maxLength={80} onChange={(e) => patch({ title: { ...cur.title, [loc]: e.target.value } })} className={inputClass} /></label>}
          <label className="block"><span className={labelClass}>{t.subject}</span><input value={edit ? cur.text[l].subject : out.subject} onChange={(e) => (edit ? text({ subject: e.target.value }) : setMine({ ...out, subject: e.target.value }))} className={inputClass} /></label>
          <label className="block"><span className={labelClass}>{t.body}</span><textarea rows={10} value={edit ? cur.text[l].body : out.body} onChange={(e) => (edit ? text({ body: e.target.value }) : setMine({ ...out, body: e.target.value }))} className={textareaClass} /></label>
          {edit ? <p className="text-xs text-black/50 dark:text-white/50">{t.vars}</p> : missing.length > 0 && <p role="status" className="text-xs text-amber-700 dark:text-amber-300">{t.miss}: {missing.map((k) => `{${k}}`).join(" ")}</p>}
          {!edit && <ThreeTones text={out.body} lang={l} onPick={(b) => setMine({ ...out, body: b })} />}
          {!edit && (
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => void navigator.clipboard.writeText(out.body).then(() => toast(t.copied, "ok"), () => undefined)} className={btnPrimary}>{t.copy}</button>
              {email && <a href={`mailto:${email}?subject=${encodeURIComponent(out.subject)}&body=${encodeURIComponent(out.body)}`} className={btnGhost}>{t.mail}</a>}
            </div>
          )}
        </div>
      )}
      {edit && (
        <div className="mt-4 flex flex-wrap gap-2 border-t border-black/5 pt-4 dark:border-white/10">
          <button type="button" disabled={busy} onClick={() => void save(list)} className={btnPrimary}>{t.save}</button>
          {cur && <button type="button" onClick={() => { setList((a) => a.filter((x) => x.id !== id)); setId(""); }} className={btnGhost}>{t.del}</button>}
          <button type="button" disabled={busy} onClick={() => { setList(REPLY_DEFAULT); setId(""); void save([]); }} className={btnGhost}>{t.reset}</button>
        </div>
      )}
    </Card>
  );
}
