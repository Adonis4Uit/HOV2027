"use client";
/** The astrologer's table (idea E19): cards, numbers, Matrix and sky of the person beside the sheet; a touch puts a piece into the text. */
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";
import { cardGroups, type Group, type Laid, type Person, sheetGroups, tableCards, tableSheet } from "@/lib/reading-table";
import type { Lang } from "@/lib/tarot";
import { l, pill, soft, useL } from "./studio/kit";
import { btnGhost, btnPrimary, inputClass } from "./ui";

export type TableSpread = { id: string; room: "classic" | "couture"; name: string; n: number; duo?: boolean };
export type Tab = "cards" | "number" | "matrix" | "sky";
const T = {
  cards: l("Karty", "Cards", "Carte"), number: l("Liczby", "Numbers", "Numeri"), matrix: l("Matryca", "Matrix", "Matrice"), sky: l("Niebo", "Sky", "Cielo"),
  life: l("Życie", "Life", "Vita"), style: l("Styl i ubrania", "Style and clothes", "Stile e vestiti"), put: l("Wstaw", "Insert", "Inserisci"), done: l("Wstawione", "Inserted", "Inserito"), all: l("Wstaw wszystko", "Insert all", "Inserisci tutto"),
  wait: l("Czytam…", "Reading…", "Sto leggendo…"), fail: l("Nie udało się przeczytać.", "It could not be read.", "Non è stato possibile leggere."), again: l("Spróbuj ponownie", "Try again", "Riprova"), noDate: l("Do tego potrzebna jest data urodzenia, a w zamówieniu jej nie ma.", "This needs the date of birth, which is not in the order.", "Serve la data di nascita, che nell'ordine non c'è."),
  noHour: l("Bez godziny i miejsca urodzenia nie ma ascendentu ani domów astrologicznych.", "Without the hour and the place of birth there is no Ascendant and no astrological houses.", "Senza l'ora e il luogo di nascita mancano l'Ascendente e le case astrologiche."),
  spread: l("Rozkład", "Spread", "Stesa"), draw: l("Rozłóż karty", "Lay the cards", "Stendi le carte"), redraw: l("Rozłóż od nowa", "Lay them again", "Stendi di nuovo"), q: l("Pytanie", "Question", "Domanda"), pick: l("Karty z Twojego stołu", "The cards on your own table", "Le carte sul tuo tavolo"), rev: l("odwrócona", "reversed", "rovesciata"), read: l("Czytaj te karty", "Read these cards", "Leggi queste carte"), twice: l("Ta sama karta jest dwa razy.", "The same card is there twice.", "La stessa carta c'è due volte."),
  main: l("Najważniejsze", "The main points", "I punti principali"), brief: l("W skrócie", "In short", "In breve"), open: l("Na początek", "To begin", "Per cominciare"), most: l("Najważniejsza myśl", "The main thought", "Il pensiero principale"), steps: l("Małe kroki", "Small steps", "Piccoli passi"), whole: l("Rozkład jako całość", "The spread as a whole", "La stesa nel suo insieme"), answer: l("Odpowiedź", "The answer", "La risposta"), ties: l("Jak karty rozmawiają", "How the cards talk", "Come si parlano le carte"),
} as const;
const deal = (n: number) => { const a = Array.from({ length: 78 }, (_, i) => i + 1); for (let i = 0; i < n; i++) { const j = i + Math.floor(Math.random() * (78 - i)); [a[i], a[j]] = [a[j]!, a[i]!]; } return a.slice(0, n).map((x) => ({ n: x, rev: Math.random() < 0.3 })); };

