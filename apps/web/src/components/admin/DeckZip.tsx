"use client";
// E9: a whole deck from a ZIP. The pictures are read here in the browser, each goes to its box by its name; what is doubtful is placed by hand. Nothing reaches the site before «Publish».
import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { cardName, faceOf } from "@/lib/deck-face";
import { cardNo, type DeckPic, RULE, sortDeck, suitName, zipPictures } from "@/lib/deck-files";
import type { Deck } from "@/lib/decks";
import { uploadImage } from "@/lib/files/upload";
import { SUITS } from "@/lib/minor";
import type { Lang } from "@/lib/tarot";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card } from "./ui";

type T = Record<Lang, string>;
const l = (pl: string, en: string, it: string): T => ({ pl, en, it });
const X = {
  title: l("78 kart z pliku ZIP", "78 cards from a ZIP", "78 carte da un file ZIP"),
  lead: l("Wybierz ZIP albo same obrazy. Karty poznaję po nazwie: numer («00»–«77»), kod («cups-01», «major-13») albo słowa po polsku, angielsku i włosku («Królowa Kielichów.jpg»). Wystarczą też same 22 Arkana Wielkie. Nic nie trafia na stronę, dopóki nie naciśniesz «Opublikuj».", "Choose a ZIP or the pictures themselves. I recognise the cards from the name: a number («00»–«77»), a code («cups-01», «major-13») or words in Polish, English and Italian («Queen of Cups.jpg»). The 22 Major Arcana alone are enough too. Nothing reaches the site until you press «Publish».", "Scegli uno ZIP oppure le immagini. Riconosco le carte dal nome: un numero («00»–«77»), un codice («cups-01», «major-13») o le parole in polacco, inglese e italiano («Regina di Coppe.jpg»). Bastano anche i soli 22 Arcani Maggiori. Niente arriva sul sito finché non premi «Pubblica»."),
  pick: l("Wybierz ZIP lub obrazy", "Choose a ZIP or pictures", "Scegli ZIP o immagini"), reading: l("Otwieram…", "Opening…", "Apro…"), majors: l("Arkana Wielkie", "Major Arcana", "Arcani Maggiori"), aside: l("Do położenia ręcznie", "To place by hand", "Da mettere a mano"), asideLead: l("Przeciągnij obraz na jego miejsce albo dotknij obrazu, a potem miejsca.", "Drag a picture onto its box, or touch the picture and then the box.", "Trascina l'immagine sulla sua casella, oppure toccala e poi tocca la casella."),
  order: l("Numery 22–77 to po kolei", "The numbers 22–77 are, in order", "I numeri 22–77 sono, in ordine"), eight: l("Numer 8 to", "Number 8 is", "Il numero 8 è"), strength: l("Moc (talie angielskie)", "Strength (English decks)", "La Forza (mazzi inglesi)"), justice: l("Sprawiedliwość (Marsylia)", "Justice (Marseille)", "La Giustizia (Marsiglia)"), weak: l("Obwódka przerywana = poznana tylko po numerze: spójrz na nią.", "A dashed border = recognised only by its number: have a look.", "Bordo tratteggiato = riconosciuta solo dal numero: dalle un'occhiata."),
  publish: l("Opublikuj karty", "Publish the cards", "Pubblica le carte"), up: l("Wgrywam", "Uploading", "Carico"), clear: l("Zacznij od nowa", "Start again", "Ricomincia"), have: l("kart gotowych", "cards ready", "carte pronte"), noSlug: l("Najpierw podaj adres i nazwę talii.", "Give the deck an address and a name first.", "Prima scrivi l'indirizzo e il nome del mazzo."), none: l("W tym pliku nie ma obrazów JPG, PNG ani WebP.", "There are no JPG, PNG or WebP pictures in this file.", "In questo file non ci sono immagini JPG, PNG o WebP."), done: l("Karty wgrane. Zapisuję talię.", "Cards uploaded. Saving the deck.", "Carte caricate. Salvo il mazzo."), off: l("Zdejmij", "Take off", "Togli"), empty: l("puste", "empty", "vuota"), back: l("Rewers", "Back", "Retro"), cover: l("Okładka", "Cover", "Copertina"), fail: l("Nie udało się:", "It did not work:", "Non è riuscito:"),
};
type Slot = number | "back" | "cover";
type Pic = DeckPic & { url: string; id: number };
let count = 0;

