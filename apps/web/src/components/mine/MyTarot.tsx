"use client";
/** N91 (switch «tarotLog»): Account › My tarot readings and its HOV APP twin. Every reading made in the two reading rooms: found, opened again with its paid texts, noted, printed, thrown away. */
import { Speak } from "@/components/ui/Speak";
import dynamic from "next/dynamic";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { useOracle } from "@/components/matrix/OracleProvider";
import { type Kept, layout } from "@/components/tarot-room/kit";
import { TarotPdfButton } from "@/components/tarot-room/TarotPdfButton";
import { useFeature } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import type { Gate } from "@/lib/app-access";
import { cn } from "@/lib/cn";
import { deckRatio, isClassic, isPrinted } from "@/lib/decks";
import { finder } from "@/lib/find";
import { lightUrl } from "@/lib/light-img";
import type { Item } from "@/lib/my-items";
import { grown, type Room, type SpreadPos } from "@/lib/spreads";
import { pickLang } from "@/lib/tarot";
import { deepOuts, readAgain, type TarotLog, useTarotLog } from "@/lib/tarot-log";
import { openSpreads, type TarotRooms } from "@/lib/tarot-rooms";
import { track } from "@/lib/track";
import { GOLD_BTN, Kept as Where, lineOf } from "./kit";

const ReadingRoom = dynamic(() => import("@/components/tarot-room/ReadingRoom").then((m) => m.ReadingRoom), { ssr: false });
type Row = Item<TarotLog>;
type Face = { n: number; name: string; img: string };
const FILTERS = ["", "fav", "deep", "note", "classic", "couture"] as const;
const PAGE = 12, deckKey = (x: TarotLog) => (x.room === "couture" ? "couture|" : `classic|${x.deck ?? ""}`);

/** The names and pictures of the decks these readings were made with. */
function useDecks(keys: string[], lang: string) {
  const [all, setAll] = useState<Record<string, Map<number, Face>>>({}), id = keys.join(",");
  useEffect(() => {
    let on = true;
    for (const k of id.split(",").filter(Boolean)) { const [room, deck] = k.split("|"); void fetch(`/api/tarot-read?room=${room}&deck=${encodeURIComponent(deck ?? "")}&lang=${lang}`).then((r) => (r.ok ? r.json() : [])).then((f: Face[]) => { if (on && Array.isArray(f)) setAll((x) => ({ ...x, [k]: new Map(f.map((c) => [c.n, c])) })); }).catch(() => {}); }
    return () => { on = false; };
  }, [id, lang]);
  return all;
}

