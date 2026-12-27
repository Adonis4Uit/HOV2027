"use client";
/** N94: the draft of the AI at the live table. It stays apart until the reader takes it, can be asked again, and shows exactly what was sent. */
import { useLocale } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { l } from "@/components/desk/kit";
import { Icon } from "@/components/icons/Icon";
import { aiErrText, askAi } from "@/lib/ai-client";
import { cn } from "@/lib/cn";
import { DRAFT_BAD, type DraftAsk, draftClean, draftPrompt } from "@/lib/live-draft";

const T = {
  go: l("Przygotuj szkic", "Prepare a draft", "Prepara una bozza"), cont: l("Dokończ mój tekst", "Finish my text", "Completa il mio testo"), wait: l("Czytam karty i przygotowuję…", "Reading the cards and preparing…", "Leggo le carte e preparo…"), again: l("Teraz pyta inny model…", "Asking another model…", "Chiedo a un altro modello…"), title: l("Szkic, widzisz go tylko Ty", "Draft, only you see it", "Bozza, la vedi solo tu"),
  use: l("Wstaw do pola", "Put it in the field", "Metti nel campo"), other: l("Inaczej", "Another one", "Un'altra"), short: l("Krócej", "Shorter", "Più breve"), long: l("Dłużej", "Longer", "Più lunga"), no: l("Odrzuć", "Discard", "Scarta"), stop: l("Przerwij", "Stop", "Ferma"), sent: l("Co zostało wysłane do AI", "What was sent to the AI", "Che cosa è stato mandato all'IA"), by: l("Odpowiedział: {m}", "Answered by {m}", "Ha risposto: {m}"),
};
type Got = { text: string; sent: string; model: string };
export function Draft({ ask, lang, off, onUse, writing }: { /** Everything the AI has to know, gathered at the moment of asking. */ ask: () => Omit<DraftAsk, "size" | "not">; lang: "pl" | "en" | "it"; off?: boolean; onUse: (text: string, whole: boolean) => void; /** There is already something in the field. */ writing: boolean }) {
  const L = useLocale() as "pl", t = (k: keyof typeof T) => T[k][L] ?? T[k].en, [st, setSt] = useState<"" | "wait" | "again">(""), [got, setGot] = useState<Got | null>(null), [bad, setBad] = useState(""), [sent, setSent] = useState(""), [mine, setMine] = useState(false), run = useRef(0), box = useRef<HTMLDivElement>(null);
  useEffect(() => () => { run.current += 1; }, []);
  useEffect(() => { if (got || bad) box.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [got, bad]);
  const go = async (size: DraftAsk["size"], not?: string) => {
    const id = ++run.current, a = ask(), text = draftPrompt({ ...a, size, not }), skip: string[] = []; let err = "";
    setSt("wait"); setBad(""); setSent(text); setMine(!!a.mine);
    for (let i = 0; i < 3; i++) {
      const r = await askAi("write", [{ role: "user", content: text }], lang, undefined, { place: "text", plain: true, live: true, maxTokens: 5000, skip }); if (id !== run.current) return;
      if (!r.ok) { err = r.error; break; } const ok = draftClean(r.reply, lang);
      if (ok) { setGot({ text: ok, sent: text, model: r.real || r.model }); setSt(""); return; }
      skip.push(r.model); setSt("again");
    }
    setSt(""); setBad(err ? aiErrText(err) : (DRAFT_BAD[L] ?? DRAFT_BAD.en));
  };
  const btn = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-white/25 px-4 text-[15.5px] leading-tight hover:border-[#C9A46A] disabled:opacity-50", show = sent && <details className="group mt-3"><summary className="inline-flex min-h-10 cursor-pointer list-none items-center gap-2 text-[15px] text-white/75 hover:text-white [&::-webkit-details-marker]:hidden"><Icon name="plus" className="h-4 w-4 transition-transform group-open:rotate-45" />{t("sent")}</summary><pre className="mt-1 max-h-72 overflow-y-auto rounded-[14px] bg-black/35 p-4 font-sans text-[14.5px] leading-relaxed whitespace-pre-wrap text-white/80">{sent}</pre></details>;
  return (
    <div ref={box}>
      {st ? <div className="flex min-h-12 items-center gap-3 rounded-[16px] bg-[#C9A46A]/15 px-4 text-[15.5px]"><span aria-hidden className="h-3 w-3 shrink-0 animate-[hov-pulse_1.2s_ease-in-out_infinite] rounded-full bg-[#F0D9A4]" /><span role="status" className="min-w-0 flex-1">{t(st)}</span><button type="button" onClick={() => { run.current += 1; setSt(""); }} className="min-h-11 shrink-0 underline underline-offset-4">{t("stop")}</button></div>
        : got ? <div className="hov-two-in rounded-[18px] border border-[#C9A46A]/45 bg-[#C9A46A]/12 p-4"><p className="text-[15px] text-[#F0D9A4]">{t("title")}</p><p lang={lang} className="mt-1.5 text-[16.5px] leading-relaxed whitespace-pre-line">{got.text}</p>
          <div className="mt-3.5 flex flex-wrap gap-2"><button type="button" onClick={() => { onUse(got.text, mine); setGot(null); setSent(""); }} className={cn(btn, "border-transparent bg-[#C9A46A] text-[#1A0A14] hover:bg-[#dcbb83]")}>{t("use")}</button><button type="button" onClick={() => void go("normal", got.text)} className={btn}>{t("other")}</button><button type="button" onClick={() => void go("short", got.text)} className={btn}>{t("short")}</button><button type="button" onClick={() => void go("long", got.text)} className={btn}>{t("long")}</button><button type="button" onClick={() => { setGot(null); setSent(""); }} className={btn}>{t("no")}</button></div>
          {show}<p className="mt-1 text-[14.5px] text-white/60">{t("by").replace("{m}", got.model)}</p></div>
        : <button type="button" disabled={off} onClick={() => void go("normal")} className={btn}><Icon name="star" className="h-4 w-4 text-[#E8C27A]" />{t(writing ? "cont" : "go")}</button>}
      {bad && !st && <div role="alert" className="mt-2.5 text-[15.5px] leading-snug text-[#F3A7A0]">{bad}{show}</div>}
    </div>
  );
}
