"use client";
// Admin › Reports › AI rules › Prompts: the texts sent to the models with every report (owner's request, 25/12/2026). Saved in ai_gen.prompts.
import { useState } from "react";
import { normalizeReportPrompts, REPORT_ANSWER, REPORT_ASK, REPORT_EXPLAIN, REPORT_SYSTEM, type ReportPrompts } from "@/lib/ai-prompts";
import { PROMPT_LANG, PromptBox } from "./PromptBox";
import { btnPrimary, Card } from "./ui";

type L = "pl" | "en" | "it";
const w = (pl: string, en: string, it: string) => ({ pl, en, it });
const T = {
  title: w("Prompty: co dostaje model", "Prompts: what the model receives", "Prompt: che cosa riceve il modello"),
  lead: w("Te teksty dotyczą wszystkich raportów. Temat i rozdziały każdego raportu są w «Produkty»; jeśli tam wpiszesz własny «prompt systemowy», dla tego raportu wygrywa on. Dokładnie wysłany tekst zobaczysz w «Test» lub w szczegółach zamówienia.", "These texts are for all the reports. The subject and the chapters of each report are in «Products»; a «system prompt» written there wins for that report. The exact text sent is in «Test» or in the details of an order.", "Questi testi valgono per tutti i report. L'argomento e i capitoli di ogni report sono in «Prodotti»; se lì scrivi un «prompt di sistema», per quel report vince quello. Il testo esatto inviato lo vedi in «Prova» o nei dettagli di un ordine."),
  who: w("Kim jest autor («jesteś astrologiem…»)", "Who writes («you are the astrologer…»)", "Chi scrive («sei l'astrologo…»)"), ask: w("Prośba z danymi osoby", "The request, with the person's data", "La richiesta, con i dati della persona"),
  explain: w("«Wyjaśnij prosto»", "«Explain it simply»", "«Spiegamelo semplice»"), answer: w("Odpowiedzi na pytania o raport", "Answers to the questions about a report", "Risposte alle domande sul report"),
  save: w("Zapisz", "Save", "Salva"),
  b: { language: w("język klientki", "the client's language", "lingua del cliente"), voice: w("forma żeńska, męska lub neutralna", "feminine, masculine or neutral", "femminile, maschile o neutro"), brief: w("opis raportu", "what the report is about", "descrizione del report"), sections: w("rozdziały", "the chapters", "i capitoli"), min: w("najmniej słów", "fewest words", "parole minime"), max: w("najwięcej słów", "most words", "parole massime"), gift: w("dedykacja, jeśli to prezent", "dedication, if a gift", "dedica, se è un regalo"), person: w("dane osoby", "the person's data", "dati della persona"), numbers: w("obliczone liczby", "the numbers worked out", "i numeri già calcolati") },
} as const;

export function ReportPromptsCard({ L, value, onSave }: { L: L; value: unknown; onSave: (v: ReportPrompts) => void }) {
  const [v, setV] = useState(() => normalizeReportPrompts(value)), set = (k: keyof ReportPrompts) => (x: string) => setV((o) => ({ ...o, [k]: x }));
  const b = (...ks: (keyof typeof T.b)[]) => ks.map((k) => ({ k, what: T.b[k][L] }));
  return (
    <Card title={T.title[L]}>
      <p className="max-w-3xl text-sm leading-relaxed text-black/70 dark:text-white/70">{T.lead[L]}</p>
      <p className="mt-2 max-w-3xl text-sm leading-relaxed text-black/70 dark:text-white/70">{PROMPT_LANG[L]}</p>
      <div className="mt-6 space-y-8">
        <PromptBox L={L} rows={9} label={T.who[L]} value={v.system} def={REPORT_SYSTEM} onChange={set("system")} braces={b("language", "voice")} />
        <PromptBox L={L} rows={6} label={T.ask[L]} value={v.ask} def={REPORT_ASK} onChange={set("ask")} braces={b("brief", "sections", "min", "max", "gift", "person", "numbers")} need={["person", "numbers"]} />
        <PromptBox L={L} rows={5} label={T.explain[L]} value={v.explain} def={REPORT_EXPLAIN} onChange={set("explain")} braces={b("language")} />
        <PromptBox L={L} rows={8} label={T.answer[L]} value={v.answer} def={REPORT_ANSWER} onChange={set("answer")} braces={b("language")} />
      </div>
      <button type="button" onClick={() => onSave(v)} className={`${btnPrimary} mt-6`}>{T.save[L]}</button>
    </Card>
  );
}
