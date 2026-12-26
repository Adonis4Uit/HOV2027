"use client";
/* eslint-disable @next/next/no-img-element */
// E50: where the signs of a card are. The picture is touched, a sign is chosen for that point; a ring can be dragged. Also for an own deck and for a picture that was replaced.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { CARD_SPOTS, readSpots, type OwnSign, type OwnSigns, type Spot, spotsOf, writeSpots } from "@/lib/card-spots";
import { cn } from "@/lib/cn";
import { cardName, faceChanged, faceOf } from "@/lib/deck-face";
import type { Deck } from "@/lib/decks";
import { finder } from "@/lib/find";
import { setSetting } from "@/lib/save-setting";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { Lang } from "@/lib/tarot";
import { L3Field } from "./L3Field";
import { useToast } from "./Toaster";
import { btnGhost, btnPrimary, Card, inputClass } from "./ui";

type T = Record<Lang, string>;
const l = (pl: string, en: string, it: string): T => ({ pl, en, it });
const X = {
  title: l("Znaki na kartach", "Signs on the cards", "Segni sulle carte"),
  lead: l("Kto otwiera dużą kartę, dotyka złotych kółek i czyta, co znaczy dany znak. Tu dotykasz obrazu, żeby dodać kółko, przeciągasz je na miejsce i wybierasz znak.", "Whoever opens the big card touches the gold rings and reads what each sign means. Here you touch the picture to add a ring, drag it into place and choose the sign.", "Chi apre la carta grande tocca i cerchi dorati e legge che cosa significa ogni segno. Qui tocchi l'immagine per aggiungere un cerchio, lo trascini al suo posto e scegli il segno."),
  done: l("Karty ze znakami", "Cards with signs", "Carte con i segni"), prev: l("Poprzednia karta", "Previous card", "Carta precedente"), next: l("Następna karta", "Next card", "Carta successiva"), pick: l("Karta", "Card", "Carta"),
  empty: l("Na tej karcie nie ma jeszcze kółek. Dotknij obrazu tam, gdzie jest pierwszy znak.", "There are no rings on this card yet. Touch the picture where the first sign is.", "Su questa carta non ci sono ancora cerchi. Tocca l'immagine dove c'è il primo segno."),
  here: l("Znaki tej karty", "The signs of this card", "I segni di questa carta"), choose: l("Jaki to znak?", "Which sign is it?", "Che segno è?"), find: l("Szukaj: róża, księżyc, korona…", "Search: rose, moon, crown…", "Cerca: rosa, luna, corona…"), nothing: l("Nie ma takiego znaku. Możesz go dodać niżej.", "There is no such sign. You can add it below.", "Non c'è un segno così. Puoi aggiungerlo più sotto."),
  del: l("Usuń kółko", "Remove the ring", "Togli il cerchio"), save: l("Zapisz tę kartę", "Save this card", "Salva questa carta"), saved: l("Znaki zapisane", "Signs saved", "Segni salvati"), back: l("Przywróć nasze", "Back to ours", "Rimetti i nostri"), changed: l("zmieniona przez Ciebie", "changed by you", "cambiata da te"),
  swap: l("Obraz tej karty został zamieniony, więc nasze miejsca już nie pasują. Zaznacz je na nowo.", "The picture of this card was replaced, so our places no longer match. Mark them again.", "L'immagine di questa carta è stata sostituita, quindi i nostri punti non valgono più. Segnali di nuovo."),
  own: l("Twoje znaki", "Your own signs", "I tuoi segni"), ownLead: l("Znak, którego nie ma na liście. Teksty naszych znaków poprawiasz w Studiu czytań › Małe znaki na kartach.", "A sign that is not in the list. The texts of ours are corrected in Studio of the readings › Small signs on the cards.", "Un segno che non c'è nell'elenco. I testi dei nostri si correggono in Studio delle letture › Piccoli segni sulle carte."),
  add: l("Dodaj znak", "Add a sign", "Aggiungi un segno"), name: l("Nazwa", "Name", "Nome"), text: l("Co znaczy", "What it means", "Che cosa significa"), keep: l("Zapisz znak", "Save the sign", "Salva il segno"), drop: l("Usuń znak", "Delete the sign", "Elimina il segno"), sure: l("Usunąć ten znak? Zniknie też z kart.", "Delete this sign? It also goes from the cards.", "Eliminare questo segno? Sparisce anche dalle carte."), cancel: l("Anuluj", "Cancel", "Annulla"),
};