/** The table of a reading, small: the real cards in their places. */
function Table({ x, pos, faces, ratio, contain }: { x: TarotLog; pos: SpreadPos[] | null; faces?: Map<number, Face>; ratio: number; contain: boolean }) {
  const W = 900, H = 630, cards = x.drawn, spots = pos ?? cards.slice(0, 5).map((_, i): SpreadPos => ({ x: i * 0.62, y: 0, name: { pl: "", en: "", it: "" }, hint: { pl: "", en: "", it: "" } })), l = layout(spots, W - 84, H - 72, ratio, 310);
  return (
    <span aria-hidden className="relative block w-full self-start overflow-hidden rounded-[18px] bg-[radial-gradient(80%_100%_at_50%_30%,#54193c,#2a0f22_62%,#1a0b15)]" style={{ aspectRatio: `${W}/${H}` }}>
      {l.spots.map((s, i) => { const c = cards[i], f = c && faces?.get(c.n); return c && (
        <span key={i} className="absolute overflow-hidden rounded-[3px] bg-[#F3EEE6] shadow-[0_5px_12px_-4px_rgba(0,0,0,.8)] ring-1 ring-[#C9A46A]/70" style={{ left: `${((42 + s.left) / W) * 100}%`, top: `${((36 + s.top) / H) * 100}%`, width: `${(l.cw / W) * 100}%`, height: `${(l.ch / H) * 100}%`, transform: `rotate(${s.r + (c.rev ? 180 : 0)}deg)` }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {f && <img src={lightUrl(f.img, 192)} alt="" loading="lazy" className={cn("h-full w-full", contain ? "object-contain" : "object-cover")} />}
        </span>); })}
    </span>
  );
}

/** What the reading room needs to lay it out again. */
const kept = (x: Row): Kept => { const d = x.data; return { spread: d.spread, topic: d.topic, size: d.size, rev: d.rev, q: d.q ?? "", drawn: d.drawn, way: d.way, me: d.me, names: d.names, own: d.own, asks: d.asks, extra: d.extra, deck: d.deck, log: x.ref, deep: d.deep }; };

export function MyTarot({ rooms, signs, gates, app }: { rooms: TarotRooms; signs: Record<string, string>; gates?: Record<string, Gate>; app?: boolean }) {
  const t = useTranslations("MyTarot"), tr = useTranslations("TarotRoom"), fmt = useFormatter(), lang = pickLang(useLocale()), on = useFeature("tarotLog"), o = useOracle(), log = useTarotLog(), line = lineOf(app);
  const [q, setQ] = useState(""), [only, setOnly] = useState<(typeof FILTERS)[number]>(""), [topic, setTopic] = useState(""), [old, setOld] = useState(false), [max, setMax] = useState(PAGE), [open, setOpen] = useState<Row | null>(null), [pick, setPick] = useState<Set<string> | null>(null), [sure, setSure] = useState(""), [note, setNote] = useState(""), [msg, setMsg] = useState("");
  const close = useCallback(() => setOpen(null), []), resume = useMemo(() => (open ? kept(open) : null), [open]);
  const items = useMemo(() => (log.items ?? []).filter((x) => x.data && Array.isArray(x.data.drawn) && x.data.drawn.length > 0), [log.items]);
  const faces = useDecks([...new Set(items.map((x) => deckKey(x.data)))].sort(), lang);
  if (!on) return null;
  if (!log.ready) return <div aria-hidden className="h-64 animate-pulse rounded-[26px] bg-current/5" />;

  const deckOf = (x: TarotLog) => o.decks.find((d) => d.slug === (x.room === "couture" ? "venus" : x.deck)), names = (x: TarotLog) => x.drawn.map((c) => `${faces[deckKey(x)]?.get(c.n)?.name ?? ""}${c.rev ? ` (${tr("reversed")})` : ""}`).filter((s) => s.trim());
  const spreadOf = (x: TarotLog) => { const s = openSpreads(rooms, x.room).find((y) => y.id === x.spread), g = s?.grow ? grown(s, x.asks ?? []) : s; return g && g.pos.length === x.drawn.length ? g : null; };
  const is: Record<(typeof FILTERS)[number], (x: TarotLog) => boolean> = { "": () => true, fav: (x) => !!x.fav, deep: (x) => !!x.deep && Object.keys(x.deep).length > 0, note: (x) => !!x.note, classic: (x) => x.room === "classic", couture: (x) => x.room === "couture" };
  const hit = finder(q), topics = [...new Set(items.filter((x) => x.data.room === "classic").map((x) => x.data.topic))];
  const found = items.filter(({ data: x }) => is[only](x) && (!topic || (x.room === "classic" && x.topic === topic)) && (!hit || hit([x.q, spreadOf(x)?.name[lang] ?? x.name, x.note, tr(`topics.${x.topic}`), ...names(x)].filter(Boolean).join(" ")))), list = old ? [...found].reverse() : found, shown = list.slice(0, max);
  const months: [string, Row[]][] = []; for (const x of shown) { const m = fmt.dateTime(new Date(x.at), { month: "long", year: "numeric" }); if (months.at(-1)?.[0] === m) months.at(-1)![1].push(x); else months.push([m, [x]]); }
  // The card that keeps coming back: only worth saying from three readings on.
  const count = new Map<string, number>(); for (const { data: x } of items) for (const n of new Set(x.drawn.map((c) => faces[deckKey(x)]?.get(c.n)?.name).filter((s): s is string => !!s))) count.set(n, (count.get(n) ?? 0) + 1);
  const often = [...count].sort((a, b) => b[1] - a[1])[0];
  const change = async (x: Row, d: Partial<TarotLog>) => { setMsg(""); if (!(await log.put(x.ref, { ...x.data, ...d }, x.at))) setMsg(t("bad")); };
  const drop = async (refs: string[]) => { setSure(""); setPick(null); for (const r of refs) await log.drop(r); setMsg(t(log.signed ? "gone" : "goneHere", { n: refs.length })); };
  const chip = (yes: boolean) => cn("inline-flex min-h-12 shrink-0 items-center gap-2.5 rounded-full border px-5 text-[15.5px] whitespace-nowrap transition-colors", yes ? "border-[#C9A46A] bg-[#C9A46A]/20" : cn(line, "hover:border-[#C9A46A]")), act = cn("inline-flex min-h-11 items-center justify-center gap-2 rounded-full border px-4 text-[15.5px] whitespace-nowrap transition-colors hover:border-[#C9A46A]", line), red = "!border-[#b3402e] text-[#b3402e] dark:!border-[#f0a08f] dark:text-[#f0a08f]";
  const row = (x: Row) => {
    const d = x.data, s = spreadOf(d), deck = deckOf(d), name = s?.name[lang] ?? d.name, title = d.q || name, on1 = !!pick?.has(x.ref), paid = (["deep", "deeper", "talk"] as const).filter((k) => d.deep?.[k]);
    const table = <Table x={d} pos={s?.pos ?? null} faces={faces[deckKey(d)]} ratio={deckRatio(deck)} contain={isClassic(deck) || isPrinted(deck)} />;
    return (
      <li key={x.ref} className={cn("grid gap-x-8 gap-y-5 border-t py-7 sm:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] lg:grid-cols-[minmax(0,18rem)_minmax(0,1fr)]", line)}>
        {pick ? <button type="button" role="checkbox" aria-checked={on1} aria-label={title} onClick={() => setPick((p) => { const n = new Set(p); if (n.has(x.ref)) n.delete(x.ref); else n.add(x.ref); return n; })} className={cn("relative block self-start rounded-[20px] border-2 text-left", on1 ? "border-[#C9A46A]" : "border-transparent")}>{table}<span className={cn("absolute top-3 left-3 grid h-9 w-9 place-items-center rounded-full border-2 border-[#F0D9A4]", on1 ? "bg-[#C9A46A] text-[#1A0A14]" : "bg-black/50")}>{on1 && <Icon name="check" className="h-5 w-5" />}</span></button>
          : s ? <button type="button" onClick={() => { track("tarot.again"); setOpen(x); }} aria-label={t("openOne", { x: title })} className="block self-start transition-opacity hover:opacity-90">{table}</button> : table}
        <div className="min-w-0">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0"><p className="text-[15.5px] opacity-70">{fmt.dateTime(new Date(x.at), { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}</p><h3 className="mt-1 font-display text-[clamp(1.6rem,4.4vw,2.1rem)] leading-tight text-balance break-words">{title}</h3></div>
            <button type="button" aria-pressed={!!d.fav} aria-label={t(d.fav ? "favOff" : "favOn")} onClick={() => void change(x, { fav: !d.fav })} className="-mt-1 -mr-2 grid h-12 w-12 shrink-0 place-items-center text-[#C9A46A]"><svg viewBox="0 0 24 24" className="h-6 w-6" fill={d.fav ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden><path d="M12 20s-7.500-4.600-7.500-10A4.300 4.300 0 0 1 12 7.300 4.300 4.300 0 0 1 19.500 10c0 5.400-7.500 10-7.500 10z" /></svg></button>
          </div>
          <p className="mt-1.5 text-[16px] opacity-80">{[d.room === "couture" ? "Tarot Couture" : tr("classic.name"), d.q ? name : "", d.room === "classic" ? tr(`topics.${d.topic}`) : "", tr("n", { n: d.drawn.length })].filter(Boolean).join(" · ")}</p>
          <p className="mt-2.5 line-clamp-3 text-[16px] leading-relaxed opacity-90">{names(d).join(", ")}</p>
          {paid.length > 0 && <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[16px] text-[#8a6326] dark:text-[#E3C98F]">{paid.map((k) => <span key={k} className="inline-flex items-center gap-2"><Icon name="star" className="h-4 w-4" />{t(`paid.${k}`)}</span>)}</p>}
          {note === x.ref ? <NoteForm value={d.note ?? ""} line={line} onSave={(v) => { setNote(""); void change(x, { note: v || undefined }); }} onCancel={() => setNote("")} /> : d.note && <p className="mt-4 border-l-2 border-[#C9A46A] pl-4 text-[16.5px] leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere]">{d.note}</p>}
          {!s && <p className="mt-3 text-[15.5px] leading-relaxed opacity-75">{t("lost")}</p>}
          {!pick && <div className="mt-5 flex flex-wrap gap-2.5">
            {s && <button type="button" onClick={() => { track("tarot.again"); setOpen(x); }} className="inline-flex min-h-11 items-center justify-center rounded-full bg-[#C9A46A] px-6 text-[15.5px] text-[#1A0A14] hover:bg-[#d8b67e]">{t("open")}</button>}
            {s && <TarotPdfButton skin={act} data={async () => { const [r, outs] = await Promise.all([readAgain(d, lang), deepOuts(d.deep)]); return r && { r, outs, q: d.q, deck: d.room === "classic" ? deck?.name[lang] : undefined, at: x.at, note: d.note, ratio: deckRatio(deck) }; }} />}
            <button type="button" onClick={() => setNote(note === x.ref ? "" : x.ref)} className={act}>{t(d.note ? "noteEdit" : "note")}</button>
            <button type="button" onClick={() => (sure === x.ref ? void drop([x.ref]) : setSure(x.ref))} onBlur={() => setSure((v) => (v === x.ref ? "" : v))} className={cn(act, sure === x.ref && red)}>{t(sure === x.ref ? "sure" : "del")}</button>
          </div>}
        </div>
      </li>
    );
  };
  return (
    <div>
      {!items.length ? (
        <div className={cn("grid items-center gap-8 rounded-[26px] border p-7 sm:p-10 md:grid-cols-[minmax(0,1fr)_minmax(0,18rem)]", line)}>
          <div><h2 className="font-display text-[clamp(1.9rem,5vw,2.8rem)] leading-[1.02] text-balance">{t("empty")}</h2><p className="mt-4 max-w-xl text-[17px] leading-relaxed opacity-80">{t("emptyText")}</p>
            <p className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-3"><Link href={app ? "/hovapp/oracle#room" : "/tarot#room"} className={GOLD_BTN}>{t("lay")}</Link><Link href={app ? "/hovapp/couture#room" : "/tarot/couture#room"} className="inline-flex min-h-11 items-center text-[16.5px] underline decoration-[#C9A46A] underline-offset-[6px]">Tarot Couture</Link></p></div>
        </div>
      ) : <>
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
          <p className="max-w-2xl text-[17px] leading-relaxed opacity-85">{t("count", { n: items.length })}{often && often[1] > 2 && <> {t("often", { card: often[0], n: often[1] })}</>}</p>
          <p className="flex flex-wrap gap-3"><Link href={app ? "/hovapp/oracle#room" : "/tarot#room"} className={GOLD_BTN}>{t("lay")}</Link></p>
        </div>
        <label className={cn("mt-8 flex min-h-13 items-center gap-3 rounded-full border px-5", line)}><Icon name="search" className="h-4 w-4 shrink-0 opacity-60" /><span className="sr-only">{t("search")}</span><input type="search" value={q} onChange={(e) => { setQ(e.target.value); setMax(PAGE); }} placeholder={t("search")} className="min-w-0 flex-1 bg-transparent text-[16.5px] outline-none" /></label>
        <div className="hov-noscrollbar -mx-[var(--hov-x,20px)] mt-4 flex gap-2.5 overflow-x-auto px-[var(--hov-x,20px)] lg:mx-0 lg:flex-wrap lg:px-0">
          {FILTERS.filter((k) => !k || (items.some((x) => is[k](x.data)) && !((k === "classic" || k === "couture") && items.every((x) => is[k](x.data))))).map((k) => <button key={k || "all"} type="button" aria-pressed={only === k} onClick={() => { setOnly(k); setMax(PAGE); }} className={chip(only === k)}>{k === "couture" ? "Tarot Couture" : t(`f.${k || "all"}`)}<span className="tabular-nums opacity-60">{items.filter((x) => is[k](x.data)).length}</span></button>)}
          {topics.length > 1 && topics.map((k) => <button key={k} type="button" aria-pressed={topic === k} onClick={() => { setTopic(topic === k ? "" : k); setMax(PAGE); }} className={chip(topic === k)}>{tr(`topics.${k}`)}</button>)}
        </div>
        {items.length > 1 && <div className="mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 text-[16px]">
          <button type="button" onClick={() => setOld(!old)} className="min-h-11 underline decoration-[#C9A46A] underline-offset-[6px]">{t(old ? "oldFirst" : "newFirst")}</button>
          {pick ? <div className="flex flex-wrap gap-2.5"><button type="button" onClick={() => setPick(pick.size === list.length ? new Set() : new Set(list.map((x) => x.ref)))} className={act}>{t(pick.size === list.length ? "none" : "all")}</button><button type="button" disabled={!pick.size} onClick={() => (sure === "many" ? void drop([...pick]) : setSure("many"))} className={cn(act, "disabled:opacity-45", sure === "many" && red)}>{sure === "many" ? t("sure") : t("delMany", { n: pick.size })}</button><button type="button" onClick={() => { setPick(null); setSure(""); }} className={act}>{t("cancel")}</button></div>
            : <button type="button" onClick={() => { setPick(new Set()); setMsg(""); }} className="min-h-11 underline decoration-[#C9A46A] underline-offset-[6px]">{t("many")}</button>}
        </div>}
        <p role="status" className={cn("text-[16px]", msg && "mt-5 rounded-2xl border border-[#C9A46A]/50 bg-[#C9A46A]/[0.08] px-5 py-4")}>{msg}</p>
        {!list.length ? <p className="mt-10 text-[17px] opacity-75">{t("nothing")}</p> : months.map(([m, xs]) => <section key={m} className="mt-10"><h2 className="mb-4 font-display text-[clamp(1.8rem,5vw,2.6rem)] leading-tight first-letter:uppercase">{m}</h2><ul>{xs.map(row)}</ul></section>)}
        {list.length > shown.length && <button type="button" onClick={() => setMax(max + PAGE)} className={cn(act, "mt-4 min-h-13 w-full sm:w-auto sm:px-8")}>{t("more", { n: list.length - shown.length })}</button>}
      </>}
      {log.signed && <div className={cn("mt-12 flex items-start justify-between gap-6 border-t pt-7", line)}>
        <div><p id="tarot-auto" className="text-[17.5px]">{t("auto")}</p><p className="mt-1 max-w-2xl text-[16px] leading-relaxed opacity-75">{t("autoText")}</p></div>
        <button type="button" role="switch" aria-checked={log.auto} aria-labelledby="tarot-auto" onClick={() => void log.setAuto(!log.auto)} className={cn("relative mt-1 h-8 w-14 shrink-0 rounded-full border transition-colors", log.auto ? "border-[#C9A46A] bg-[#C9A46A]" : line)}><span className={cn("absolute top-1/2 left-1 h-5.5 w-5.5 -translate-y-1/2 rounded-full transition-transform", log.auto ? "translate-x-6 bg-white" : "bg-current opacity-60")} /></button>
      </div>}
      <Where signed={log.signed} where={log.where} app={app} here={app ? "/hovapp/tarot" : "/account/tarot"} className="mt-6" />
      {open && <ReadingRoom key={open.ref} room={open.data.room as Room} rooms={rooms} signs={signs} app={app} gates={gates} resume={resume} past={{ at: open.at, note: open.data.note }} onClose={close} />}
    </div>
  );
}

function NoteForm({ value, line, onSave, onCancel }: { value: string; line: string; onSave: (v: string) => void; onCancel: () => void }) {
  const t = useTranslations("MyTarot"), [v, setV] = useState(value);
  return (
    <form className="mt-4" onSubmit={(e) => { e.preventDefault(); onSave(v.trim()); }}>
      <label><span className="sr-only">{t("note")}</span><textarea autoFocus value={v} rows={4} maxLength={2000} placeholder={t("notePh")} onChange={(e) => setV(e.target.value)} className={cn("block w-full rounded-[16px] border bg-transparent px-5 py-4 text-[16.5px] leading-relaxed outline-none focus:border-[#C9A46A]", line)} /><Speak value={v} max={2000} onText={setV} /></label>
      <div className="mt-3 flex flex-wrap gap-3"><button type="submit" className="min-h-11 rounded-full bg-[#C9A46A] px-6 text-[15.5px] text-[#1A0A14]">{t("noteSave")}</button><button type="button" onClick={onCancel} className="min-h-11 px-2 text-[15.5px] underline decoration-[#C9A46A] underline-offset-[6px]">{t("cancel")}</button></div>
    </form>
  );
}
