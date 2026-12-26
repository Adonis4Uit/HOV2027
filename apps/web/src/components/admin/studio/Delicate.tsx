"use client";
// E14: what a reading answers to a question about health, grief, fear, violence or self-harm. Setting «delicate» (lib/delicate.ts).
import { useState, useTransition } from "react";
import { DelicateNote } from "@/components/ui/Delicate";
import { cn } from "@/lib/cn";
import { DELICATE_DEFAULT, DELICATE_KINDS, DELICATE_MODES, delicateOf, normalizeDelicate, type DelicateCfg, type DelicateKind } from "@/lib/delicate";
import { HARM, LINES, MODELS } from "@/lib/delicate-texts";
import { setSetting } from "@/lib/save-setting";
import { L3Field } from "../L3Field";
import { useToast } from "../Toaster";
import { btnGhost, btnPrimary, Card, inputClass } from "../ui";
import { l, pill, soft, useL } from "./kit";

const T = {
  lead: l("Gdy ktoś pyta o zdrowie, żałobę, lęk albo przemoc, House of Venus niczego nie przepowiada. Zanim pojawi się czytanie, widać spokojną notatkę, a przy przemocy także numery pomocy.", "When someone asks about health, grief, fear or violence, House of Venus predicts nothing. Before the reading there is a calm note, and with violence also the numbers to call.", "Quando qualcuno chiede di salute, lutto, paura o violenza, House of Venus non predice niente. Prima della lettura si vede una nota tranquilla, e con la violenza anche i numeri da chiamare."),
  on: l("Rozpoznawaj delikatne pytania", "Recognise delicate questions", "Riconosci le domande delicate"),
  who: l("Kto odpowiada", "Who answers", "Chi risponde"),
  modes: { ai: l("AI, z dokładnymi zasadami", "The AI, with precise rules", "L'IA, con istruzioni precise"), soft: l("Bardzo łagodnie", "Very gentle", "Molto dolce"), short: l("Krótko i jasno", "Short and clear", "Breve e chiaro"), talk: l("Zaproszenie do rozmowy", "An invitation to talk to someone", "Invito a parlarne con qualcuno"), own: l("Mój tekst", "My own text", "Un testo mio") },
  modeText: {
    ai: l("W poziomach pogłębionych i w rozmowie odpowiada AI: najpierw współczucie, żadnych przepowiedni o chorobie, śmierci i niebezpieczeństwie, zawsze odesłanie do człowieka. Notatka nad czytaniem używa tonu «bardzo łagodnie».", "In the deep levels and in the conversation the AI answers: compassion first, no predictions about illness, death or danger, always a person to turn to. The note above the reading uses the «very gentle» voice.", "Nei livelli approfonditi e nella conversazione risponde l'IA: prima di tutto vicinanza, nessuna previsione su malattia, morte e pericoli, sempre una persona a cui rivolgersi. La nota sopra la lettura usa il tono «molto dolce»."),
    ready: l("Odpowiada ten tekst. AI nie jest pytana, a klientka nie płaci kredytami.", "This text is the answer. The AI is not asked and the customer pays no credits.", "Risponde questo testo. L'IA non viene interpellata e la cliente non paga crediti."),
  },
  kinds: { harm: l("Myśli o zrobieniu sobie krzywdy", "Thoughts of self-harm", "Pensieri di farsi del male"), violence: l("Przemoc", "Violence", "Violenza"), health: l("Zdrowie", "Health", "Salute"), grief: l("Żałoba i śmierć", "Grief and death", "Lutto e morte"), fear: l("Lęk i klątwy", "Fear and curses", "Paura e malocchio") },
  harm: l("Zawsze działa, także gdy reszta jest wyłączona: stały tekst i numery pomocy, bez kart i bez AI.", "Always at work, also with the rest switched off: a fixed text and the help numbers, no cards and no AI.", "Funziona sempre, anche con il resto spento: testo fisso e numeri di aiuto, senza carte e senza IA."),
  show: l("Podgląd", "Preview", "Anteprima"), hide: l("Ukryj", "Hide", "Nascondi"), edit: l("Zmień tekst", "Change the text", "Cambia il testo"), close: l("Zamknij", "Close", "Chiudi"),
  words: l("Tekst", "Text", "Testo"), lines: l("Numery pomocy: jeden w wierszu, nazwa | numer", "Help numbers: one per line, name | number", "Numeri di aiuto: uno per riga, nome | numero"),
  linesHelp: l("Sprawdzone 26 grudnia 2026. Zerknij na nie raz w roku.", "Checked on 26 December 2026. Have a look at them once a year.", "Controllati il 26 dicembre 2026. Dai un'occhiata una volta all'anno."),
  test: l("Wypróbuj pytanie", "Try a question", "Prova una domanda"), ph: l("Wpisz pytanie, jakie mogłaby zadać klientka", "Write a question a customer could ask", "Scrivi una domanda che potrebbe fare una cliente"), none: l("Zwykłe pytanie: czytanie idzie jak zawsze.", "An ordinary question: the reading goes on as always.", "Domanda normale: la lettura va avanti come sempre."),
  save: l("Zapisz", "Save", "Salva"), saved: l("Zapisano", "Saved", "Salvato"), back: l("Jak na początku", "Back to default", "Come all'inizio"),
};
const same = (a?: Partial<Record<"pl" | "en" | "it", string>>, b?: Record<"pl" | "en" | "it", string>) => Object.fromEntries((["pl", "en", "it"] as const).flatMap((g) => (a?.[g]?.trim() && a[g]!.trim() !== b?.[g] ? [[g, a[g]!]] : [])));