export function DeckSigns({ deck, patches, L }: { deck: Deck; patches: Record<string, unknown>; L: Lang }) {
  const list = useMemo(() => Array.from({ length: 78 }, (_, i) => i + 1).filter((n) => faceOf(deck, n, patches)), [deck, patches]);
  const [names, setNames] = useState<[string, string][] | null>(null), [set, setSet] = useState<OwnSigns | null>(null), [n, setN] = useState(list[0] ?? 1), [draft, setDraft] = useState<Spot[] | null>(null), [at, setAt] = useState<number | null>(null), [q, setQ] = useState(""), [busy, setBusy] = useState(false), [own, setOwn] = useState<OwnSign | null>(null), box = useRef<HTMLDivElement>(null), chooser = useRef<HTMLDivElement>(null), toast = useToast();
  const read = useCallback(async (): Promise<OwnSigns | null> => { const { data, error } = await supabaseBrowser().from("site_settings").select("value").eq("key", "card_spots").maybeSingle(); return error ? null : ((data?.value ?? {}) as OwnSigns); }, []);
  const load = useCallback(() => { void fetch(`/api/signs?list=1&l=${L}`, { cache: "no-store" }).then((x) => (x.ok ? (x.json() as Promise<[string, string][]>) : null)).catch(() => null).then((r) => { if (r) setNames(r); }); void read().then((s) => setSet(s ?? {})); }, [L, read]);
  useEffect(() => { void load(); }, [load]);
  const kept = useCallback((k: number): Spot[] => { const mine = set?.decks?.[deck.slug]?.[k]; return mine !== undefined ? readSpots(mine) : faceChanged(deck, k, patches) ? [] : spotsOf(deck.slug, k); }, [set, deck, patches]);
  const now = draft ?? kept(n), mine = set?.decks?.[deck.slug]?.[n] !== undefined, src = faceOf(deck, n, patches), label = useMemo(() => new Map(names ?? []), [names]);
  const hit = finder(q), shown = (names ?? []).filter(([, x]) => !hit || hit(x)), full = list.filter((k) => kept(k).length).length;
  /** The setting is read again just before saving: another tab may have changed another card. */
  const store = async (change: (s: OwnSigns) => OwnSigns) => { setBusy(true); const cur = await read(); const next = cur && change(cur); const r = next ? await setSetting("card_spots", next) : { ok: false as const, error: "net" }; setBusy(false); if (r.ok) { setSet(next); return true; } toast(`✗ ${r.error}`, "error"); return false; };
  const keep = async (quiet?: boolean) => { if (!draft) return true; const v = writeSpots(draft.filter((s) => s[0])), ok = await store((s) => ({ ...s, decks: { ...s.decks, [deck.slug]: { ...s.decks?.[deck.slug], [n]: v } } })); if (ok) { setDraft(null); setAt(null); if (!quiet) toast(X.saved[L]); } return ok; };
  const reset = async () => { if (await store((s) => { const d = { ...s.decks?.[deck.slug] }; delete d[n]; return { ...s, decks: { ...s.decks, [deck.slug]: d } }; })) { setDraft(null); setAt(null); toast(X.saved[L]); } };
  const go = async (k: number) => { if (draft && !(await keep(true))) return; setN(k); setDraft(null); setAt(null); setQ(""); };
  const step = (d: number) => void go(list[(list.indexOf(n) + d + list.length) % list.length]!);
  const place = (e: { clientX: number; clientY: number }): [number, number] => { const r = box.current!.getBoundingClientRect(), f = (v: number) => Math.round(Math.max(2, Math.min(98, v * 100))); return [f((e.clientX - r.left) / r.width), f((e.clientY - r.top) / r.height)]; };
  const drag = (i: number) => (e: React.PointerEvent<HTMLButtonElement>) => { e.stopPropagation(); setAt(i); setQ(""); const el = e.currentTarget, id = e.pointerId; el.setPointerCapture(id); const from = [e.clientX, e.clientY] as const; let moved = false; const move = (v: PointerEvent) => { if (!moved && Math.hypot(v.clientX - from[0], v.clientY - from[1]) < 5) return; moved = true; const [x, y] = place(v); setDraft((d) => (d ?? now).map((s, j) => (j === i ? [s[0], x, y] : s))); }; const up = () => { el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up); }; el.addEventListener("pointermove", move); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up); };
  if (!list.length) return null;
  return (
    <Card>
      <h3 className="font-display text-[1.7rem] leading-tight">{X.title[L]}</h3>
      <p className="mt-2 max-w-3xl text-[15px] leading-relaxed text-black/65 dark:text-white/65">{X.lead[L]}</p>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => step(-1)} aria-label={X.prev[L]} title={X.prev[L]} className={cn(btnGhost, "w-12 px-0")}><Icon name="arrow" className="mx-auto h-4 w-4 rotate-180" /></button>
        <select aria-label={X.pick[L]} value={n} onChange={(e) => void go(Number(e.target.value))} className={cn(inputClass, "min-w-0 flex-1 sm:max-w-sm")}>{list.map((k) => <option key={k} value={k}>{cardName(k, L)}{` (${kept(k).length})`}</option>)}</select>
        <button type="button" onClick={() => step(1)} aria-label={X.next[L]} title={X.next[L]} className={cn(btnGhost, "w-12 px-0")}><Icon name="arrow" className="mx-auto h-4 w-4" /></button>
        <p className="text-[15px] text-black/65 dark:text-white/65">{X.done[L]}: {full}/{list.length}</p>
      </div>
      <div className="mt-5 grid gap-7 lg:grid-cols-[minmax(0,400px)_minmax(0,1fr)]">
        <div ref={box} onClick={(e) => { const [x, y] = place(e); setDraft([...now, ["", x, y]]); setAt(now.length); setQ(""); requestAnimationFrame(() => chooser.current?.scrollIntoView({ block: "nearest", behavior: "smooth" })); }} className="relative w-full max-w-[400px] cursor-crosshair touch-manipulation self-start overflow-hidden rounded-xl bg-black/10 select-none">
          {src && <img src={src} alt={cardName(n, L)} draggable={false} className="block w-full" />}
          {now.map((s, i) => (
            <button key={i} type="button" onPointerDown={drag(i)} onClick={(e) => e.stopPropagation()} aria-pressed={at === i} aria-label={(names ? label.get(s[0]) ?? "?" : "…")} title={(names ? label.get(s[0]) ?? "?" : "…")} style={{ left: `${s[1]}%`, top: `${s[2]}%` }} className="absolute grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 cursor-grab touch-none place-items-center active:cursor-grabbing">
              <span aria-hidden className={cn("block rounded-full shadow-[0_0_0_2px_rgba(10,6,12,.65)]", at === i ? "h-8 w-8 border-[3px] border-white" : s[0] ? "h-6 w-6 border-[2.5px] border-[#FFE3A0] bg-black/35" : "h-6 w-6 border-[2.5px] border-dashed border-white bg-black/45")} />
            </button>
          ))}
        </div>
        <div className="min-w-0">
          {faceChanged(deck, n, patches) && !mine && !!CARD_SPOTS[deck.slug]?.[n] && <p className="mb-4 rounded-xl bg-[#B08D57]/15 px-4 py-3 text-[15px] leading-relaxed">{X.swap[L]}</p>}
          <p className="text-[16px] font-medium">{X.here[L]}{mine && <span className="font-normal text-black/60 dark:text-white/60"> · {X.changed[L]}</span>}</p>
          {now.length ? <ul className="mt-3 flex flex-wrap gap-2">{now.map((s, i) => <li key={i}><button type="button" aria-pressed={at === i} onClick={() => { setAt(at === i ? null : i); setQ(""); }} className={cn("min-h-11 rounded-full border px-4 text-left text-[15px] leading-tight", at === i ? "border-[#B08D57] bg-[#B08D57]/20" : "border-black/15 dark:border-white/20")}>{(names ? label.get(s[0]) ?? "?" : "…")}</button></li>)}</ul> : <p className="mt-2 text-[15px] leading-relaxed text-black/65 dark:text-white/65">{X.empty[L]}</p>}
          {at !== null && now[at] && (
            <div ref={chooser} className="mt-5 scroll-mb-24 rounded-2xl border border-black/12 p-4 dark:border-white/15">
              <div className="flex flex-wrap items-center justify-between gap-2"><label htmlFor="sign-q" className="text-[16px] font-medium">{X.choose[L]}</label><button type="button" onClick={() => { setDraft(now.filter((_, i) => i !== at)); setAt(null); }} className={btnGhost}><Icon name="trash" className="h-4 w-4" /> {X.del[L]}</button></div>
              <input id="sign-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={X.find[L]} className={cn(inputClass, "mt-3")} />
              <ul className="mt-3 flex max-h-64 flex-wrap gap-2 overflow-y-auto overscroll-contain">{shown.map(([id, x]) => <li key={id}><button type="button" aria-pressed={now[at]![0] === id} onClick={() => setDraft(now.map((s, i) => (i === at ? [id, s[1], s[2]] : s)))} className={cn("min-h-11 rounded-full border px-4 text-left text-[15px] leading-tight", now[at]![0] === id ? "border-[#B08D57] bg-[#B08D57] text-black" : "border-black/15 hover:border-[#B08D57] dark:border-white/20")}>{x}</button></li>)}</ul>
              {names && !shown.length && <p className="mt-2 text-[15px] text-black/65 dark:text-white/65">{X.nothing[L]}</p>}
            </div>
          )}
          <div className="mt-5 flex flex-wrap gap-3">
            <button type="button" disabled={busy || !draft} onClick={() => void keep()} className={btnPrimary}><Icon name="check" className="h-4 w-4" /> {X.save[L]}</button>
            {(mine || draft) && <button type="button" disabled={busy} onClick={() => (mine ? void reset() : (setDraft(null), setAt(null)))} className={btnGhost}>{X[mine ? "back" : "cancel"][L]}</button>}
          </div>
        </div>
      </div>
      <div className="mt-8 border-t border-black/10 pt-6 dark:border-white/10">
        <div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0 flex-1 basis-64"><p className="text-[16px] font-medium">{X.own[L]}</p><p className="mt-1 text-[15px] leading-relaxed text-black/65 dark:text-white/65">{X.ownLead[L]}</p></div>{!own && <button type="button" onClick={() => setOwn({ id: `own-${Date.now().toString(36)}`, name: {}, text: {} })} className={btnGhost}><Icon name="plus" className="h-4 w-4" /> {X.add[L]}</button>}</div>
        {!own && !!set?.own?.length && <ul className="mt-3 flex flex-wrap gap-2">{set.own.map((s) => <li key={s.id}><button type="button" onClick={() => setOwn(s)} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-black/15 px-4 text-[15px] dark:border-white/20"><Icon name="edit" className="h-4 w-4" />{s.name[L] || s.name.en || s.name.pl || s.name.it}</button></li>)}</ul>}
        {own && (
          <div className="mt-4 max-w-2xl space-y-4">
            <L3Field label={X.name[L]} value={own.name} onChange={(name) => setOwn({ ...own, name })} about="name of a sign on a tarot card" max={60} />
            <L3Field label={X.text[L]} value={own.text} onChange={(text) => setOwn({ ...own, text })} about="what a sign on a tarot card means" rows={3} max={400} />
            <div className="flex flex-wrap gap-3">
              <button type="button" disabled={busy || !Object.values(own.name).some((x) => x?.trim()) || !Object.values(own.text).some((x) => x?.trim())} onClick={() => void store((s) => ({ ...s, own: [...(s.own ?? []).filter((x) => x.id !== own.id), own] })).then((ok) => { if (ok) { setOwn(null); toast(X.saved[L]); void load(); } })} className={btnPrimary}>{X.keep[L]}</button>
              <button type="button" onClick={() => setOwn(null)} className={btnGhost}>{X.cancel[L]}</button>
              {set?.own?.some((x) => x.id === own.id) && <button type="button" disabled={busy} onClick={() => { if (confirm(X.sure[L])) void store((s) => ({ ...s, own: (s.own ?? []).filter((x) => x.id !== own.id) })).then((ok) => { if (ok) { setOwn(null); void load(); } }); }} className={cn(btnGhost, "text-red-700 dark:text-red-300")}><Icon name="trash" className="h-4 w-4" /> {X.drop[L]}</button>}
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
