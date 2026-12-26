"use client";
// Admin, «Many at once», texts and cards (F8): the change is shown line by line, before and after, and only the ticked lines are saved.
import { useState, useTransition } from "react";
import { Link } from "@/i18n/navigation";
import { manyCards, manyTexts, saveManyCards, saveManyTexts } from "@/lib/actions/many";
import { cardName, suitOf } from "@/lib/deck-face";
import { cn } from "@/lib/cn";
import { type CardAsk, CARD_FIELDS, type CardField, type L3p, type ManyItem } from "@/lib/many";
import { field, l, LANG_NAME, LANGS, pill, soft, useL } from "../studio/kit";
import { useToast } from "../Toaster";
import { btnGhost, btnPrimary, Card, inputClass } from "../ui";

const T = {
  find: l("Szukaj", "Find", "Cerca"), to: l("Wpisz zamiast tego", "Write instead", "Scrivi al suo posto"), whole: l("Tylko całe słowa", "Whole words only", "Solo parole intere"), same: l("Wielkie litery muszą się zgadzać", "Capital letters must match", "Maiuscole uguali"), langs: l("W językach", "In these languages", "In queste lingue"), look: l("Pokaż, co się zmieni", "Show what will change", "Mostra che cosa cambia"), busy: l("Szukam…", "Looking…", "Cerco…"),
  none: l("Nic się nie zmieni.", "Nothing would change.", "Non cambierebbe niente."), n: l("Zaznaczone: {a} z {b}", "Ticked: {a} of {b}", "Spuntati: {a} su {b}"), cap: l("Widać pierwszych {n}. Zapisz je, a potem poszukaj jeszcze raz.", "You see the first {n}. Save them, then look again.", "Vedi i primi {n}. Salvali, poi cerca di nuovo."), all: l("Zaznacz wszystko", "Tick all", "Spunta tutto"), no: l("Odznacz wszystko", "Untick all", "Togli tutte le spunte"), save: l("Zapisz zaznaczone", "Save the ticked", "Salva quelli spuntati"), saving: l("Zapisuję…", "Saving…", "Salvo…"), done: l("Zmienione: {n}", "Changed: {n}", "Cambiati: {n}"), err: l("Nie udało się. Spróbuj jeszcze raz.", "It did not work. Try again.", "Non è riuscito. Riprova."), short: l("Wpisz co najmniej dwie litery i coś innego w drugim polu.", "Write at least two letters, and something different in the second field.", "Scrivi almeno due lettere, e qualcosa di diverso nel secondo campo."), undo: l("Każdą zmianę możesz cofnąć w Dziś, Zmiany.", "Every change can be undone in Today, Changes.", "Ogni modifica si può annullare in Oggi, Modifiche."), log: l("Otwórz", "Open", "Apri"),
  cards: l("Karty", "Cards", "Carte"), major: l("Arkana Wielkie", "Major Arcana", "Arcani Maggiori"), text: l("Który tekst", "Which text", "Quale testo"), how: l("Co zrobić", "What to do", "Che cosa fare"), end: l("Zdanie na końcu", "Sentence at the end", "Frase alla fine"), pickN: l("Wybrane karty: {n}", "Cards chosen: {n}", "Carte scelte: {n}"),
  H: { swap: l("Zamień słowo", "Replace a word", "Sostituisci una parola"), end: l("Dopisz zdanie na końcu", "Add a sentence at the end", "Aggiungi una frase alla fine"), back: l("Wróć do gotowego tekstu", "Back to the ready text", "Torna al testo pronto") },
  F: { up: l("Znaczenie, prosta", "Meaning, upright", "Significato, dritta"), rev: l("Znaczenie, odwrócona", "Meaning, reversed", "Significato, rovesciata"), loveUp: l("Miłość, prosta", "Love, upright", "Amore, dritta"), loveRev: l("Miłość, odwrócona", "Love, reversed", "Amore, rovesciata"), workUp: l("Praca, prosta", "Work, upright", "Lavoro, dritta"), workRev: l("Praca, odwrócona", "Work, reversed", "Lavoro, rovesciata"), moneyUp: l("Pieniądze, prosta", "Money, upright", "Soldi, dritta"), moneyRev: l("Pieniądze, odwrócona", "Money, reversed", "Soldi, rovesciata"), self: l("Co mówi o mnie", "What it says about me", "Che cosa dice di me"), tip: l("Rada", "Advice", "Consiglio") } satisfies Record<CardField, ReturnType<typeof l>>,
  suits: { cups: l("Kielichy", "Cups", "Coppe"), wands: l("Buławy", "Wands", "Bastoni"), pentacles: l("Denary", "Pentacles", "Denari"), swords: l("Miecze", "Swords", "Spade") } as Record<string, ReturnType<typeof l>>,
};
/** The two texts with only the part that differs marked. */
function Pair({ a, b }: { a: string; b: string }) {
  let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++;
  let j = 0; while (j < a.length - i && j < b.length - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
  const cut = (s: string) => { const from = Math.max(0, i - 70), to = Math.min(s.length, s.length - j + 70); return [from ? "…" : "", s.slice(from, i), s.slice(i, s.length - j), s.slice(s.length - j, to), to < s.length ? "…" : ""] as const; };
  const row = (s: string, now: boolean) => { const [p, x, m, y, e] = cut(s); return <p className={cn("text-[15px] leading-relaxed [overflow-wrap:anywhere]", !now && "text-black/55 dark:text-white/55")}>{p}{x}{m && (now ? <mark className="rounded bg-emerald-600/15 px-0.5 text-inherit">{m}</mark> : <s className="rounded bg-red-600/10 px-0.5">{m}</s>)}{y}{e}</p>; };
  return <div className="space-y-1">{row(a, false)}{row(b, true)}</div>;
}
export function ManyWords({ kind }: { kind: "texts" | "cards" }) {
  const L = useL(), toast = useToast(), [busy, go] = useTransition(), [find, setFind] = useState(""), [to, setTo] = useState(""), [whole, setWhole] = useState(true), [same, setSame] = useState(false), [langs, setLangs] = useState<L3p[]>([L]);
  const [items, setItems] = useState<ManyItem[] | null>(null), [total, setTotal] = useState(0), [on, setOn] = useState<Set<string>>(new Set()), [cards, setCards] = useState<number[]>([]), [f, setF] = useState<CardField>("up"), [how, setHow] = useState<CardAsk["how"]>("swap"), [end, setEnd] = useState<Partial<Record<L3p, string>>>({}), [asked, setAsked] = useState<CardAsk | { swap: { find: string; to: string; whole: boolean; same: boolean }; langs: L3p[] } | null>(null);
  const flip = <X,>(a: X[], x: X) => (a.includes(x) ? a.filter((y) => y !== x) : [...a, x]), clear = () => setItems(null);
  const look = () => go(async () => {
    const swap = { find, to, whole, same }, ask = kind === "texts" ? { swap, langs } : { cards, field: f, langs, how, swap, end };
    const r = kind === "texts" ? await manyTexts(ask as { swap: typeof swap; langs: L3p[] }) : await manyCards(ask as CardAsk);
    if (!r.ok) { toast(r.error === "words" ? T.short[L] : T.err[L], "error"); return; }
    setAsked(ask as CardAsk); setItems(r.items); setTotal("total" in r ? (r.total as number) : r.items.length); setOn(new Set(r.items.map((x) => x.id)));
  });
  const save = () => go(async () => {
    if (!asked) return; const ids = [...on], r = kind === "texts" ? await saveManyTexts({ ...(asked as { swap: { find: string; to: string }; langs: L3p[] }), ids }) : await saveManyCards(asked as CardAsk, ids);
    toast(r.ok ? T.done[L].replace("{n}", String(r.n)) : T.err[L], r.ok ? "ok" : "error"); if (r.ok) setItems(null);
  });
  const chip = (x: number) => <button key={x} type="button" aria-pressed={cards.includes(x)} onClick={() => { clear(); setCards(flip(cards, x)); }} className={cn("min-h-10 rounded-full border px-3 text-[14px] leading-tight", cards.includes(x) ? "border-[#B08D57] bg-[#B08D57]/12" : "border-black/10 dark:border-white/15")}>{cardName(x, L)}</button>;
  const groups: [string, number[]][] = [[T.major[L], Array.from({ length: 22 }, (_, i) => i + 1)], ...[23, 37, 51, 65].map((a) => [T.suits[suitOf(a)!.suit]?.[L] ?? "", Array.from({ length: 14 }, (_, i) => a + i)] as [string, number[]])];
  return (
    <div className="space-y-5">
      <Card>
        {kind === "cards" && <div className="mb-6 space-y-5">
          <div><p className={field}>{T.cards[L]} <span className="font-normal text-black/50 dark:text-white/50">{T.pickN[L].replace("{n}", String(cards.length))}</span></p>
            <div className="divide-y divide-black/[0.06] rounded-xl border border-black/10 dark:divide-white/10 dark:border-white/15">{groups.map(([n, xs]) => { const full = xs.every((x) => cards.includes(x)), some = xs.filter((x) => cards.includes(x)).length; return <details key={n} className="group px-4 py-1"><summary className="flex min-h-12 cursor-pointer items-center justify-between gap-3 text-[15px]"><span>{n}{some ? ` (${some})` : ""}</span><button type="button" onClick={(e) => { e.preventDefault(); clear(); setCards(full ? cards.filter((x) => !xs.includes(x)) : [...new Set([...cards, ...xs])]); }} className="min-h-11 text-[15px] underline underline-offset-4">{full ? T.no[L] : T.all[L]}</button></summary><div className="flex flex-wrap gap-1.5 pb-4">{xs.map(chip)}</div></details>; })}</div>
          </div>
          <label className="block max-w-md"><span className={field}>{T.text[L]}</span><select value={f} onChange={(e) => { clear(); setF(e.target.value as CardField); }} className={cn(inputClass, "h-12")}>{CARD_FIELDS.map((k) => <option key={k} value={k}>{T.F[k][L]}</option>)}</select></label>
          <div><p className={field}>{T.how[L]}</p><div className="flex flex-wrap gap-2">{(["swap", "end", "back"] as const).map((k) => <button key={k} type="button" aria-pressed={how === k} onClick={() => { clear(); setHow(k); }} className={pill(how === k)}>{T.H[k][L]}</button>)}</div></div>
        </div>}
        {(kind === "texts" || how === "swap") && <><div className="grid gap-4 md:grid-cols-2"><label className="block"><span className={field}>{T.find[L]}</span><input value={find} maxLength={200} onChange={(e) => { clear(); setFind(e.target.value); }} className={cn(inputClass, "h-12")} /></label><label className="block"><span className={field}>{T.to[L]}</span><input value={to} maxLength={400} onChange={(e) => { clear(); setTo(e.target.value); }} className={cn(inputClass, "h-12")} /></label></div>
          <div className="mt-4 flex flex-wrap gap-2"><button type="button" aria-pressed={whole} onClick={() => { clear(); setWhole(!whole); }} className={pill(whole)}>{T.whole[L]}</button><button type="button" aria-pressed={same} onClick={() => { clear(); setSame(!same); }} className={pill(same)}>{T.same[L]}</button></div></>}
        <div className="mt-5"><p className={field}>{T.langs[L]}</p><div className="flex flex-wrap gap-2">{LANGS.map((x) => <button key={x} type="button" aria-pressed={langs.includes(x)} onClick={() => { clear(); setLangs(flip(langs, x)); }} className={pill(langs.includes(x))}>{LANG_NAME[x][L]}</button>)}</div></div>
        {kind === "cards" && how === "end" && <div className="mt-5 grid gap-4 md:grid-cols-3">{LANGS.filter((x) => langs.includes(x)).map((x) => <label key={x} className="block"><span className={field}>{T.end[L]} ({x.toUpperCase()})</span><input value={end[x] ?? ""} maxLength={300} onChange={(e) => { clear(); setEnd({ ...end, [x]: e.target.value }); }} className={cn(inputClass, "h-12")} /></label>)}</div>}
        <button type="button" disabled={busy || !langs.length || (kind === "cards" && !cards.length)} onClick={look} className={cn(btnPrimary, "mt-6 !h-12 !px-6")}>{busy && !items ? T.busy[L] : T.look[L]}</button>
      </Card>
      {items && (!items.length ? <Card><p className="text-[16px]">{T.none[L]}</p></Card> : <>
        <Card>
          <div className="mb-2 flex flex-wrap items-center gap-x-5 gap-y-1"><p className="font-display text-2xl">{T.n[L].replace("{a}", String(on.size)).replace("{b}", String(items.length))}</p><button type="button" onClick={() => setOn(on.size === items.length ? new Set() : new Set(items.map((x) => x.id)))} className="min-h-11 text-[15px] underline underline-offset-4">{on.size === items.length ? T.no[L] : T.all[L]}</button></div>
          {total > items.length && <p className={cn(soft, "mb-2")}>{T.cap[L].replace("{n}", String(items.length))}</p>}
          <ul className="divide-y divide-black/[0.06] dark:divide-white/10">{items.map((x) => <li key={x.id}><label className="flex cursor-pointer gap-4 py-4"><input type="checkbox" checked={on.has(x.id)} onChange={() => { const n = new Set(on); if (n.has(x.id)) n.delete(x.id); else n.add(x.id); setOn(n); }} className="mt-1 h-5 w-5 shrink-0 accent-[#B08D57]" /><span className="min-w-0 flex-1"><Pair a={x.before} b={x.after} /><span className={cn("mt-1 block text-[13px] text-black/50 [overflow-wrap:anywhere] dark:text-white/50", kind === "texts" && "font-mono text-xs")}>{x.name}, {x.lang.toUpperCase()}</span></span></label></li>)}</ul>
        </Card>
        <div className="sticky bottom-4 z-20 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl border border-[#C6A15B]/50 bg-white/95 p-3 pl-5 shadow-[0_18px_40px_-18px_rgba(0,0,0,0.45)] backdrop-blur dark:bg-[#1a181d]/95"><p className={cn(soft, "min-w-0 flex-1 basis-56")}>{T.undo[L]} <Link href="/admin/today?tab=log" className="underline underline-offset-4">{T.log[L]}</Link></p><button type="button" onClick={() => setItems(null)} className={cn(btnGhost, "!h-12")}>✕</button><button type="button" disabled={busy || !on.size} onClick={save} className={cn(btnPrimary, "!h-12 !px-6")}>{busy ? T.saving[L] : T.save[L]}</button></div>
      </>)}
    </div>
  );
}