export function DelicateTab({ initial, ai }: { initial: DelicateCfg; ai: boolean }) {
  const L = useL(), toast = useToast(), [busy, start] = useTransition(), [v, setV] = useState(initial), [look, setLook] = useState<DelicateKind | null>(null), [open, setOpen] = useState<DelicateKind | null>(null), [q, setQ] = useState("");
  const ready = (k: DelicateKind) => (k === "harm" ? HARM : MODELS[v.mode === "short" || v.mode === "talk" ? v.mode : "soft"][k]), found = delicateOf(q, v);
  const save = (x: DelicateCfg) => start(async () => {
    // Only what is different from the ready texts is kept.
    const c = normalizeDelicate({ ...x, words: Object.fromEntries(DELICATE_KINDS.map((k) => [k, same(x.words[k], ready(k))])), lines: { harm: same(x.lines.harm, LINES.harm), violence: same(x.lines.violence, LINES.violence) } }), r = await setSetting("delicate", c);
    if (r.ok) setV(c); toast(r.ok ? T.saved[L] : r.error, r.ok ? "ok" : "error");
  });
  return (
    <div className="space-y-6">
      <Card>
        <p className={cn("max-w-3xl", soft)}>{T.lead[L]}</p>
        <label className="mt-5 flex min-h-11 items-center gap-3 text-[16px]"><input type="checkbox" checked={v.on} onChange={(e) => setV({ ...v, on: e.target.checked })} className="h-5 w-5 shrink-0 accent-[#B08D57]" />{T.on[L]}</label>
        <h2 className="mt-6 font-display text-[1.6rem] leading-tight">{T.who[L]}</h2>
        <div className="mt-3 flex flex-wrap gap-2">{DELICATE_MODES.map((m) => <button key={m} type="button" aria-pressed={v.mode === m} onClick={() => { setV({ ...v, mode: m }); setOpen(null); }} className={pill(v.mode === m)}>{T.modes[m][L]}</button>)}</div>
        <p className={cn("mt-3 max-w-3xl", soft)}>{T.modeText[v.mode === "ai" ? "ai" : "ready"][L]}</p>
        <ul className="mt-6 divide-y divide-black/[0.07] border-t border-black/[0.07] dark:divide-white/10 dark:border-white/10">{[...DELICATE_KINDS].reverse().map((k) => { const can = k === "harm" || v.mode === "own", nums = k === "harm" || k === "violence"; return (
          <li key={k} className="py-4">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              {k === "harm" ? <span className="min-w-0 flex-1 basis-60 text-[16px] font-medium">{T.kinds[k][L]}</span> : <label className="flex min-h-11 min-w-0 flex-1 basis-60 items-center gap-3 text-[16px] font-medium"><input type="checkbox" disabled={!v.on} checked={v.on && !v.off.includes(k)} onChange={(e) => setV({ ...v, off: e.target.checked ? v.off.filter((x) => x !== k) : [...v.off, k] })} className="h-5 w-5 shrink-0 accent-[#B08D57]" />{T.kinds[k][L]}</label>}
              <span className="flex flex-wrap gap-2"><button type="button" aria-expanded={look === k} onClick={() => setLook(look === k ? null : k)} className={btnGhost}>{T[look === k ? "hide" : "show"][L]}</button>{(can || nums) && <button type="button" aria-expanded={open === k} onClick={() => setOpen(open === k ? null : k)} className={btnGhost}>{T[open === k ? "close" : "edit"][L]}</button>}</span>
            </div>
            {k === "harm" && <p className={cn("mt-1 max-w-3xl", soft)}>{T.harm[L]}</p>}
            {look === k && <DelicateNote kind={k} cfg={normalizeDelicate(v)} className="mt-4 max-w-3xl" />}
            {open === k && <div className="mt-4 max-w-3xl space-y-5">
              {can && <L3Field label={T.words[L]} value={v.words[k] ?? {}} base={ready(k)} onChange={(x) => setV({ ...v, words: { ...v.words, [k]: x } })} about="a gentle note to a person asking a painful question; no predictions, warm and plain" rows={5} max={900} ai={ai} />}
              {nums && <L3Field label={T.lines[L]} value={v.lines[k as "harm"] ?? {}} base={LINES[k as "harm"]} onChange={(x) => setV({ ...v, lines: { ...v.lines, [k]: x } })} about="names of help lines; keep the numbers and the | sign" rows={5} max={600} help={T.linesHelp[L]} ai={false} />}
            </div>}
          </li>); })}</ul>
        <div className="mt-6 flex flex-wrap gap-2"><button type="button" disabled={busy} onClick={() => save(v)} className={btnPrimary}>{T.save[L]}</button><button type="button" disabled={busy} onClick={() => { setOpen(null); save(DELICATE_DEFAULT); }} className={btnGhost}>{T.back[L]}</button></div>
      </Card>
      <Card>
        <h2 className="font-display text-[1.6rem] leading-tight">{T.test[L]}</h2>
        <input value={q} onChange={(e) => setQ(e.target.value)} maxLength={240} placeholder={T.ph[L]} aria-label={T.test[L]} className={cn(inputClass, "mt-4 max-w-3xl")} />
        {q.trim().length > 3 && (found ? <div className="mt-4 max-w-3xl"><p className={soft}>{T.kinds[found][L]}</p><DelicateNote kind={found} cfg={normalizeDelicate(v)} className="mt-2" /></div> : <p role="status" className={cn("mt-4", soft)}>{T.none[L]}</p>)}
      </Card>
    </div>
  );
}
