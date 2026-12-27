"use client";
/**
 * N95: a card opened by whoever reads, above the table: what it means in general, what it means here, and texts made for this reading, to copy or to put into what she is writing.
 * The same sheet for the cards together and for the final answer.
 */
import { useLocale } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { l } from "@/components/desk/kit";
import { Icon } from "@/components/icons/Icon";
import type { Face } from "@/components/tarot-room/kit";
import { cn } from "@/lib/cn";
import type { CardSheetData, Idea, IdeaKind } from "@/lib/live-suggest";

type G = "pl" | "en" | "it";
const T = {
  card: l("Karta", "The card", "La carta"), texts: l("Gotowe teksty", "Ready texts", "Testi pronti"), close: l("Zamknij", "Close", "Chiudi"), prev: l("Poprzednia", "Previous", "Precedente"), next: l("Następna", "Next", "Successiva"),
  general: l("Znaczenie ogólne", "Its general meaning", "Significato generale"), up: l("Gdyby była prosta", "If it were upright", "Se fosse dritta"), rev: l("Gdyby była odwrócona", "If it were reversed", "Se fosse rovesciata"), here: l("W tym miejscu rozkładu", "In this place of the spread", "In questo posto della stesa"), ways: l("Inne sposoby czytania odwróconej", "Other ways to read it reversed", "Altri modi di leggerla rovesciata"),
  love: l("Miłość", "Love", "Amore"), work: l("Praca", "Work", "Lavoro"), money: l("Pieniądze", "Money", "Soldi"), self: l("W środku", "Within", "Dentro di sé"), tip: l("Rada karty", "The advice of the card", "Il consiglio della carta"), keep: l("Zdanie do zapamiętania", "A sentence to keep", "Una frase da ricordare"), signs: l("Symbole na obrazie", "Symbols in the picture", "Simboli nell'immagine"),
  textsT: l("Ułożone z tej karty, jej miejsca, pytania i kart obok. Możesz je dowolnie zmienić.", "Made from this card, its place, the question and the cards beside it. Change them as you like.", "Costruiti da questa carta, dal suo posto, dalla domanda e dalle carte vicine. Cambiali come vuoi."), textsW: l("Ułożone z kart, które leżą na stole. Możesz je dowolnie zmienić.", "Made from the cards on the table. Change them as you like.", "Costruiti dalle carte sul tavolo. Cambiali come vuoi."),
  put: l("Wstaw do tekstu", "Put in the text", "Metti nel testo"), was: l("W tekście", "In the text", "Nel testo"), copy: l("Kopiuj", "Copy", "Copia"), copied: l("Skopiowane", "Copied", "Copiato"), other: l("Inaczej", "In other words", "Con altre parole"), none: l("Teksty pojawią się, gdy wszystkie karty będą odkryte.", "The texts appear when all the cards are open.", "I testi arrivano quando tutte le carte sono aperte."), wait: l("Szukam karty…", "Looking for the card…", "Cerco la carta…"), bad: l("Nie udało się wczytać karty.", "The card could not be loaded.", "Non riesco a caricare la carta."), again: l("Spróbuj ponownie", "Try again", "Riprova"),
  inText: l("Twój tekst: {n} słów", "Your text: {n} words", "Il tuo testo: {n} parole"), empty: l("Twój tekst jest jeszcze pusty", "Your text is still empty", "Il tuo testo è ancora vuoto"), write: l("Wróć do pisania", "Back to writing", "Torna a scrivere"), lang: l("Czytaj po", "Read in", "Leggi in"), big: l("Powiększ obraz", "Enlarge the picture", "Ingrandisci l'immagine"),
};
const KIND: Record<IdeaKind, ReturnType<typeof l>> = {
  brief: l("W dwóch zdaniach", "In two sentences", "In due frasi"), asked: l("Na jej pytanie", "About the question", "Sulla domanda"), beside: l("Z kartami obok", "With the cards beside it", "Con le carte vicine"), step: l("Z krokiem do zrobienia", "With a step to take", "Con un passo da fare"), gentle: l("Łagodnie", "Gently", "Con delicatezza"), open: l("Pytanie, które otwiera rozmowę", "A question that opens the talk", "Una domanda che apre il dialogo"), whole: l("Pełne wyjaśnienie", "The full explanation", "Spiegazione completa"),
  one: l("Wszystko w jednym zdaniu", "All in one sentence", "Tutto in una frase"), again: l("Co się powtarza", "What returns", "Che cosa si ripete"), pair: l("Dwie karty razem", "Two cards together", "Due carte insieme"), story: l("Rozdział opowieści", "A chapter of the story", "Un capitolo del racconto"), answer: l("Krótka odpowiedź", "A short answer", "Risposta breve"), answerStep: l("Odpowiedź i pierwszy krok", "The answer and a first step", "Risposta e primo passo"), steps: l("Trzy kroki", "The steps", "I passi"), time: l("Kiedy", "When", "Quando"), keep: l("Zdanie na koniec", "A closing sentence", "Una frase per chiudere"),
};
const LANGS: Record<G, string> = { pl: "Polski", en: "English", it: "Italiano" };
const kept = new Map<string, Promise<CardSheetData | null>>();
/** Everything about a card, asked once for each card and language. */
export const cardData = (n: number, lang: G, deck: string) => { const k = `${n}.${lang}.${deck}`; let p = kept.get(k); if (!p) { p = fetch(`/api/card?n=${n}&lang=${lang}&deck=${encodeURIComponent(deck)}`).then((r) => (r.ok ? (r.json() as Promise<CardSheetData>) : null), () => null).then((x) => { if (!x) kept.delete(k); return x; }); kept.set(k, p); } return p; };
export function useCard(n: number | undefined, lang: G, deck: string) {
  const [d, setD] = useState<{ k: string; v: CardSheetData | null } | null>(null), [try_, setTry] = useState(0), k = `${n}.${lang}`;
  useEffect(() => { if (!n) return; let on = true; void cardData(n, lang, deck).then((v) => { if (on) setD({ k, v }); }); return () => { on = false; }; }, [n, lang, deck, k, try_]);
  return { d: d?.k === k ? d.v : undefined, again: () => { setD(null); setTry((x) => x + 1); } };
}
const small = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-4 text-[15.5px] leading-tight transition-colors";
/** «Put it in the text» and «Copy», the same under every text. */
export function UseIt({ text, used, onUse, quiet }: { text: string; used: boolean; onUse: () => void; quiet?: boolean }) {
  const L = useLocale() as "pl", t = (k: keyof typeof T) => T[k][L] ?? T[k].en, [ok, setOk] = useState(false);
  const copy = async () => { try { await navigator.clipboard.writeText(text); setOk(true); setTimeout(() => setOk(false), 1800); } catch { /* the browser does not allow it */ } };
  return (
    <div className="mt-2.5 flex flex-wrap items-center gap-x-1 gap-y-1.5">
      <button type="button" onClick={onUse} className={cn(small, used ? "bg-[#2F7D55] text-white" : quiet ? "border border-white/25 hover:border-[#C9A46A]" : "bg-[#C9A46A] text-[#1A0A14] hover:bg-[#dcbb83]")}><Icon name={used ? "check" : "plus"} className="h-4 w-4" />{t(used ? "was" : "put")}</button>
      <button type="button" onClick={() => void copy()} className={cn(small, "hover:bg-white/10")}>{ok && <Icon name="check" className="h-4 w-4" />}<span aria-live="polite">{t(ok ? "copied" : "copy")}</span></button>
    </div>
  );
}
export function IdeaList({ list, told, used, onUse, onOther, whole }: { list: Idea[]; told: G; used: Set<string>; onUse: (s: string) => void; onOther?: () => void; whole?: boolean }) {
  const L = useLocale() as "pl", t = (k: keyof typeof T) => T[k][L] ?? T[k].en;
  if (!list.length) return <p className="py-3 text-[16px] leading-relaxed text-white/80">{t("none")}</p>;
  return (<>
    <div className="flex items-start justify-between gap-4"><p className="text-[15.5px] leading-snug text-white/75">{t(whole ? "textsW" : "textsT")}</p>{onOther && <button type="button" onClick={onOther} className="-mt-2.5 min-h-11 shrink-0 text-[15.5px] text-[#E3C98F] underline underline-offset-4">{t("other")}</button>}</div>
    <ul className="mt-3 grid gap-3">{list.map((x, i) => <li key={`${x.k}${x.of ?? ""}${x.text.slice(0, 24)}`} className="hov-two-in rounded-[18px] bg-white/7 p-4" style={{ animationDelay: `${Math.min(i, 6) * 45}ms` }}><p className="text-[15px] text-[#E3C98F]">{x.of ? `${KIND[x.k][L] ?? KIND[x.k].en}: ${x.of}` : (KIND[x.k][L] ?? KIND[x.k].en)}</p><p lang={told} className="mt-1 text-[16.5px] leading-relaxed whitespace-pre-line text-white/92">{x.text}</p><UseIt text={x.text} used={used.has(x.text)} onUse={() => onUse(x.text)} /></li>)}</ul>
  </>);
}