export function AstroTable({ who, lang, first, spreads, cards, question, onPut, view }: { /** Only to read: nothing to insert into (the card of a client). */ view?: boolean; who: Person; /** Language of the reading. */ lang: Lang; first: Tab; spreads: TableSpread[]; cards: string[]; question: string; onPut: (md: string) => void }) {
  const L = useL(), t = (k: keyof typeof T) => T[k][L], g = (k: keyof typeof T) => T[k][lang];
  const [tab, setTab] = useState<Tab>(first), [couture, setCouture] = useState(false), [groups, setGroups] = useState<Record<string, Group[]>>({}), [bad, setBad] = useState(false), [bump, setBump] = useState(0), [used, setUsed] = useState<string[]>([]), side = couture ? "couture" : "classic";
  const list = spreads.filter((s) => s.room === side), [pickId, setPickId] = useState<Record<string, string>>({}), plan = list.find((s) => s.id === pickId[side]) ?? list.find((s) => s.n === 3) ?? list[0], [q, setQ] = useState(question.slice(0, 240)), [hand, setHand] = useState<{ n: number; rev: boolean }[]>([]), [own, setOwn] = useState(false), [busy, setBusy] = useState(false);
  const key = `${tab}.${side}.${lang}`, now = groups[key], cache = useRef(groups); cache.current = groups;
  useEffect(() => {
    if (tab === "cards" || !who.date || cache.current[key]) return;
    let off = false; setBad(false);
    tableSheet(tab, who, couture, lang).then((s) => { if (!off) setGroups((v) => ({ ...v, [key]: sheetGroups(s, { main: g("main"), brief: g("brief"), open: g("open"), most: g("most"), steps: g("steps") }) })); }, () => { if (!off) setBad(true); });
    return () => { off = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, bump, who.date]);
  const lay = async (c: { n: number; rev: boolean }[]) => {
    if (!plan) return; setHand(c); setBusy(true); setBad(false);
    try { const l0: Laid = { room: side, spread: plan.id, cards: c, q, ...(plan.duo ? { names: ["A", "B"] } : {}) }, r = await tableCards(l0, lang); setGroups((v) => ({ ...v, [key]: cardGroups(r, { cards: g("cards"), whole: g("whole"), answer: g("answer"), ties: g("ties"), steps: g("steps") }) })); setUsed((u) => u.filter((x) => !x.startsWith(key))); } catch { setBad(true); }
    setBusy(false);
  };
  const put = (id: string, md: string) => { onPut(md); setUsed((u) => [...u, id]); }, laid = plan ? (hand.length === plan.n ? hand : Array.from({ length: plan.n }, (_, i) => hand[i] ?? { n: i + 1, rev: false })) : [], twice = new Set(laid.map((c) => c.n)).size !== laid.length;
  return (
    <div className="min-w-0">
      <div className="flex flex-wrap gap-2">{(["cards", "number", "matrix", "sky"] as const).map((k) => <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)} className={pill(tab === k)}>{t(k)}</button>)}</div>
      <div className="mt-2 flex flex-wrap gap-2">{([false, true] as const).map((c) => <button key={String(c)} type="button" aria-pressed={couture === c} onClick={() => setCouture(c)} className={pill(couture === c)}>{t(c ? "style" : "life")}</button>)}</div>
      {tab === "cards" && plan && (
        <div className="mt-5 space-y-3">
          <label className="block text-[15px]">{t("spread")}<select value={plan.id} onChange={(e) => { setPickId({ ...pickId, [side]: e.target.value }); setHand([]); }} className={cn(inputClass, "mt-1.5 w-full text-[16px]")}>{list.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.n})</option>)}</select></label>
          <label className="block text-[15px]">{t("q")}<input data-no-ai value={q} maxLength={240} onChange={(e) => setQ(e.target.value)} className={cn(inputClass, "mt-1.5 w-full text-[16px]")} /></label>
          <div className="flex flex-wrap gap-2"><button type="button" disabled={busy} onClick={() => void lay(deal(plan.n))} className={btnPrimary}>{busy ? t("wait") : t(now ? "redraw" : "draw")}</button><button type="button" aria-expanded={own} onClick={() => setOwn(!own)} className={btnGhost}>{t("pick")}</button></div>
          {own && <div className="space-y-2 rounded-xl border border-black/10 p-3 dark:border-white/15">
            {laid.map((c, i) => <div key={i} className="flex items-center gap-2"><span className="w-6 shrink-0 text-[15px] tabular-nums">{i + 1}.</span><select aria-label={`${t("cards")} ${i + 1}`} value={c.n} onChange={(e) => setHand(laid.map((x, j) => (j === i ? { ...x, n: Number(e.target.value) } : x)))} className={cn(inputClass, "w-auto min-w-0 flex-1 text-[16px]")}>{cards.map((n, j) => <option key={j} value={j + 1}>{n}</option>)}</select><button type="button" aria-pressed={c.rev} onClick={() => setHand(laid.map((x, j) => (j === i ? { ...x, rev: !x.rev } : x)))} className={cn(pill(c.rev), "shrink-0 px-3")}>{t("rev")}</button></div>)}
            {twice && <p role="alert" className="text-[15px] text-red-700 dark:text-red-300">{t("twice")}</p>}
            <button type="button" disabled={busy || twice} onClick={() => void lay(laid)} className={btnPrimary}>{t("read")}</button>
          </div>}
        </div>
      )}
      {tab !== "cards" && !who.date && <p className={cn("mt-6", soft)}>{t("noDate")}</p>}
      {tab === "sky" && who.date && !(who.time && who.city) && <p className={cn("mt-5", soft)}>{t("noHour")}</p>}
      {bad && <p role="alert" className="mt-5 text-[15px]">{t("fail")} {tab !== "cards" && <button type="button" onClick={() => setBump(bump + 1)} className="min-h-11 underline underline-offset-4">{t("again")}</button>}</p>}
      {tab !== "cards" && who.date && !now && !bad && <p role="status" className={cn("mt-6", soft)}>{t("wait")}</p>}
      {now?.map((x) => { const ids = x.blocks.map((b) => `${key}.${x.k}.${b.k}`); return (
        <section key={x.k} className="mt-7">
          <div className="flex items-center justify-between gap-3"><h3 className="font-display text-[20px] leading-tight">{x.title}</h3>{!view && x.blocks.length > 1 && <button type="button" onClick={() => { onPut(x.blocks.map((b) => b.md).join("\n\n")); setUsed((u) => [...u, ...ids]); }} className="min-h-11 shrink-0 text-[15px] underline underline-offset-4">{t("all")}</button>}</div>
          <ul className="mt-1 divide-y divide-black/[0.07] dark:divide-white/10">{x.blocks.map((b, i) => <Row key={b.k} b={b} on={used.includes(ids[i]!)} put={view ? undefined : () => put(ids[i]!, b.md)} words={{ put: t("put"), done: t("done") }} />)}</ul>
        </section>); })}
    </div>
  );
}
function Row({ b, on, put, words }: { b: Group["blocks"][number]; on: boolean; put?: () => void; words: { put: string; done: string } }) {
  const [open, setOpen] = useState(false);
  return (
    <li className="flex gap-3 py-3">
      {b.img && <span className="relative mt-1 h-[72px] w-12 shrink-0 overflow-hidden rounded-[5px]"><Image src={b.img} alt="" fill sizes="48px" className="object-cover" /></span>}
      <div className="min-w-0 flex-1">
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="block w-full text-left"><span className="block text-[15px] leading-snug font-medium">{b.label}{b.title && <span className="font-normal text-black/60 dark:text-white/60"> · {b.title}</span>}</span><span className={cn("mt-1 text-[15px] leading-relaxed text-black/65 dark:text-white/65", open ? "block" : "line-clamp-3")}>{b.text}</span></button>
        {!!b.swatch?.length && <span aria-hidden className="mt-2 flex gap-1.5">{b.swatch.map((c) => <span key={c} className="h-5 w-5 rounded-full ring-1 ring-black/10 dark:ring-white/20" style={{ background: c }} />)}</span>}
      </div>
      {put && <button type="button" onClick={put} aria-label={`${on ? words.done : words.put}: ${b.label}`} title={on ? words.done : words.put} className={cn("mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full border", on ? "border-[#B08D57] bg-[#B08D57]/15 text-[#8A6A33] dark:text-[#e6c98c]" : "border-black/15 hover:border-[#B08D57] dark:border-white/20")}><Icon name={on ? "check" : "plus"} className="h-5 w-5" /></button>}
    </li>
  );
}
