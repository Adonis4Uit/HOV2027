"use client";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/icons/Icon";
import { useOracle } from "@/components/matrix/OracleProvider";
import { Link } from "@/i18n/navigation";
import { useFeature } from "@/components/ui/SiteUi";
import { cn } from "@/lib/cn";
import { deckRatio, isClassic, isFull, isPrinted } from "@/lib/decks";
import { setQuestion, useQuestion } from "@/lib/my-question";
import { grown, type Room, type Topic } from "@/lib/spreads";
import { pickLang } from "@/lib/tarot";
import { openSpreads, type TarotRooms } from "@/lib/tarot-rooms";
import { useDrawn } from "@/lib/my-drawn";
import { cardHits } from "@/lib/card-hits";
import { newRef } from "@/lib/my-items";
import { type DeepKind, type DeepOut, deepOuts, type DeepOuts, type TarotLog, useTarotLog } from "@/lib/tarot-log";
import { track } from "@/lib/track";
import { InAccount } from "./InAccount";
import type { Gate } from "@/lib/app-access";
import { Levels } from "@/components/deep/Levels";
import { keep, type Drawn, type Extra, type Kept, type Reading, type Step } from "./kit";
import { CleanDeck, JumpShow, OwnCards, PickOne, useFaces } from "./RoomExtras";
import { RoomReading } from "./RoomReading";
import { RoomSetup, type Setup } from "./RoomSetup";
import { Cloth, RoomTable } from "./RoomTable";

const STEPS: Step[] = ["setup", "clean", "own", "shuffle", "cut", "draw", "turn", "read"];

/** What the written readings are given: the cards and what the house already said about them, nothing more. */
const brief = (room: Room, r: Reading, q: string) => ({ tarot: room, spread: r.spread.name, question: q || null, about: r.topic, cards: r.cards.map((c, i) => ({ place: `${i + 1}. ${c.pos} (${c.hint})`, card: c.name, reversed: c.rev, words: c.kw, says: room === "couture" ? `${c.style} ${c.fabric}` : `${c.text} ${c.on} ${c.here}`.trim(), ...(room === "couture" ? { shadow: c.shadow } : {}) })), ...(r.extra.length ? { beyond: r.extra.map((e) => ({ kind: e.kind === "clear" ? `explains card ${(e.of ?? 0) + 1}` : e.kind === "jump" ? "jumped out while shuffling" : "bottom of the deck", card: e.name, reversed: e.rev, says: `${couture(room, e)} ${e.say}`.trim() })) } : {}), ...(r.me ? { significator: r.me.name } : {}), ...(r.duo ? { paths: [...r.duo.rows, r.duo.end] } : {}), between: [...r.pairs.map((p) => `${p.a} + ${p.b}: ${p.text}`), ...r.crossings.map((c) => c.text)], synthesis: r.synthesis ? `${r.synthesis.name}: ${r.synthesis.text}` : null, ...(r.whole.length ? { whole: r.whole.map((c) => `${c.title}: ${c.text.join(" ")}`) } : {}) });

const couture = (room: Room, c: { style: string; text: string }) => (room === "couture" ? c.style : c.text);

/**
 * The reading room (N64, 25/12): the whole screen becomes the table of a card reader. Question → spread and deck → stir the cards → cut → draw from the fan → turn → read.
 * The texts come from the house brain on the server (/api/tarot-read): free, no AI. Classic = Tarot, any deck; couture = Tarot Couture, always the House of Venus deck.
 */