export type SheetPlace = { k: number; /** The name of the place, in the language of who reads. */ place: string; face?: Face; name: string; rev: boolean; /** What the place asks, and what it adds to the card (in the client's language). */ hint: string; here: string };
export function CardSheet({ p, list, deck, told, ideas, onOther, words, onUse, onGo, onClose, extra }: {
  p: SheetPlace; /** The places she can go to from here. */ list: number[]; deck: string; told: G; ideas: Idea[]; /** The same texts in other sentences. */ onOther: () => void; /** Words already in the field of this place. */ words: number; onUse: (s: string) => void; onGo: (k: number) => void; /** `used` = something was put in the text. */ onClose: (used: boolean) => void; /** The other help: a draft. */ extra?: React.ReactNode;
}) {
  const L = useLocale() as G, t = (k: keyof typeof T) => T[k][L] ?? T[k].en, [see, setSee] = useState<G>(L), [tab, setTab] = useState<"card" | "texts">(p.face ? "card" : "texts"), [used, setUsed] = useState<Set<string>>(new Set()), [big, setBig] = useState(false), shut = useRef<HTMLButtonElement>(null), roll = useRef<HTMLDivElement>(null), did = useRef(false);
  const { d, again } = useCard(p.face?.n, see, deck), { d: give } = useCard(p.face?.n, told, deck), i = list.indexOf(p.k), r = p.rev ? 1 : 0;
  const end = useRef(onClose); end.current = onClose;
  useEffect(() => { shut.current?.focus(); const k = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); end.current(did.current); } }; document.addEventListener("keydown", k, true); const o = document.body.style.overflow; document.body.style.overflow = "hidden"; return () => { document.removeEventListener("keydown", k, true); document.body.style.overflow = o; }; }, []);
  useEffect(() => { roll.current?.scrollTo({ top: 0 }); setBig(false); setTab((x) => (p.face ? x : "texts")); }, [p.k, p.face]);
  const use = (s: string) => { if (!s) return; did.current = true; setUsed((x) => new Set(x).add(s)); onUse(s); };
  // Plain functions, not components: what is open stays open when a text is put in.
  const bit = (title: string, text?: string, put?: string) => (text ? <section key={title} className="border-t border-white/14 py-4 first:border-0 first:pt-0"><h4 className="text-[15px] text-[#E3C98F]">{title}</h4><p lang={see} className="mt-1 text-[16.5px] leading-relaxed text-white/92">{text}</p>{put && <UseIt quiet text={put} used={used.has(put)} onUse={() => use(put)} />}</section> : null);
  const alt = (title: string, children: React.ReactNode) => <details key={title} className="group border-t border-white/14"><summary className="flex min-h-13 cursor-pointer list-none items-center justify-between gap-4 text-[16px] [&::-webkit-details-marker]:hidden">{title}<Icon name="plus" className="h-4 w-4 shrink-0 text-[#E3C98F] transition-transform group-open:rotate-45" /></summary><div className="pb-4">{children}</div></details>;
  const info = p.face && (d === undefined ? <p role="status" className="py-6 text-[16px] text-white/75">{t("wait")}</p> : !d ? <p role="alert" className="py-6 text-[16px] text-white/85">{t("bad")} <button type="button" onClick={again} className="min-h-11 underline underline-offset-4">{t("again")}</button></p> : (
    <div key={`${p.k}${see}`}>
      {bit(t("general"), p.rev ? d.rev : d.up, p.rev ? give?.rev : give?.up)}
      {bit(t("here"), [p.hint, see === told ? p.here : ""].filter(Boolean).join(" "), p.here)}
      {bit(t("tip"), d.tip, give?.tip)}
      {bit(t("keep"), d.keep, give?.keep)}
      {(["love", "work", "money"] as const).map((k) => alt(t(k), <><p lang={see} className="text-[16.5px] leading-relaxed text-white/92">{d[k][r]}</p>{give && <UseIt quiet text={give[k][r]!} used={used.has(give[k][r]!)} onUse={() => use(give[k][r]!)} />}</>))}
      {d.self && alt(t("self"), <><p lang={see} className="text-[16.5px] leading-relaxed text-white/92">{d.self}</p>{give?.self && <UseIt quiet text={give.self} used={used.has(give.self)} onUse={() => use(give.self)} />}</>)}
      {alt(t(p.rev ? "up" : "rev"), <p lang={see} className="text-[16.5px] leading-relaxed text-white/92">{p.rev ? d.up : d.rev}</p>)}
      {p.rev && alt(t("ways"), d.ways.filter(Boolean).map((x, j) => <p key={j} lang={see} className="mt-2 text-[16.5px] leading-relaxed text-white/92 first:mt-0">{x}</p>))}
      {d.signs.length > 0 && alt(t("signs"), <dl className="grid gap-3">{d.signs.map((x) => <div key={x.name}><dt className="text-[16.5px] text-[#F6DFA6]">{x.name}</dt><dd lang={see} className="mt-0.5 text-[16px] leading-relaxed text-white/88">{x.text}</dd></div>)}</dl>)}
    </div>));
  const arrow = (to: number, name: "prev" | "next") => { const k = list[to]; return <button type="button" disabled={k === undefined} onClick={() => k !== undefined && onGo(k)} aria-label={t(name)} className="grid h-12 w-12 shrink-0 place-items-center rounded-full hover:bg-white/10 disabled:opacity-25"><Icon name="arrow" className={cn("h-5 w-5", name === "prev" && "rotate-180")} /></button>; };
  return createPortal(
    <div role="dialog" aria-modal aria-label={p.name} className="hov-sheet-veil fixed inset-0 z-[130] flex items-stretch justify-center bg-[#0a0509]/72 text-[#FBF3E8] backdrop-blur-[3px] lg:items-center lg:p-8" onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(did.current); }}>
      <div className="hov-two-in flex w-full flex-col overflow-hidden bg-[#1d0e19] lg:max-h-[90dvh] lg:max-w-[1120px] lg:rounded-[26px] lg:ring-1 lg:ring-[#C9A46A]/40">
        <header className="flex shrink-0 items-center gap-1 px-2 pt-[calc(0.5rem+env(safe-area-inset-top))] pb-2 lg:px-5 lg:pt-4">
          {arrow(i - 1, "prev")}<p className="min-w-0 flex-1 truncate text-center text-[16.5px] text-[#E3C98F]">{p.place}</p>{arrow(i + 1, "next")}
          <button ref={shut} type="button" onClick={() => onClose(did.current)} aria-label={t("close")} className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-white/10 hover:bg-white/18"><Icon name="close" className="h-5 w-5" /></button>
        </header>
        <div ref={roll} className={cn("min-h-0 flex-1 overflow-y-auto overscroll-contain lg:grid lg:overflow-hidden", p.face ? "lg:grid-cols-[minmax(0,1fr)_minmax(0,1.02fr)]" : "lg:mx-auto lg:w-full lg:max-w-3xl")}>
          {p.face && <div className="px-5 lg:overflow-y-auto lg:overscroll-contain lg:px-8 lg:pb-8">
            <div className={cn("flex gap-5 pt-1", big && "flex-col items-center text-center")}>
              <button type="button" onClick={() => setBig(!big)} aria-pressed={big} aria-label={t("big")} className="relative shrink-0"><span aria-hidden className="absolute -inset-[18%] bg-[radial-gradient(closest-side,rgba(240,205,140,.3),transparent)]" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img key={p.k} src={p.face.img} alt="" className={cn("hov-stage-card relative rounded-[11px] bg-[#F3EEE6] object-contain ring-1 ring-[#E8C27A]/75 shadow-[0_20px_50px_-12px_rgba(0,0,0,.8)]", big ? "max-h-[62dvh] w-auto max-w-full" : "max-h-[230px] w-[122px] lg:w-[158px]")} style={p.rev ? { rotate: "180deg" } : undefined} /></button>
              <div className="min-w-0 self-center"><h3 className="font-display text-[clamp(1.75rem,6vw,2.4rem)] leading-[1.05] text-balance">{p.name}</h3>{d && d.kw.length > 0 && <p lang={see} className="mt-2.5 text-[16px] leading-snug text-white/80">{d.kw.slice(0, 5).join(", ")}</p>}{d?.core && <p lang={see} className="mt-2 font-display text-[1.2rem] leading-snug text-[#F6DFA6] italic max-sm:hidden">{d.core[r]}</p>}</div>
            </div>
            <div role="tablist" className="sticky top-0 z-10 -mx-5 mt-5 grid grid-cols-2 gap-1 bg-[#1d0e19] px-5 py-2 lg:hidden">{(["card", "texts"] as const).map((k) => <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cn("min-h-12 rounded-full text-[16px]", tab === k ? "bg-[#C9A46A] text-[#1A0A14]" : "bg-white/8")}>{t(k)}{k === "texts" && ideas.length > 0 && ` (${ideas.length})`}</button>)}</div>
            <div className={cn("pt-4 pb-6 lg:block lg:pt-6", tab !== "card" && "hidden")}>
              {told !== L && <div role="group" aria-label={t("lang")} className="mb-4 flex items-center gap-2 text-[15.5px]"><span className="text-white/75">{t("lang")}</span>{[L, told].map((g) => <button key={g} type="button" aria-pressed={see === g} onClick={() => setSee(g)} className={cn("min-h-11 rounded-full px-4", see === g ? "bg-white/18" : "hover:bg-white/10")}>{LANGS[g]}</button>)}</div>}
              {info}
            </div>
          </div>}
          <div className={cn("px-5 pb-6 lg:block lg:overflow-y-auto lg:overscroll-contain lg:px-8 lg:pb-8", p.face ? "lg:border-l lg:border-white/12" : "", p.face && tab !== "texts" && "hidden")}>
            <h3 className={cn("mb-2 font-display text-[1.7rem] leading-tight", p.face && "max-lg:hidden")}>{p.face ? t("texts") : p.name}</h3>
            <IdeaList list={ideas} told={told} used={used} onUse={use} onOther={p.face ? onOther : undefined} whole={!p.face} />
            {extra && <div className="mt-5 border-t border-white/14 pt-5">{extra}</div>}
          </div>
        </div>
        <footer className="flex shrink-0 items-center gap-4 border-t border-white/14 bg-[#170a14] px-5 pt-3 pb-[calc(0.8rem+env(safe-area-inset-bottom))] lg:px-8"><p aria-live="polite" className="min-w-0 flex-1 text-[15.5px] leading-snug text-white/80">{words ? t("inText").replace("{n}", String(words)) : t("empty")}</p><button type="button" onClick={() => onClose(true)} className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-full bg-[#C9A46A] px-5 text-[16px] text-[#1A0A14] hover:bg-[#dcbb83]"><Icon name="edit" className="h-4 w-4" />{t("write")}</button></footer>
      </div>
    </div>, document.body);
}