export function DeckZip({ deck, L, onPublish }: { deck: Pick<Deck, "slug" | "cards" | "builtin" | "back" | "cover">; L: Lang; onPublish: (p: { cards: Record<string, string>; back?: string; cover?: string }) => Promise<void> }) {
  const [pics, setPics] = useState<Pic[]>([]), [rule, setRule] = useState(RULE), [hand, setHand] = useState<Map<number, Slot | null>>(new Map()), [held, setHeld] = useState<number | null>(null), [busy, setBusy] = useState(""), input = useRef<HTMLInputElement>(null), toast = useToast(), urls = useRef<string[]>([]);
  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), []);
  const { at, aside, weak } = useMemo(() => {
    const free = pics.filter((p) => !hand.has(p.id)), s = sortDeck(free, rule), at = new Map<Slot, Pic>(s.cards as Map<Slot, Pic>), aside = [...(s.aside as Pic[])];
    for (const [id, slot] of hand) { const p = pics.find((x) => x.id === id); if (!p) continue; if (slot === null) aside.push(p); else { const was = at.get(slot); if (was) aside.push(was); at.set(slot, p); } }
    return { at, aside, weak: s.weak };
  }, [pics, rule, hand]);
  const add = async (files: File[]) => {
    setBusy(X.reading[L]);
    try {
      const got: DeckPic[] = []; for (const f of files) { if (/\.zip$/i.test(f.name)) got.push(...(await zipPictures(f))); else if (/^image\/(jpeg|png|webp)$/.test(f.type)) got.push({ name: f.name, blob: f }); }
      if (!got.length) toast(X.none[L], "error");
      setPics((v) => [...v, ...got.map((g) => { const url = URL.createObjectURL(g.blob); urls.current.push(url); return { ...g, url, id: ++count }; })].slice(0, 300));
    } catch { toast(X.none[L], "error"); }
    setBusy("");
  };
  const lay = (slot: Slot, id: number | null) => { if (id === null) return; setHand((m) => new Map(m).set(id, slot)); setHeld(null); };
  const publish = async () => {
    if (!deck.slug) return toast(X.noSlug[L], "error");
    const cards: Record<string, string> = {}, out: { cards: Record<string, string>; back?: string; cover?: string } = { cards }, all = [...at]; let n = 0;
    for (const [slot, p] of all) {
      setBusy(`${X.up[L]} ${++n}/${all.length}…`);
      const ext = p.blob.type.split("/")[1]!.replace("jpeg", "jpg"), r = await uploadImage(`decks/${deck.slug}/${typeof slot === "number" ? String(slot).padStart(2, "0") : slot}-${Date.now().toString(36)}.${ext}`, new File([p.blob], `card.${ext}`, { type: p.blob.type }));
      if (!r.ok) { setBusy(""); return toast(`${X.fail[L]} ${p.name}: ${r.error}`, "error"); }
      if (typeof slot === "number") cards[String(slot)] = r.url; else out[slot] = r.url;
    }
    toast(X.done[L], "ok"); await onPublish(out); setPics([]); setHand(new Map()); setBusy("");
  };
  const Box = ({ slot, name }: { slot: Slot; name: string }) => {
    const p = at.get(slot), now = typeof slot === "number" ? faceOf(deck, slot, {}) : slot === "back" ? (deck.back?.startsWith("#") ? null : deck.back) : deck.cover, src = p?.url ?? now;
    return (
      <li className="min-w-0">
        <button type="button" aria-label={`${name}: ${p ? p.name : now ? "✓" : X.empty[L]}`} aria-pressed={!!p && held === p.id} onClick={() => (held !== null ? lay(slot, held) : p && setHeld(p.id))} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const id = Number(e.dataTransfer.getData("text/plain")); if (id) lay(slot, id); }}
          draggable={!!p} onDragStart={(e) => p && e.dataTransfer.setData("text/plain", String(p.id))}
          className={cn("relative block aspect-[2/3] w-full overflow-hidden rounded-lg border-2 bg-black/[0.04] dark:bg-white/[0.06]", p ? (weak.has(slot) ? "border-dashed border-[#B08D57]" : "border-emerald-600/70") : now ? "border-transparent" : "border-dashed border-black/20 dark:border-white/20", held !== null && "hover:border-[#B08D57]", p && held === p.id && "ring-4 ring-[#B08D57]/60")}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {src ? <img src={src} alt="" loading="lazy" className={cn("h-full w-full object-cover", !p && "opacity-55")} /> : <span className="grid h-full place-items-center text-[14px] text-black/45 dark:text-white/45">{X.empty[L]}</span>}
        </button>
        <p className="mt-1 text-[14px] leading-tight">{name}</p>
      </li>
    );
  };
  const minors = Array.from({ length: 56 }, (_, i) => i + 23), ready = Array.from({ length: 78 }, (_, i) => i + 1).filter((n) => at.has(n) || faceOf(deck, n, {})).length, bare = weak.size > 0, grid = "mt-3 grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-7", two = "mt-3 grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-6 xl:grid-cols-[repeat(11,minmax(0,1fr))]";
  return (
    <Card>
      <h3 className="font-display text-[1.7rem] leading-tight">{X.title[L]}</h3><p className="mt-2 max-w-3xl text-[15px] leading-relaxed text-black/65 dark:text-white/65">{X.lead[L]}</p>
      <input ref={input} type="file" multiple hidden accept=".zip,application/zip,image/jpeg,image/png,image/webp" onChange={(e) => { const f = Array.from(e.target.files ?? []); e.target.value = ""; if (f.length) void add(f); }} />
      <div onDragOver={(e) => e.preventDefault()} onDrop={(e) => { if (!e.dataTransfer.files.length) return; e.preventDefault(); void add(Array.from(e.dataTransfer.files)); }} className="mt-4 flex flex-wrap items-center gap-3"><button type="button" disabled={!!busy} onClick={() => input.current?.click()} className={btnGhost}>{busy || X.pick[L]}</button><span className="text-[15px] tabular-nums">{ready}/78 {X.have[L]}</span>{pics.length > 0 && <button type="button" disabled={!!busy} onClick={() => { setPics([]); setHand(new Map()); setHeld(null); }} className={btnGhost}>{X.clear[L]}</button>}{at.size > 0 && <button type="button" disabled={!!busy} onClick={() => void publish()} className={cn(btnPrimary, "sm:ml-auto")}>{X.publish[L]} ({at.size})</button>}</div>
      {bare && <div className="mt-5 grid gap-4 rounded-xl bg-[#B08D57]/[0.08] p-4 lg:grid-cols-2"><p className="text-[15px] lg:col-span-2">{X.weak[L]}</p>
        <div><p className="mb-2 text-[15px] font-medium">{X.eight[L]}</p><div className="flex flex-wrap gap-2">{(["strength", "justice"] as const).map((k) => <button key={k} type="button" aria-pressed={rule.eight === k} onClick={() => setRule({ ...rule, eight: k })} className={cn("min-h-11 rounded-full border px-4 text-[15px]", rule.eight === k ? "border-[#B08D57] bg-[#B08D57]/15" : "border-black/15 dark:border-white/20")}>{X[k][L]}</button>)}</div></div>
        {pics.some((p) => /(^|\D)(2[2-9]|[3-7]\d)\D/.test(p.name)) && <div><p className="mb-2 text-[15px] font-medium">{X.order[L]}</p><div className="flex flex-wrap gap-2">{rule.suits.map((s, i) => <button key={s} type="button" onClick={() => setRule({ ...rule, suits: rule.suits.map((x, j) => (j === i ? rule.suits[(i + 1) % 4]! : j === (i + 1) % 4 ? s : x)) })} className="min-h-11 rounded-full border border-black/15 px-4 text-[15px] dark:border-white/20">{i + 1}. {suitName(s)[L]} ›</button>)}</div></div>}</div>}
      {aside.length > 0 && <div className="mt-6"><p className="text-[16px] font-medium">{X.aside[L]} ({aside.length})</p><p className="mt-1 text-[15px] text-black/65 dark:text-white/65">{X.asideLead[L]}</p><ul className="mt-3 flex gap-3 overflow-x-auto pb-3" data-lenis-prevent>{aside.map((p) => <li key={p.id} className="w-24 shrink-0"><button type="button" draggable aria-pressed={held === p.id} onDragStart={(e) => e.dataTransfer.setData("text/plain", String(p.id))} onClick={() => setHeld(held === p.id ? null : p.id)} className={cn("block aspect-[2/3] w-full overflow-hidden rounded-lg", held === p.id && "ring-4 ring-[#B08D57]")}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={p.url} alt="" className="h-full w-full object-cover" /></button><p className="mt-1 truncate text-[14px]" title={p.name}>{p.name.split("/").pop()}</p></li>)}</ul></div>}
      {held !== null && <div className="sticky bottom-3 z-20 mt-4 flex flex-wrap items-center gap-3 rounded-2xl border border-black/10 bg-white p-3 shadow-xl dark:border-white/15 dark:bg-[#1C1A20]"><span className="min-w-0 flex-1 truncate px-2 text-[15px]">{pics.find((p) => p.id === held)?.name}</span><button type="button" onClick={() => { setHand((m) => new Map(m).set(held, null)); setHeld(null); }} className={btnGhost}>{X.off[L]}</button></div>}
      <p className="mt-7 text-[16px] font-medium">{X.majors[L]}</p><ul className={two}>{[22, ...Array.from({ length: 21 }, (_, i) => i + 1)].map((n) => <Box key={n} slot={n} name={cardName(n, L)} />)}</ul>
      {SUITS.map((s) => <div key={s} className="mt-7"><p className="text-[16px] font-medium">{suitName(s)[L]}</p><ul className={grid}>{minors.filter((n) => n >= cardNo(s, 1) && n <= cardNo(s, 14)).map((n) => <Box key={n} slot={n} name={cardName(n, L)} />)}</ul></div>)}
      <ul className={cn(grid, "mt-7")}><Box slot="back" name={X.back[L]} /><Box slot="cover" name={X.cover[L]} /></ul>
    </Card>
  );
}