export function ReadingRoom({ room, rooms, signs, app, first, resume, past, gates, onClose }: { room: Room; rooms: TarotRooms; signs: Record<string, string>; app?: boolean; /** Spread already chosen by the link. */ first?: string; /** A reading left half-way or finished in this tab. */ resume?: Kept | null; /** Opened from «My tarot readings»: what is written there. Nothing of this tab is touched. */ past?: { at: string; note?: string }; gates?: Record<string, Gate>; onClose: () => void }) {
  const t = useTranslations("TarotRoom"), lang = pickLang(useLocale()), o = useOracle(), q = useQuestion(), cfg = rooms[room], all = useMemo(() => openSpreads(rooms, room), [rooms, room]);
  const [fixed, setFixed] = useState(resume?.deck), venus = o.decks.find((d) => d.slug === "venus"), deck = room === "couture" ? venus : (fixed ? o.decks.find((d) => d.slug === fixed) : undefined) ?? o.deck, full = isFull(deck), spreads = useMemo(() => (full ? all : all.filter((x) => !x.minors)), [all, full]);
  const was = resume ? all.find((x) => x.id === resume.spread) : undefined, wasLaid = was?.grow ? grown(was, resume!.asks ?? []) : was, again = resume && wasLaid && resume.drawn.length <= wasLaid.pos.length ? resume : null, complete = !!again && wasLaid!.pos.length === again.drawn.length;
  const [step, setStep] = useState<Step>(again ? (complete ? "read" : again.own ? "own" : "draw") : "setup"), [s, setS] = useState<Omit<Setup, "q">>(again ? { spread: again.spread, topic: again.topic, size: again.size, rev: again.rev, way: again.way ?? cfg.way, me: again.me, names: again.names, own: again.own, clean: again.clean } : { spread: all.find((x) => x.id === first)?.id ?? spreads.find((x) => x.pos.length === 3)?.id ?? spreads[0]!.id, topic: "general", size: 78, rev: cfg.reversed > 0, way: cfg.way });
  const [drawn, setDrawn] = useState<Drawn[]>(again?.drawn ?? []), [reading, setReading] = useState<Reading | null>(null), [failed, setFailed] = useState(false), [sound, setSound] = useState(cfg.sound), box = useRef<HTMLDivElement>(null), scroll = useRef<HTMLDivElement>(null);
  const [asks, setAsks] = useState<string[]>(again?.asks ?? []), [extra, setExtra] = useState<Extra[]>(again?.extra ?? []), [under, setUnder] = useState<Drawn | null>(again?.under ?? null), [pick, setPick] = useState<{ kind: "clear"; of: number } | { kind: "grow"; ask: string } | { kind: "under" } | null>(null), [leapt, setLeapt] = useState<Drawn | null>(null);
  const base = spreads.find((x) => x.id === s.spread) ?? spreads[0]!, spread = useMemo(() => (base.grow ? grown(base, asks) : base), [base, asks]), ratio = deckRatio(deck), back = deck?.back, contain = isClassic(deck) || isPrinted(deck);

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null, root = document.documentElement, old = root.style.overflow; root.style.overflow = "hidden"; box.current?.focus();
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.stopPropagation(); if (box.current?.querySelector("[data-over]")) box.current.querySelector<HTMLElement>("[data-over]")!.click(); else onClose(); }
      if (e.key !== "Tab" || !box.current) return;
      const f = [...box.current.querySelectorAll<HTMLElement>("a[href],button:not(:disabled),input,textarea,select")].filter((x) => x.offsetParent !== null && x.tabIndex >= 0); if (!f.length) return;
      if (e.shiftKey && (document.activeElement === f[0] || document.activeElement === box.current)) { e.preventDefault(); f[f.length - 1]!.focus(); } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0]!.focus(); }
    };
    document.addEventListener("keydown", k, true);
    return () => { document.removeEventListener("keydown", k, true); root.style.overflow = old; before?.focus?.(); };
  }, [onClose]);
  useEffect(() => { scroll.current?.scrollTo({ top: 0 }); }, [step]);

  const load = useCallback(async (cards: Drawn[], more: Extra[] = [], open: string[] = [], soft = false, ask = q, about: Topic = s.topic) => {
    setFailed(false); if (!soft) setReading(null);
    try {
      const r = await fetch("/api/tarot-read", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ room, spread: spread.id, topic: about, deck: deck?.slug, lang, q: ask, cards, way: s.way, me: full && (s.size === 78 || spread.minors) ? s.me : undefined, names: s.names, asks: open, extra: more }) });
      if (!r.ok) throw new Error(String(r.status));
      const j = (await r.json()) as Reading; for (const c of [...j.cards, ...j.extra]) { const im = new window.Image(); im.src = c.img; }
      setReading(j);
    } catch { setFailed(true); }
  }, [room, spread.id, spread.minors, s.topic, s.way, s.me, s.size, s.names, full, deck?.slug, lang, q]);
  const full22: 22 | 78 = full ? (spread.minors ? 78 : s.size) : 22;
  const put = useCallback((d: Drawn[]) => { setDrawn(d); if (d.length === spread.pos.length) void load(d, extra, asks); }, [spread.pos.length, load, extra, asks]);
  const meOn = full && (s.size === 78 || !!spread.minors) && !!s.me, taken = useMemo(() => [...(meOn ? [s.me!] : []), ...extra.map((e) => e.n)], [meOn, s.me, extra]);
  const faces = useFaces(room, deck?.slug, !!s.own), jumped = useCallback((d: Drawn) => { setExtra((x) => [...x, { ...d, kind: "jump" }]); setLeapt(d); }, []);
  const picked = (c: Drawn) => {
    if (!pick) return; setPick(null);
    if (pick.kind === "grow") { const a = [...asks, pick.ask], d = [...drawn, c]; setAsks(a); setDrawn(d); void load(d, extra, a, true); return; }
    const x: Extra[] = [...extra, { ...c, ...(pick.kind === "clear" ? { kind: "clear" as const, of: pick.of } : { kind: "under" as const }) }]; setExtra(x); void load(drawn, x, asks, true);
  };
  // Taken up again: the question comes back, and a finished reading is composed anew from the same cards.
  const first0 = useRef(true);
  useEffect(() => { if (!first0.current) return; first0.current = false; if (again) { if (again.q || past) setQuestion(again.q); if (complete) void load(again.drawn, again.extra ?? [], again.asks ?? [], false, again.q); } }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // N91: the reading keeps itself in the account («My tarot readings»), with its paid texts. Only the cards and the choices, once it is open.
  const logs = useTarotLog(), logOn = useFeature("tarotLog") && cfg.history, [ref, setRef] = useState(resume?.log ?? ""), [ids, setIds] = useState<Kept["deep"]>(resume?.deep), [outs, setOuts] = useState<DeepOuts>({}), [had, setHad] = useState<DeepOuts>(), mine = logs.items?.find((x) => x.ref === ref), wrote = useRef(""), wasThere = useRef(false), old = useRef(!!past);
  useEffect(() => { let on = true; if (resume?.deep) void deepOuts(resume.deep).then((x) => { if (on) { setHad(x); setOuts((o) => ({ ...x, ...o })); } }); return () => { on = false; }; }, [resume]);
  const entry = (): TarotLog => ({ room, spread: spread.id, name: spread.name[lang], topic: s.topic, size: s.size, rev: s.rev, ...(room === "classic" && deck ? { deck: deck.slug } : {}), ...(q.trim() ? { q: q.trim().slice(0, 240) } : {}), drawn, way: s.way, ...(s.me ? { me: s.me } : {}), ...(s.names ? { names: s.names } : {}), ...(s.own ? { own: true } : {}), ...(asks.length ? { asks } : {}), ...(extra.length ? { extra } : {}), ...(ids && Object.keys(ids).length ? { deep: ids } : {}), ...(mine?.data.fav ? { fav: true } : {}), ...(mine?.data.note ? { note: mine.data.note } : {}) });
  const store = async () => { const id = ref || newRef(), d = entry(); wrote.current = JSON.stringify(d); if (!ref) setRef(id); return logs.put(id, d, mine?.at); };
  useEffect(() => {
    if (mine) wasThere.current = true;
    if (step !== "read" || !reading || !logOn || !logs.ready || (!ref && !(logs.signed && logs.auto))) return;
    if (ref && !mine && (wasThere.current || old.current)) return; // thrown away meanwhile: it does not come back by itself
    const now = JSON.stringify(entry()); if (now === wrote.current || (mine && now === JSON.stringify(mine.data))) return;
    void store();
  }, [step, reading, logOn, logs.ready, logs.signed, logs.auto, ref, mine, drawn, extra, asks, ids]); // eslint-disable-line react-hooks/exhaustive-deps
  const gotDeep = (k: DeepKind, x: DeepOut) => { setOuts((o) => ({ ...o, [k]: x })); if (x.id) setIds((o) => ({ ...o, [k]: x.id })); };
  const state = (): Kept => ({ ...s, q, drawn, asks, extra, under, ...(deck ? { deck: deck.slug } : {}), ...(ref ? { log: ref } : {}), ...(ids ? { deep: ids } : {}) });
  useEffect(() => { if (drawn.length && !old.current) keep(room, state()); }, [room, s, q, drawn, asks, extra, under, ref, ids]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (step === "setup") setFixed(undefined); }, [step]);
  const leave = () => { if (old.current) onClose(); else keep(room, { ...state(), back: true }); };
  const rank = useFeature("cardRanking");
  // E48: which cards came is remembered when a reading is opened, not when it is taken up again.
  const { add: logCards, found } = useDrawn(), openIt = () => { track("room.read"); logCards(drawn.map((c) => c.n)); if (rank) cardHits("out", room, drawn.map((c) => c.n)); setStep("read"); }, back3 = found.find((x) => drawn.some((c) => c.n === x.n)), backName = back3 && reading?.cards.find((c) => c.n === back3.n)?.name;
  const start = () => { keep(room, null); old.current = false; wasThere.current = false; wrote.current = ""; setRef(""); setIds(undefined); setOuts({}); setHad(undefined); setDrawn([]); setReading(null); setFailed(false); setAsks([]); setExtra([]); setUnder(null); setLeapt(null); track("room.start"); setStep(s.own && cfg.ownDeck ? "own" : s.clean && cfg.clean ? "clean" : table); }, table: Step = !cfg.shuffle && cfg.cut ? "cut" : "shuffle", shuffleIt = useCallback(() => setStep(table), [table]);
  // E34, E35: where one more card is offered. «some» = a card that came out reversed or unclear; a spread of five or more.
  const clears = extra.filter((e) => e.kind === "clear"), canClear = (i: number) => { const c = reading?.cards[i]; return !!c && cfg.clarify !== "never" && clears.length < cfg.clarifyMax && !clears.some((e) => e.of === i) && (cfg.clarify === "always" || c.rev || c.tone < 0.25); };
  const underOn = (cfg.under === "always" || (cfg.under === "some" && base.pos.length >= 5)) && !extra.some((e) => e.kind === "under") && (!!under || !!s.own);
  const lift = () => { if (s.own) { setPick({ kind: "under" }); return; } if (!under) return; const x: Extra[] = [...extra, { ...under, kind: "under" }]; setExtra(x); void load(drawn, x, asks, true); };
  const now = STEPS.indexOf(step), long = step === "setup" || step === "read" || step === "own", path = STEPS.filter((x) => (s.own && cfg.ownDeck ? ["setup", "own", "read"].includes(x) : x !== "own" && (x !== "clean" || (!!s.clean && cfg.clean)) && (x !== "cut" || cfg.cut) && (x !== "shuffle" || cfg.shuffle)));

  return createPortal(
    <div ref={box} role="dialog" aria-modal="true" aria-label={t(`${room}.name`)} tabIndex={-1} className="hov-room fixed inset-0 z-[96] flex h-dvh flex-col [color-scheme:dark] bg-[#170b14] text-[#F3E9DD] outline-none" data-room={room}>
      <Cloth />
      <header className="relative z-20 flex shrink-0 items-center gap-3 px-3 pt-[calc(0.6rem+env(safe-area-inset-top))] pb-2 sm:px-6">
        {step !== "setup" ? <button type="button" onClick={() => { setStep("setup"); }} className="grid h-12 w-12 place-items-center rounded-full hover:bg-white/10" aria-label={t("back")}><Icon name="arrow" className="h-5 w-5 rotate-180" /></button> : <span className="w-3" />}
        <p className="min-w-0 flex-1 line-clamp-2 font-display text-[1.2rem] leading-[1.1] text-balance sm:text-[1.35rem]">{step === "setup" ? t(`${room}.name`) : <><span className="hidden sm:inline">{t(`${room}.name`)}<span className="text-white/60"> · </span></span><span className="sm:text-white/70">{spread.name[lang]}</span></>}</p>
        <span aria-hidden className="hidden items-center gap-2 md:flex">{path.map((x) => <span key={x} className={cn("h-1.5 rounded-full transition-all duration-500", x === step ? "w-9 bg-[#F0D9A4]" : STEPS.indexOf(x) < now ? "w-4 bg-[#C9A46A]" : "w-4 bg-white/25")} />)}</span>
        <button type="button" onClick={() => setSound(!sound)} aria-pressed={sound} aria-label={t(sound ? "soundOff" : "soundOn")} className="grid h-12 w-12 place-items-center rounded-full hover:bg-white/10"><svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 10v4h3.5L12 18V6L7.500 10z" />{sound ? <path d="M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11" /> : <path d="M16 10l4 4M20 10l-4 4" />}</svg></button>
        <button type="button" onClick={onClose} aria-label={t("close")} className="grid h-12 w-12 place-items-center rounded-full hover:bg-white/10"><Icon name="close" className="h-5 w-5" /></button>
      </header>
      <div ref={scroll} className={cn("relative z-10 min-h-0 flex-1", long ? "overflow-y-auto overscroll-contain" : "overflow-hidden select-none")}>
        {step === "setup" ? <RoomSetup room={room} spreads={spreads} decks={room === "couture" ? [] : o.decks} deck={deck} setDeck={o.setDeck} v={{ ...s, q }} set={(p) => { const { q: nq, ...rest } = p; if (nq !== undefined) setQuestion(nq); if (Object.keys(rest).length) setS((x) => ({ ...x, ...rest })); }} only22={cfg.majorsOnly} hasMinors={all.length > spreads.length} cfg={cfg} onGo={start} />
          : step === "clean" ? <CleanDeck back={back} ratio={ratio} sound={sound} onDone={shuffleIt} />
          : step === "own" ? <OwnCards photo={cfg.photo} room={room} spread={spread} faces={spread.minors ? faces.filter((f) => f.n > 22) : faces} drawn={drawn} taken={taken} setDrawn={put} ratio={ratio} contain={contain} back={back} onRead={openIt} />
          : step === "read" && reading ? <RoomReading room={room} r={reading} spread={spread} drawn={drawn} q={q.trim()} cfg={cfg} canClear={canClear} onClear={(of) => setPick({ kind: "clear", of })} under={underOn} onUnder={lift} asks={base.grow ? asks : undefined} onAsk={(ask) => setPick({ kind: "grow", ask })} back={back} ratio={ratio} contain={contain} app={app} signs={signs} onTopic={spread.topic ? undefined : (x) => { setS((v) => ({ ...v, topic: x })); void load(drawn, extra, asks, true, q, x).then(() => scroll.current?.scrollTo({ top: 0, behavior: "smooth" })); }} onAgain={() => { setQuestion(""); setStep("setup"); }} onSame={start} outs={outs} deckSlug={room === "couture" ? "venus" : deck?.slug} deck={room === "classic" ? deck?.name[lang] : undefined} at={old.current ? past?.at : undefined} note={mine?.data.note} home={logOn ? <InAccount kept={!!mine} auto={logs.auto} signed={logs.signed} app={app} onKeep={store} onLeave={leave} path={window.location.pathname.replace(/^\/(pl|en|it)(?=\/)/, "")} /> : null} below={<>{back3 && backName && <Link href={`${app ? "/hovapp/you" : "/tarot/you"}#follow`} onClick={leave} className="mb-12 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-[22px] border border-[#C9A46A]/45 bg-white/[0.04] p-6 text-[17.5px] leading-relaxed hover:border-[#C9A46A] sm:px-8"><span className="max-w-2xl">{t("follow", { card: backName, n: back3.days.length })}</span><span className="inline-flex min-h-11 items-center gap-2.5 text-[#E3C98F]">{t("followGo")}<Icon name="arrow" className="h-4 w-4" /></span></Link>}<Levels about="tarot" couture={room === "couture"} dark app={app} gates={gates} show={{ deep: cfg.deep, deeper: cfg.deeper, talk: cfg.talk }} asked={q.trim()} subject={q.trim() || reading.cards.map((c) => c.name).slice(0, 4).join(" · ")} data={brief(room, reading, q.trim())} path={window.location.pathname.replace(/^\/(pl|en|it)(?=\/)/, "")} onLeave={leave} had={had} onOut={gotDeep} onOrder={rank ? () => cardHits("report", room, drawn.map((c) => c.n)) : undefined} /></>} />
          : step === "read" ? <p role="status" className="grid min-h-[50vh] place-items-center px-6 text-center text-[17px]">{failed ? <button type="button" onClick={() => void load(drawn, extra, asks)} className="underline underline-offset-4">{t("retry")}</button> : t("wait")}</p>
          : <RoomTable key={`${spread.id}.${full22}`} step={step} setStep={setStep} spread={spread} size={full22} reversed={s.rev ? cfg.reversed || 30 : 0} back={back} ratio={ratio} contain={contain} sound={sound} cut={cfg.cut} drawn={drawn} setDrawn={put} reading={reading} jump={cfg.jump} taken={taken} onJump={jumped} onUnder={setUnder} failed={failed} retry={() => void load(drawn, extra, asks)} onRead={openIt} />}
        {leapt && step === "shuffle" && <JumpShow card={leapt} room={room} deck={deck?.slug} ratio={ratio} contain={contain} back={back} onDone={() => setLeapt(null)} />}
      </div>
      {pick && step === "read" && <PickOne title={pick.kind === "clear" ? t("x.clearTitle", { c: reading?.cards[pick.of]?.name ?? "" }) : pick.kind === "under" ? t("x.under") : t(`growAsk.${pick.ask as "why"}`)} text={t(pick.kind === "clear" ? "x.clearText" : pick.kind === "under" ? "x.underOwn" : "x.growPick")} own={!!s.own} faces={faces} minors={spread.minors} size={full22} used={[...drawn.map((c) => c.n), ...taken, ...(under && !s.own ? [under.n] : [])]} reversed={s.rev ? cfg.reversed || 30 : 0} ratio={ratio} contain={contain} back={back} sound={sound} onPick={picked} onClose={() => setPick(null)} />}
    </div>,
    document.body,
  );
}
