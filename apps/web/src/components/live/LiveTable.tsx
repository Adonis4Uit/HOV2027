"use client";
import { CaptionBand, CaptionDesk } from "./Subtitles";
import { useCaptions, useSubs } from "@/lib/live-subs";
import dynamic from "next/dynamic";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useAuth } from "@/components/auth/AuthProvider";
import { Icon } from "@/components/icons/Icon";
import { CardBack } from "@/components/matrix/CardBack";
import { SpreadMap, type Drawn, type Reading, ROOM_BTN, ROOM_GHOST, chance, rustle } from "@/components/tarot-room/kit";
import { useFaces } from "@/components/tarot-room/RoomExtras";
import { Board, Cut, Wash } from "@/components/tarot-room/RoomTable";
import { StaffFace } from "@/components/team/Staff";
import { Link, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { type LiveCfg } from "@/lib/live-cfg";
import { FINAL, kept, type LiveLine, type LivePast, type LiveState, type LiveTools, type LiveView, livePlan, TOGETHER, twoSpread, useLive } from "@/lib/live";
import { canTalk, useVoice } from "@/lib/live-voice";
import { titlesOf } from "@/lib/staff";
import type { Payment } from "@/lib/settings";
import type { Spread } from "@/lib/spreads";
import { pickLang } from "@/lib/tarot";
import { track } from "@/lib/track";
import { Before } from "./Before";
import { Atmosphere, BigCard, ExtraRow, Marks } from "./LiveParts";
import { Scene, useScene } from "./Scene";
import { Cam, CamIcon, MicIcon } from "./Cam";
import { Dots, Joined, type Jump, lightLine, Notices, type Other, useNews } from "./LiveNews";
import { WhoReads } from "./WhoReads";
import { PayTable } from "./PayTable";
import { Stage, Strip } from "./Stage";
import { Translate } from "./Translate";

export type LiveDeck = { slug: string; name: string; back: string | null; ratio: number; contain: boolean; full: boolean };
const Recap = dynamic(() => import("./Recap").then((m) => m.Recap), { ssr: false });
const Notes = dynamic(() => import("./DeskTools").then((m) => m.Notes), { ssr: false });
const DeskTools = dynamic(() => import("./DeskTools").then((m) => m.DeskTools), { ssr: false });
const field = "w-full rounded-[18px] border border-white/25 bg-black/25 px-4 py-3 text-[17px] leading-relaxed outline-none placeholder:text-white/50 focus:border-[#C9A46A]";

/** The table seen by whoever sits at it. `tools`: only in the astrologer's panel (meanings, the person, a draft). */
export function LiveTable({ code, spreads, decks, leave, tools, app, name, cfg, payment }: { /** How money is paid. */ payment?: Payment; /** Admin › The live table. */ cfg: LiveCfg; code: string; spreads: Spread[]; decks: LiveDeck[]; leave: string; app?: boolean; name?: string; tools?: LiveTools }) {
  const t = useTranslations("LiveTable"), router = useRouter(), [scene, setScene] = useScene(cfg), { user, profile, loading } = useAuth(), [mine, setMine] = useState(name ?? ""), [sits, setSits] = useState(false), first = (profile?.full_name ?? "").trim().split(/\s+/)[0] ?? "", [on, setOn] = useState(false), ask = on && !loading && !user && !kept(code) && !sits, live = useLive(code, user ? first || name : mine.trim() || undefined, on && !loading && !ask && (!user || !!profile), tools ? "reader" : "client"), { v, gone, act, send } = live;
  useEffect(() => { setOn(true); const r = document.documentElement, old = r.style.overflow; r.style.overflow = "hidden"; return () => { r.style.overflow = old; }; }, []);
  if (!on) return null;
  return createPortal(
    <div className="hov-room fixed inset-0 z-[96] flex h-dvh flex-col bg-[#170b14] text-[#F3E9DD] [color-scheme:dark]" role="dialog" aria-modal aria-label={t("title")}>
      <Scene id={scene.id} level={cfg.level} move={scene.move} />
      {v && payment && v.side === "host" && v.kind === "reader" && v.pay?.status === "pending" && (v.status === "pay" || v.status === "wait") ? <PayTable v={v} payment={payment} leave={leave} again={() => void live.pull()} close={async () => { await livePlan(v.code, "cancel"); router.push(leave); }} /> : v ? <Table {...{ v, act, send, live, spreads, decks, leave, tools, app, cfg }} sound={scene.sound !== false} mood={<Atmosphere cfg={cfg} mine={scene} set={setScene} />} /> : (
        <div className="relative z-10 grid flex-1 place-items-center px-6 text-center">
          {ask ? <form onSubmit={(e) => { e.preventDefault(); setSits(true); }} className="w-full max-w-sm"><h1 className="font-display text-[clamp(2rem,7vw,3rem)] leading-tight text-balance">{t("hello")}</h1><p className="mt-3 text-[17px] leading-relaxed text-white/80">{t("helloT")}</p><label className="mt-6 block text-left text-[16.5px]">{t("two.me")}<input value={mine} maxLength={40} autoComplete="given-name" onChange={(e) => setMine(e.target.value)} className={cn(field, "mt-2 min-h-13")} /></label><button className={cn(ROOM_BTN, "mt-5 w-full")}>{t("sit")}</button></form> : gone ? <div className="max-w-md"><h1 className="font-display text-[clamp(2rem,7vw,3rem)] leading-tight text-balance">{t(`gone.${gone}`)}</h1><p className="mt-3 text-[17px] leading-relaxed text-white/80">{t(`gone.${gone}T`)}</p><div className="mt-7 flex flex-wrap justify-center gap-3">{gone === "desk" && <Link href={`/desk/reader/live?t=${code}`} className={ROOM_BTN}>{t("toDesk")}</Link>}{gone === "net" && <button type="button" onClick={() => void live.join()} className={ROOM_BTN}>{t("retry")}</button>}<Link href={leave} className={ROOM_GHOST}>{t("leave")}</Link></div></div> : <p role="status" className="animate-pulse text-[18px]">{t("coming")}</p>}
        </div>
      )}
    </div>, document.body);
}

type P = { v: LiveView; act: ReturnType<typeof useLive>["act"]; send: ReturnType<typeof useLive>["send"]; live: ReturnType<typeof useLive>; spreads: Spread[]; decks: LiveDeck[]; leave: string; app?: boolean; cfg: LiveCfg; mood: React.ReactNode; /** The two notes of a notice. */ sound: boolean; tools?: LiveTools };
/** The words of one card, as the reading service gives them. */
export type CardWords = Reading["cards"][number];
function Table({ v, act, send, live, spreads, decks, leave, tools, app, cfg, mood, sound }: P) {
  const t = useTranslations("LiveTable"), tr = useTranslations("TarotRoom"), lang = pickLang(useLocale()), S = v.state, two = v.kind === "two", mine = v.side, over = v.status === "done" || v.status === "closed";
  const names = { host: S.names?.host || t(mine === "host" ? "host" : "client"), guest: S.names?.guest || t(mine === "guest" ? "host" : "guest") }, deck = decks.find((d) => d.slug === S.deck) ?? decks[0]!, faces = useFaces("classic", deck.slug);
  const spread = useMemo(() => (two ? twoSpread(mine, { feel: t("two.feel"), bring: t("two.bring"), need: t("two.need"), both: t("two.both"), hint: t("two.bothT") }, names) : spreads.find((x) => x.id === S.spread && x.pos.length === S.n) ?? spreads.find((x) => x.pos.length === S.n) ?? spreads[0]!), [two, mine, S.spread, S.n, spreads, names.host, names.guest, t]); // eslint-disable-line react-hooks/exhaustive-deps
  const cards = S.cards, extra = S.extra ?? [], past = S.past ?? [], round = past.length, at = (p: number) => cards.find((c) => c.p === p), drawn = spread.pos.map((_, p) => { const c = at(p); return c ? { n: c.c, rev: c.r } : undefined; }) as Drawn[], open = spread.pos.map((_, p) => !!at(p)?.up);
  const ready = two || !!S.ready, all = spread.pos.every((_, p) => !!at(p)), up = all && open.every(Boolean);
  // Whose hands shuffle and draw: the client's, or, when she prefers it, the reader's.
  const hands = two || (S.hands === "reader" ? "reader" : "host") === mine, nameOf = (p: number) => { if (p < spread.pos.length) return spread.pos[p]!.name[lang]; const x = extra.find((y) => y.p === p); return x?.why || (x?.of !== undefined && spread.pos[x.of] ? t("extra.of", { n: spread.pos[x.of]!.name[lang] }) : t("extra.name")); }, hintOf = (p: number) => spread.pos[p]?.hint[lang] ?? "";
  // Whose turn: in two, each has a row and the last card belongs to both.
  const row = mine === "guest" ? [3, 4, 5] : [0, 1, 2], next = !hands || over || !ready ? undefined : two ? (row.find((p) => !at(p)) ?? (cards.length >= 6 && !at(6) ? 6 : undefined)) : spread.pos.findIndex((_, p) => !at(p)) >= 0 ? spread.pos.findIndex((_, p) => !at(p)) : extra.find((x) => !at(x.p))?.p;
  const [stage, setStage] = useState<"shuffle" | "cut" | "go">("shuffle"), [prep, setPrep] = useState(false), step = !ready ? (mine === "reader" && !prep ? "wait" : "setup") : !hands ? (cards.length ? "table" : (live.step || "shuffle")) : !cards.some((c) => c.by === mine) && stage !== "go" && !over ? stage : next !== undefined ? "draw" : "table";
  // What is being looked at: a card, all of them together (100), the answer (101). Whoever reads leads; the other side follows, but can look elsewhere.
  const [look, setLook] = useState(0), [board, setBoard] = useState(false);
  useEffect(() => { setStage("shuffle"); setPrep(false); setPick(null); setLook(0); setBoard(false); }, [round]);
  const moveTo = (k: number) => { setLook(k); setPick(k < TOGETHER ? k : null); if (mine === "reader") send({ k: "card", p: k }); };
  const go = (s: "shuffle" | "cut" | "go") => { setStage(s); send({ k: "step", s }); };
  const [from, setFrom] = useState<Record<number, { x: number; y: number }>>({}), [busy, setBusy] = useState(false), [pick, setPick] = useState<number | null>(null), [err, setErr] = useState(false);
  const take = async (el: HTMLElement) => { if (next === undefined || busy) return; const b = el.getBoundingClientRect(); rustle(true, 0.12); setFrom((f) => ({ ...f, [next]: { x: b.left + b.width / 2, y: b.top + b.height / 2 } })); setBusy(true); setErr(!!(await act("pick", { p: next }))); setBusy(false); };
  const canTurn = (p: number) => !!at(p) && !at(p)!.up && !over && (mine !== "reader" || hands) && (all || two) && (!two || at(p)!.by === mine || p === 6);
  const [big, setBig] = useState<number | null>(null), touch = (p: number) => { if (canTurn(p)) { rustle(true, 0.14); void act("turn", { p }); } else if (pick === p && at(p)?.up) setBig(p); setPick(p); if (at(p)?.up || mine === "reader") { if (look !== p) moveTo(p); } };
  const turnAll = () => spread.pos.forEach((_, p) => { if (canTurn(p)) setTimeout(() => { rustle(true, 0.1, 0.03); void act("turn", { p }); }, p * 320); });
  // The words of the cards: for two people under the table; for the person who reads, in her tools.
  const [reads, setReads] = useState<Reading | null>(null), [pair, setPair] = useState<(string | undefined)[]>([]), wantRead = all && (mine === "reader" || two), sign = cards.filter((c) => c.p < spread.pos.length).map((c) => `${c.p}.${c.c}.${c.r}`).join();
  useEffect(() => {
    if (!wantRead) return; let off = false;
    const ask = (id: string, c: Drawn[]) => fetch("/api/tarot-read", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ room: "classic", spread: id, topic: two ? "love" : (S.topic ?? "general"), deck: deck.slug, lang: mine === "reader" ? v.lang : lang, q: S.q ?? "", cards: c }) }).then((r) => (r.ok ? (r.json() as Promise<Reading>) : null)).catch(() => null);
    if (two) void Promise.all([ask("mbs", drawn.slice(0, 3)), ask("mbs", drawn.slice(3, 6)), ask("one", drawn.slice(6, 7))]).then((x) => { if (!off) setPair(x.flatMap((r) => r?.cards.map((c) => c.text) ?? [])); });
    else void ask(spread.id, drawn).then((x) => { if (!off) setReads(x); });
    return () => { off = true; };
  }, [wantRead, sign, deck.slug, lang]); // eslint-disable-line react-hooks/exhaustive-deps
  // For the reader: the words of the cards beyond the spread, and of the questions before this one (names in the language of the client).
  const [xr, setXr] = useState<Record<string, CardWords>>({}), [was, setWas] = useState<(Reading | null)[]>([]), xsign = mine === "reader" ? [...cards.filter((c) => c.p >= spread.pos.length && c.up), ...past.flatMap((x) => x.cards.filter((c) => c.p >= x.n))].map((c) => `${c.c}.${c.r}`).join() : "";
  const words1 = (id: string, st: Pick<LiveState, "topic" | "deck" | "q">, c: Drawn[]) => fetch("/api/tarot-read", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ room: "classic", spread: id, topic: st.topic ?? "general", deck: st.deck ?? deck.slug, lang: v.lang, q: st.q ?? "", cards: c }) }).then((r) => (r.ok ? (r.json() as Promise<Reading>) : null)).catch(() => null);
  useEffect(() => { for (const k of new Set(xsign.split(",").filter(Boolean))) if (!xr[k]) { const [n, rv] = k.split("."); void words1("one", S, [{ n: Number(n), rev: rv === "true" }]).then((x) => { const c = x?.cards[0]; if (c) setXr((o) => ({ ...o, [k]: c })); }); } }, [xsign]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (mine !== "reader" || !past.length) return; let off = false; void Promise.all(past.map((x) => { const c = x.cards.filter((y) => y.p < x.n).sort((a, b) => a.p - b.p); return c.length === x.n ? words1(x.spread ?? "", x, c.map((y) => ({ n: y.c, rev: y.r }))) : null; })).then((x) => { if (!off) setWas(x); }); return () => { off = true; }; }, [mine, round]); // eslint-disable-line react-hooks/exhaustive-deps
  const voice = useVoice(mine === "reader" || (two && mine === "host"), send, live.ear), other = mine === "reader" ? names.host : two ? (mine === "host" ? names.guest : names.host) : v.reader?.name || t("reader");
  const sat = two ? v.guest_in || mine === "guest" : mine === "reader" || !!v.reader, full = step === "shuffle" || step === "cut" || step === "draw", mirror = !hands && step === "shuffle" && ready, faceOf = (p: number) => faces.find((f) => f.n === at(p)?.c);
  const area = cn("absolute inset-x-3 top-2 sm:inset-x-8", step === "draw" ? "bottom-[min(46%,350px)]" : extra.length ? "bottom-[104px]" : "bottom-3");
  const words = !full && !(step === "setup"), toolsOn = mine === "reader" && !!tools && step !== "setup", [show, setShow] = useState(true), chosen = pick !== null && at(pick)?.up ? pick : null;
  // What the reader is talking about now lights up on the other table too.
  const spot = mine === "host" && !two ? live.spot : null;   const told = v.lines.filter((l) => l.side === "reader" && l.card !== null && (l.round ?? 0) === round).at(-1), toldId = told?.id, first = useRef(true), hold = useRef<{ k: number; until: number } | null>(null);
  // N100: words that have just arrived are read in peace. The reader is often already at the next card: the table follows her only after the time it takes to read (or at once, with a touch).
  useEffect(() => { if (mine !== "host" || two) return; if (!told) { first.current = false; return; } const k = told.card!; if (!first.current || spot === null) { setLook(k); setPick(k < TOGETHER ? k : null); } if (!first.current) hold.current = { k, until: Date.now() + Math.min(90_000, Math.max(12_000, told.body.length * 60)) }; first.current = false; }, [toldId]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (spot === null) return; const go = () => { hold.current = null; setLook(spot); setPick(spot < TOGETHER ? spot : null); }, h = hold.current; if (!h || h.k === spot || h.until <= Date.now()) { go(); return; } const id = setTimeout(go, h.until - Date.now()); return () => clearTimeout(id); }, [spot, toldId]);
  // The reader tells where she is, also to somebody who has just come back to the page.
  useEffect(() => { if (mine === "reader" && up && live.here) send({ k: "card", p: look }); }, [up, live.here]); // eslint-disable-line react-hooks/exhaustive-deps
  const shutBig = useCallback(() => setBig(null), []);
  const places = [...spread.pos.map((_, p) => p), ...extra.map((x) => x.p)], here = v.lines.filter((l) => (l.round ?? 0) === round), explained = !two && !over && step === "table" && up && !board, seen = { places, cards, faces, back: deck.back, ratio: deck.ratio, name: nameOf, lines: here };
  /** N95: the sheet of a card, opened by who reads. */ const [info, setInfo] = useState<number | null>(null);
  const linesRef = useRef<HTMLDivElement>(null); useEffect(() => { linesRef.current?.scrollTo({ top: linesRef.current.scrollHeight, behavior: "smooth" }); }, [v.lines.length]);
  const recap = !two && over && !!v.reading, talks = voice.s !== "off" && voice.s !== "mic", film = !!(voice.near || voice.far);
  // N100: what comes from the other person is seen at once, and a touch takes there.
  const loc = useLocale(), them: Other = mine === "reader" ? { name: names.host, photo: v.face } : two ? { name: other } : { name: other, photo: v.reader?.photo, titles: titlesOf(v.reader ?? {}, loc) }, cardOf = (k: number) => (k === TOGETHER ? t("together") : k === FINAL ? t("final") : (faceOf(k)?.name ?? nameOf(k)));
  const news = useNews({ v, here: live.here && sat, other: them, cardOf, sound: sound && cfg.help.news }), [jump, setJump] = useState<Jump | null>(null), [inTalk, setInTalk] = useState(false), [see, setSee] = useState(0), lit = useRef(new Set<string>());
  useEffect(() => { for (const x of news.list) if (x.line && !lit.current.has(x.id)) { lit.current.add(x.id); lightLine(x.line, false); } }, [news.list]);
  const goTo = (x: { id: string; to?: "talk" | number; line?: number }) => { news.drop(x.id); if (x.to === undefined) return; if (typeof x.to === "number") { setBoard(false); moveTo(x.to); } setJump({ n: Date.now(), to: x.to, line: x.line }); if (x.line) lightLine(x.line, true); };
  const talking = live.writing && live.pen === null, eye = mine === "reader" && !two && up && !over ? live.eye : null;
  useEffect(() => { if (mine === "host" && !two && up && live.here) send({ k: "eye", p: look }); }, [look, up, live.here]); // eslint-disable-line react-hooks/exhaustive-deps
  // H3: what is said aloud, as words.
  const cap = useCaptions(send), { list: said, hear } = useSubs(), sub = live.subs; useEffect(() => { sub.current = hear; return () => { sub.current = null; }; }, [sub, hear]); const mum = cap.stop; useEffect(() => { if (over && cap.on) mum(); }, [over, cap.on, mum]);
  const hang = voice.stop; useEffect(() => { if (v.status === "closed") hang(); }, [v.status, hang]);
  return (
    <>
      <header className="relative z-30 flex shrink-0 items-center gap-3 px-3 pt-[calc(0.6rem+env(safe-area-inset-top))] pb-2 sm:px-6">
        {mine !== "reader" && !two && <WhoReads v={v} here={live.here} writing={live.writing} open={cfg.help.who} greet={!cfg.help.news} ask={see} />}
        <div className="min-w-0 flex-1"><p className="truncate font-display text-[1.25rem] leading-tight sm:text-[1.4rem]">{sat ? other : t("title")}</p><p className="flex items-center gap-2 text-[14.5px] leading-tight text-white/75"><span aria-hidden className={cn("h-2.5 w-2.5 shrink-0 rounded-full", live.here ? "bg-[#6FCF97]" : "bg-white/35")} /><span className="truncate" aria-live="polite">{over ? t(v.status === "done" ? "ended" : "shut") : v.back && Date.parse(v.back) > Date.now() ? (mine === "reader" ? t("pause.you", { h: hm(v.back) }) : t("pause.back", { h: hm(v.back) })) : live.writing ? <span className="inline-flex items-center gap-2 text-[#F0D9A4]"><Dots className="scale-75 max-sm:hidden" />{t("writing")}</span> : eye !== null && live.here ? t("eye", { c: cardOf(eye) }) : live.here ? t("here") : sat ? t("away") : t(two ? "waitTwo" : "waitReader")}</span></p></div>
        {mine === "reader" && <Clock v={v} plan={S.mins ?? cfg.mins} />}
        {mood}
        {((!over && sat) || talks) && canTalk() && <Voice {...voice} other={other} may={cfg.help.cam} />}
        <Leave v={v} act={act} href={leave} />
        {cfg.help.news && !news.joined && <Notices list={news.list.filter((x) => !(inTalk && x.to === "talk"))} other={them} onGo={goTo} onDrop={news.drop} />}
      </header>
      {film && <Cam voice={voice} other={them} />}
      {!two && !recap && <p className={cn("relative z-20 shrink-0 border-y border-white/12 bg-black/25 px-4 py-2 text-center text-[15px] leading-snug text-[#F1DDB4] sm:px-6", film && "max-lg:hidden")}>{mine === "reader" ? t("seat.reader", { n: v.reader?.name || t("reader") }) : t("seat.host", { n: names.host })}{v.own && ` ${t("seat.own")}`}</p>}
      {!two && !over && sat && (mine === "reader" ? <CaptionDesk cap={cap} name={names.host} /> : <CaptionBand v={v} list={said} />)}
      {mine === "reader" && !two && !recap && <Before v={v} />}
      {recap ? <div className="relative z-10 flex min-h-0 flex-1 flex-col bg-[#120911]/72"><Recap v={v} client={names.host} here={live.here} leave={leave} app={app} onShut={() => act("shut")} talk={<AfterTalk {...{ v, act, send }} other={other} />} notes={mine === "reader" ? <details className="group mx-auto mt-10 max-w-2xl rounded-[20px] bg-white/7 text-left"><summary className="flex min-h-14 cursor-pointer list-none items-center justify-between px-5 text-[17px] [&::-webkit-details-marker]:hidden">{t("recap.notes")}<Icon name="plus" className="h-5 w-5 transition-transform group-open:rotate-45" /></summary><Notes v={v} act={act} L={lang} /></details> : null} /></div>
      : <div className={cn("relative z-10 flex min-h-0 flex-1 flex-col", (words || toolsOn) && "lg:grid", mine === "reader" ? "lg:grid-cols-[minmax(0,1fr)_minmax(420px,36rem)] 2xl:grid-cols-[minmax(0,1fr)_31rem_23rem]" : explained ? "lg:grid-cols-[minmax(0,1fr)_minmax(320px,24rem)]" : "lg:grid-cols-[minmax(0,1fr)_minmax(340px,27rem)]")}>
        <div data-table-area className={cn("relative min-h-0", !explained && "select-none", explained ? (mine === "reader" ? "h-[clamp(172px,25.5dvh,214px)] shrink-0 lg:h-auto" : "flex flex-1 flex-col") : toolsOn && !mirror && !(hands && full) ? (extra.length ? "h-[34dvh] shrink-0 lg:h-auto" : "h-[27dvh] shrink-0 lg:h-auto") : words ? "h-[44dvh] shrink-0 lg:h-auto" : "flex-1", mirror && toolsOn && "h-[34dvh] flex-none lg:h-auto")}>
          {explained ? <div className="flex h-full min-h-0 flex-1 flex-col">
              <div className={cn("min-h-0 flex-1", mine === "reader" && "max-lg:hidden")}>{mine === "reader" && <p className="px-6 pt-2 text-center text-[15px] text-white/65">{t("stage.same", { n: names.host })}</p>}<Stage sparks={cfg.help.sparks} v={v} cur={look} live={mine === "reader" ? look : spot} other={other} writing={live.writing && live.pen === look} hint={look < TOGETHER ? hintOf(look) : undefined} reversed={tr("reversed")} onZoom={mine === "reader" && toolsOn ? setInfo : setBig} onMark={mine === "host" ? (l, m) => void act("mark", { id: l.id, mark: m }) : undefined} {...seen} /></div>
              {spot !== null && spot !== look && !over && (spot >= TOGETHER || !!at(spot)?.up) && <button type="button" onClick={() => { hold.current = null; moveTo(spot); }} className="hov-rise mx-auto mb-2 flex min-h-12 max-w-[calc(100%-1.5rem)] shrink-0 items-center gap-3 rounded-full bg-[#F0D9A4] py-1.5 pr-4 pl-1.5 text-left text-[15.5px] leading-tight text-[#2a1423]"><StaffFace c={{ name: them.name, photo: them.photo ?? null }} className="h-9 w-9 text-[1.05rem]" /><span className="line-clamp-2 min-w-0">{t(live.writing && live.pen === spot ? "news.nextW" : "news.next", { n: them.name, c: cardOf(spot) })}</span><Icon name="arrow" className="h-4 w-4 shrink-0" /></button>}
              <div className="shrink-0 border-t border-white/12 bg-[#120911]/55"><Strip {...seen} cur={look} live={mine === "host" ? spot : eye} ends small big={mine === "reader"} onInfo={mine === "reader" && toolsOn && cfg.help.sheet ? setInfo : undefined} infoName={(p) => `${p === TOGETHER ? t("together") : p === FINAL ? t("final") : (faceOf(p)?.name ?? nameOf(p))}: ${t("info")}`} onPick={moveTo} className="pb-1" /></div>
            </div>
            : step === "setup" ? <Setup {...{ v, spreads, decks, act }} />
            : step === "shuffle" ? <Wash key={mirror ? "far" : "own"} back={deck.back} ratio={deck.ratio} sound={!mirror} tell={mirror ? undefined : teller(send)} hand={mirror ? live.hand : undefined} title={mirror ? t("shuffles", { n: other }) : undefined} onDone={() => { rustle(true, 0.3, 0.07); go("cut"); }} />
            : step === "cut" && hands ? <Cut back={deck.back} ratio={deck.ratio} sound onDone={() => go("go")} />
            : step === "wait" ? null : <div className={area}><Board spread={spread} drawn={drawn} from={spread.pos.map((_, p) => from[p] ?? null)} open={open} reading={null} faces={faces} back={deck.back} ratio={deck.ratio} contain={deck.contain} ties={up ? (reads?.ties ?? undefined) : undefined} onTurn={undefined} active={chosen} max={step === "draw" ? 120 : 170} className="h-full w-full" /></div>}
          {/* The cards can be touched here, above the board: turning is decided by the database. */}
          {!explained && step !== "setup" && step !== "wait" && step !== "shuffle" && !(step === "cut" && hands) && <Hits spread={spread} ratio={deck.ratio} max={step === "draw" ? 120 : 170} has={(p) => !!at(p)} onHit={touch} label={(p) => (at(p)?.up ? `${spread.pos[p]!.name[lang]}: ${faceOf(p)?.name ?? ""}` : tr("turnOne", { p: spread.pos[p]!.name[lang] }))} className={area} />}
          {!explained && !full && step !== "setup" && !!extra.length && <ExtraRow list={extra} cards={cards} faces={faces} back={deck.back} ratio={deck.ratio} chosen={chosen} name={nameOf} onTouch={touch} className="absolute inset-x-3 bottom-2 h-[88px] sm:inset-x-8" />}
          {step === "wait" && <div className="absolute inset-0 z-20 grid place-items-center p-6 text-center"><div className="max-w-sm rounded-[22px] bg-[#120911]/80 p-6"><p className="text-[16.5px] leading-relaxed text-white/85">{t("prepT")}</p><button type="button" onClick={() => setPrep(true)} className={cn(ROOM_GHOST, "mt-4 bg-black/30")}>{t("prep")}</button></div></div>}
          {step === "draw" && next !== undefined && <Fan n={(S.pool === "22" ? 22 : S.pool === "56" ? 56 : 78) - cards.length} back={deck.back} ratio={deck.ratio} busy={busy} onTake={(el) => void take(el)} title={next === 6 && two ? t("two.last") : next >= spread.pos.length ? t("extra.pick") : tr("drawFor", { p: spread.pos[next]!.name[lang] })} text={err ? t("bad") : next === 6 && two ? t("two.lastT") : two ? "" : next >= spread.pos.length ? (nameOf(next) === t("extra.name") ? "" : nameOf(next)) : hintOf(next)} choose={tr("chooseForMe")} />}
        </div>
        {toolsOn ? <DeskTools key={round} {...{ v, act, send, spread, spreads, faces, reads, xr, was, cfg }} tools={tools!} at={look} move={moveTo} info={info} setInfo={setInfo} look={seen} deck={deck.slug} reversed={tr("reversed")} client={names.host} hide={hands && full} jump={jump} onTalk={setInTalk} writing={talking} /> : explained && mine === "host" ? <TalkPane {...{ v, act, send, past, spreads, faces, round }} other={other} names={names} about={chosen !== null ? { p: chosen, n: faceOf(chosen)?.name ?? "" } : null} jump={jump} onTalk={setInTalk} writing={talking} onBoard={() => setBoard(true)} /> : words && mine !== "reader" && (
          <section className="flex min-h-0 flex-1 flex-col border-white/15 max-lg:border-t lg:border-l bg-[#120911]/80">
            {(two || v.pair) && !v.guest_in && mine === "host" && !over && <Invite code={v.code} app={app} />}
            <div ref={linesRef} className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-5 py-5 sm:px-7">
              {S.q && <p className="border-l-2 border-[#C9A46A] pl-4 font-display text-[1.35rem] leading-snug">{S.q}</p>}
              {past.map((x, i) => <PastRound key={i} i={i} x={x} spreads={spreads} faces={faces} lines={v.lines.filter((l) => (l.round ?? 0) === i)} who={(l) => (l.side === "reader" ? (l.by || v.reader?.name || t("reader")) : l.side === mine ? t("me") : names[l.side as "host"])} />)}
              {!two && up && board && !over && <button type="button" onClick={() => setBoard(false)} className={ROOM_BTN}>{t("stage.back")}</button>}
              {all && !up && !over && <div><p className="text-[17px] leading-relaxed">{t("turnNow")}</p><button type="button" onClick={turnAll} className={cn(ROOM_BTN, "mt-3")}>{tr("turnAll")}</button></div>}
              {two && all && spread.pos.map((p, i) => i).filter((i) => open[i]).sort((a, b) => Number(b === 6) - Number(a === 6)).map((i) => <div key={i} className={cn("scroll-mt-4", chosen === i && "text-[#F6DFA6]")}><p className="text-[15px] text-[#E3C98F]">{i === 6 ? t("two.both") : `${i < 3 ? names.host : names.guest}, ${spread.pos[i]!.name[lang].toLowerCase()}`}</p><p className="font-display text-[1.4rem] leading-tight">{faceOf(i)?.name}{at(i)?.r ? `, ${tr("reversed")}` : ""}</p><p className="mt-1.5 text-[16.5px] leading-relaxed text-white/85">{pair[i] ?? tr("wait")}</p></div>)}
              {!two && !v.lines.some((l) => (l.round ?? 0) === round) && !over && <p className="text-[17px] leading-relaxed text-white/80">{t(v.reader ? "soon" : "soonNo")}</p>}
              {chosen !== null && !two && <div><p className="font-display text-[1.35rem] leading-tight text-[#F6DFA6]">{nameOf(chosen)}: {faceOf(chosen)?.name}{at(chosen)?.r ? `, ${tr("reversed")}` : ""}</p><button type="button" onClick={() => setBig(chosen)} className="min-h-11 text-[16px] underline underline-offset-4">{t("zoom")}</button></div>}
              <Lines v={{ ...v, lines: v.lines.filter((l) => (l.round ?? 0) === round) }} act={act} title={(l) => l.card === TOGETHER ? t("together") : l.card === FINAL ? t("final") : (l.card !== null && at(l.card) ? `${nameOf(l.card)}: ${faceOf(l.card)?.name ?? ""}${at(l.card)?.r ? `, ${tr("reversed")}` : ""}` : "")} who={(l) => (l.side === "reader" ? t("readsIt", { n: l.by || v.reader?.name || t("reader") }) : l.side === mine ? (names[l.side as "host"] === t("host") ? t("me") : t("meN", { n: names[l.side as "host"] })) : names[l.side as "host"])} />
              {talking && !over && <Writes name={other} />}
              {over && <End v={v} app={app} />}
            </div>
            {!over && <Say act={act} send={send} open={show} setOpen={setShow} about={chosen !== null ? { p: chosen, n: faceOf(chosen)?.name ?? "" } : null} />}
          </section>
        )}
      </div>}
      {big !== null && at(big)?.up && faceOf(big) && <BigCard face={faceOf(big)!} rev={!!at(big)!.r} title={nameOf(big)} hint={hintOf(big)} reversed={tr("reversed")} onClose={shutBig} />}
      {cfg.help.news && news.joined && !over && <Joined other={them} reader={mine === "host" && !two} onClose={news.close} onWho={mine === "host" && !two && cfg.help.who ? () => { news.close(); setSee((x) => x + 1); } : undefined} />}
    </>
  );
}
/** The talk of the person who asks, beside the card that is being explained; on a phone a bar that opens. */
function TalkPane({ v, act, send, past, spreads, faces, round, other, names, about, onBoard, jump, onTalk, writing }: Pick<P, "v" | "act" | "send" | "spreads"> & { jump: Jump | null; /** The talk is open over the rest (phone). */ onTalk: (x: boolean) => void; writing: boolean; past: LivePast[]; faces: { n: number; name: string; img: string }[]; round: number; other: string; names: { host: string; guest: string }; about: { p: number; n: string } | null; onBoard: () => void }) {
  const t = useTranslations("LiveTable"), [open, setOpen] = useState(false), roll = useRef<HTMLDivElement>(null), said = v.lines.filter((l) => (l.round ?? 0) === round && (l.side !== "reader" || l.card === null)), last = said.at(-1), theirs = said.filter((l) => l.side === "reader").length, [saw, setSaw] = useState(theirs), who = (l: LiveLine) => (l.side === "reader" ? l.by || other : t("me"));
  useEffect(() => { roll.current?.scrollTo({ top: roll.current.scrollHeight, behavior: "smooth" }); }, [said.length, open, writing]); useEffect(() => { if (open) setSaw(theirs); onTalk(open); return () => onTalk(false); }, [open, theirs, onTalk]);
  useEffect(() => { if (jump) setOpen(jump.to === "talk"); }, [jump]);
  const calls = !open && (writing || theirs > saw);
  return (
    <section className={cn("flex min-h-0 flex-col border-white/15 bg-[#120911]/86 max-lg:border-t lg:border-l", open ? "max-lg:absolute max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-30 max-lg:h-[72dvh] max-lg:rounded-t-[24px] max-lg:bg-[#1c0f19]" : "max-lg:shrink-0")}>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={cn("flex min-h-14 items-center gap-3 px-5 text-left lg:hidden", calls && "hov-calls bg-[#C9A46A]/14", !open && "pb-[env(safe-area-inset-bottom)]")}><span className="shrink-0 font-display text-[1.2rem]">{t("stage.talk")}</span><span className={cn("min-w-0 flex-1 truncate text-[15px]", calls ? "text-[#F6DFA6]" : "text-white/65")}>{open ? "" : writing ? <span className="inline-flex items-center gap-2.5"><Dots />{t("news.writes", { n: other })}</span> : last ? `${who(last)}: ${last.body}` : t("stage.ask")}</span>{!open && theirs > saw && <span className="grid h-7 min-w-7 shrink-0 place-items-center rounded-full bg-[#D9486E] px-2 text-[15px] text-white tabular-nums">{theirs - saw}</span>}<Icon name="arrow" className={cn("h-4 w-4 shrink-0 transition-transform", open ? "rotate-90" : "-rotate-90")} /></button>
      <div ref={roll} className={cn("min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 pt-5 pb-5", !open && "max-lg:hidden")}>
        <p className="font-display text-[1.35rem] leading-tight max-lg:hidden">{t("stage.talk")}</p>
        {past.map((x, i) => <PastRound key={i} i={i} x={x} spreads={spreads} faces={faces} lines={v.lines.filter((l) => (l.round ?? 0) === i)} who={who} />)}
        {!said.length && <p className="text-[16.5px] leading-relaxed text-white/75">{t("stage.talkT")}</p>}
        {said.map((l) => <div key={l.id} data-line={l.id} className={cn("hov-rise max-w-[94%] rounded-[18px] px-4 py-3", l.side === "reader" ? "bg-white/10" : "ml-auto bg-[#C9A46A]/18")}><p className="text-[14.5px] text-[#E3C98F]">{who(l)}</p><p className="mt-0.5 text-[16.5px] leading-relaxed whitespace-pre-line">{l.body}</p>{l.side === "reader" && <><Marks l={l} onMark={(m) => void act("mark", { id: l.id, mark: m })} /><Translate v={v} l={l} className="mt-1" /></>}</div>)}
        {writing && <Writes name={other} />}
        <button type="button" onClick={onBoard} className="min-h-11 text-[15.5px] text-white/75 underline underline-offset-4 hover:text-white">{t("stage.board")}</button>
        <span className="sr-only">{names.host}</span>
      </div>
      {/* On a phone the field opens with the talk: until then the room belongs to the card. */}
      <div className={cn("shrink-0", !open && "max-lg:hidden")}><Say act={act} send={send} open setOpen={() => {}} about={about} /></div>
    </section>
  );
}
/** Under the summary: what they still want to say to each other before the table closes. */
function AfterTalk({ v, act, send, other }: Pick<P, "v" | "act" | "send"> & { other: string }) {
  const t = useTranslations("LiveTable"), done = v.closed ? Date.parse(v.closed) : 0, said = v.lines.filter((l) => l.card === null && Date.parse(l.at) >= done);
  if (v.status === "closed" && !said.length) return null;
  return <section className="mx-auto mt-12 max-w-2xl overflow-hidden rounded-[24px] bg-white/7 text-left"><h2 className="px-5 pt-5 font-display text-[1.5rem] leading-tight">{t("recap.talk")}</h2><div className="space-y-3 px-5 py-4">{!said.length && <p className="text-[16.5px] leading-relaxed text-white/75">{t(v.side === "reader" ? "recap.talkTR" : "recap.talkT")}</p>}{said.map((l) => <div key={l.id} data-line={l.id} className={cn("hov-rise max-w-[92%] rounded-[18px] px-4 py-3", l.side === v.side ? "ml-auto bg-[#C9A46A]/20" : "bg-white/10")}><p className="text-[14.5px] text-[#E3C98F]">{l.side === v.side ? t("me") : other}</p><p className="mt-0.5 text-[16.5px] leading-relaxed whitespace-pre-line">{l.body}</p>{l.side !== v.side && <Translate v={v} l={l} className="mt-1" />}</div>)}</div>{v.status === "done" && <Say act={act} send={send} open setOpen={() => {}} />}</section>;
}
/** A bubble with three dots, where the next words will be. */
export function Writes({ name }: { name: string }) { const t = useTranslations("LiveTable"); return <p role="status" className="hov-rise inline-flex items-center gap-3 self-start rounded-[18px] bg-white/10 px-4 py-3 text-[16px] text-[#F6DFA6]"><Dots />{t("news.writes", { n: name })}</p>; }
/** My hand on the cards, sent a few times a second. */
const teller = (send: P["send"]) => { let last = 0; return (x: number, y: number) => { const n = Date.now(); if (n - last > 70) { last = n; send({ k: "hand", x: Math.round(x * 1000) / 1000, y: Math.round(y * 1000) / 1000 }); } }; };

/** Transparent buttons over the cards of the board, with the same geometry. */
function Hits({ spread, ratio, max, has, onHit, label, className }: { spread: Spread; ratio: number; max: number; has: (p: number) => boolean; onHit: (p: number) => void; label: (p: number) => string; className?: string }) {
  const box = useRef<HTMLDivElement>(null), [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => { const el = box.current!, f = () => setSize({ w: el.clientWidth, h: el.clientHeight }); f(); const ro = new ResizeObserver(f); ro.observe(el); return () => ro.disconnect(); }, []);
  const [geo, setGeo] = useState<{ cw: number; ch: number; spots: { left: number; top: number; r: number }[] } | null>(null);
  useEffect(() => { if (size.w) void import("@/components/tarot-room/kit").then((m) => setGeo(m.layout(spread.pos, size.w, size.h, ratio, max))); }, [size, spread, ratio, max]);
  return <div ref={box} className={cn("z-10", className)}>{geo?.spots.map((s, p) => has(p) && <button key={p} type="button" aria-label={label(p)} onClick={() => onHit(p)} className="absolute rounded-[9px] focus-visible:ring-2 focus-visible:ring-[#F0D9A4]" style={{ left: s.left, top: s.top, width: geo.cw, height: geo.ch, transform: s.r ? `rotate(${s.r}deg)` : undefined, zIndex: s.r ? 3 : 1 }} />)}</div>;
}

function Fan({ n, back, ratio, busy, onTake, title, text, choose }: { n: number; back: string | null; ratio: number; busy: boolean; onTake: (el: HTMLElement) => void; title: string; text: string; choose: string }) {
  const tr = useTranslations("TarotRoom"), box = useRef<HTMLDivElement>(null), [fw, setFw] = useState(0);
  useEffect(() => { const el = box.current!, f = () => setFw(el.clientWidth); f(); const ro = new ResizeObserver(f); ro.observe(el); const id = requestAnimationFrame(() => { el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2; }); return () => { ro.disconnect(); cancelAnimationFrame(id); }; }, []);
  const cw = Math.min(104, Math.max(66, fw * 0.17)), sx = Math.max(fw < 760 ? 27 : 12, n > 1 ? (Math.min(fw, 1240) - cw - 48) / (n - 1) : 0), W = sx * (n - 1) + cw + 48;
  return (
    <div className="absolute inset-x-0 bottom-0 z-20 pb-[env(safe-area-inset-bottom)]">
      <div className="px-5 text-center" aria-live="polite"><p className="font-display text-[clamp(1.35rem,4vw,1.9rem)] leading-tight">{title}</p>{text && <p className="mt-1 text-[16px] text-white/75">{text}</p>}</div>
      <div ref={box} data-no-hint className="hov-noscrollbar overflow-x-auto overflow-y-hidden overscroll-x-contain"><div className="relative mx-auto" style={{ width: W, height: cw / ratio + 54 }}>
        {Array.from({ length: n }, (_, i) => { const u = n > 1 ? (i / (n - 1)) * 2 - 1 : 0; return <button key={i} type="button" disabled={busy} aria-label={tr("take", { n: i + 1 })} onClick={(e) => onTake(e.currentTarget)} className="hov-room-fan absolute top-6 origin-[50%_180%] transition-[translate] duration-300 hover:-translate-y-5 focus-visible:-translate-y-5" style={{ left: 24 + i * sx, width: cw, aspectRatio: ratio, rotate: `${(u * 5).toFixed(2)}deg`, marginTop: Math.round(u * u * 22), zIndex: i }}><CardBack src={back} /></button>; })}
      </div></div>
      <div className="flex justify-center pb-4"><button type="button" disabled={busy} onClick={() => { const l = box.current!.querySelectorAll("button"); onTake(l[chance(l.length)] as HTMLElement); }} className={ROOM_GHOST}>{choose}</button></div>
    </div>
  );
}

/** Before shuffling: the question and the spread (the client, or the team for her). */
function Setup({ v, spreads, decks, act }: { v: LiveView; spreads: Spread[]; decks: LiveDeck[]; act: P["act"] }) {
  const t = useTranslations("LiveTable"), tr = useTranslations("TarotRoom"), lang = pickLang(useLocale()), [q, setQ] = useState(v.state.q ?? ""), [id, setId] = useState(spreads.some((x) => x.id === v.state.spread) ? v.state.spread! : spreads.find((x) => x.pos.length === 3)?.id ?? spreads[0]!.id), [deck, setDeck] = useState(v.state.deck ?? decks[0]!.slug), [rev, setRev] = useState(true), [busy, setBusy] = useState(false), s = spreads.find((x) => x.id === id)!, d = decks.find((x) => x.slug === deck) ?? decks[0]!;
  const go = async () => { setBusy(true); const e = await act("set", { q: q.trim(), spread: s.id, n: s.pos.length, deck: d.slug, pool: d.full ? "78" : "22", topic: s.topic ?? "general", rev, ready: true }); if (e) setBusy(false); };
  return (
    <div className="absolute inset-0 overflow-y-auto overscroll-contain bg-[#120911]/62"><div className="mx-auto max-w-3xl px-5 pt-6 pb-16 sm:px-8">
      <h1 className="font-display text-[clamp(2.1rem,7vw,3.4rem)] leading-none text-balance">{t("setup")}</h1>
      <label className="mt-8 block text-[17px]">{t("q")}<textarea rows={3} maxLength={400} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("qPh")} className={cn(field, "mt-2 resize-none")} /></label>
      <fieldset className="mt-8"><legend className="text-[17px]">{tr("spread")}</legend><ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">{spreads.map((x) => <li key={x.id}><button type="button" aria-pressed={x.id === id} onClick={() => setId(x.id)} className={cn("flex h-full w-full flex-col items-start gap-3 rounded-[18px] border p-4 text-left", x.id === id ? "border-[#C9A46A] bg-[#C9A46A]/15" : "border-white/20 hover:border-white/50")}><SpreadMap pos={x.pos} figure={x.figure} on={x.id === id} className="h-12 w-auto max-w-full" /><span className="text-[16px] leading-tight">{x.name[lang]}</span></button></li>)}</ul></fieldset>
      {decks.length > 1 && <fieldset className="mt-8"><legend className="text-[17px]">{tr("deck")}</legend><div className="mt-3 flex flex-wrap gap-2.5">{decks.map((x) => <button key={x.slug} type="button" aria-pressed={x.slug === deck} onClick={() => setDeck(x.slug)} className={cn("min-h-11 rounded-full border px-5 text-[16px]", x.slug === deck ? "border-[#C9A46A] bg-[#C9A46A] text-[#1A0A14]" : "border-white/25")}>{x.name}</button>)}</div></fieldset>}
      <label className="mt-7 flex min-h-12 cursor-pointer items-center gap-3 text-[16.5px]"><input type="checkbox" checked={rev} onChange={(e) => setRev(e.target.checked)} className="h-5 w-5 accent-[#C9A46A]" />{tr("withReversed")}</label>
      <button type="button" disabled={busy} onClick={() => void go()} className={cn(ROOM_BTN, "mt-6")}>{t("begin")}</button>
    </div></div>
  );
}

function Lines({ v, act, title, who }: { v: LiveView; act: P["act"]; title: (l: LiveLine) => string; who: (l: LiveLine) => string }) {
  const t = useTranslations("LiveTable"), [ed, setEd] = useState<{ id: number; body: string } | null>(null);
  return <>{v.lines.map((l) => <article key={l.id} data-line={l.id} className="hov-rise"><p className="text-[15px] text-[#E3C98F]">{who(l)}{title(l) && <> · {title(l)}</>}{l.edited && <span className="text-white/55"> · {t("edited")}</span>}</p>
    {ed?.id === l.id ? <div className="mt-2"><textarea autoFocus rows={4} maxLength={4000} value={ed.body} onChange={(e) => setEd({ id: l.id, body: e.target.value })} className={field} /><div className="mt-2 flex gap-2"><button type="button" onClick={() => { void act("edit", { id: l.id, body: ed.body }); setEd(null); }} className={ROOM_GHOST}>{t("save")}</button><button type="button" onClick={() => setEd(null)} className="min-h-12 px-4 text-[16px]">{t("cancel")}</button></div></div>
      : <p className="mt-1 text-[17px] leading-relaxed whitespace-pre-line">{l.body}{l.side === v.side && v.status === "open" && <button type="button" onClick={() => setEd({ id: l.id, body: l.body })} aria-label={t("edit")} className="ml-2 inline-grid h-9 w-9 place-items-center rounded-full align-middle text-white/60 hover:bg-white/10 hover:text-white"><Icon name="edit" className="h-4 w-4" /></button>}</p>}{l.side === "reader" && v.side === "host" && <Marks l={l} onMark={(m) => void act("mark", { id: l.id, mark: m })} />}{l.side !== v.side && <Translate v={v} l={l} className="mt-1" />}</article>)}</>;
}

/** A line to the other person. */
export function Say({ act, send, open, setOpen, about }: { /** The card she has touched: the line can be about it. */ about?: { p: number; n: string } | null; act: P["act"]; send: P["send"]; open: boolean; setOpen: (v: boolean) => void }) {
  const t = useTranslations("LiveTable"), [b, setB] = useState(""), [busy, setBusy] = useState(false), told = useRef(0), [off, setOff] = useState<number | null>(null), on = about && about.p !== off ? about : null;
  const go = async () => { if (!b.trim() || busy) return; setBusy(true); if (!(await act("line", { body: b.trim(), ...(on ? { card: on.p } : {}) }))) setB(""); setBusy(false); };
  if (!open) return <button type="button" onClick={() => setOpen(true)} className="min-h-12 shrink-0 text-[16px]">{t("say")}</button>;
  return <div className="shrink-0 border-t border-white/15 px-4 pt-3 pb-[calc(0.8rem+env(safe-area-inset-bottom))]">{on && <p className="mb-2 flex items-center gap-2 text-[15.5px] text-[#F1DDB4]"><span className="min-w-0 flex-1 truncate">{t("about", { n: on.n })}</span><button type="button" onClick={() => setOff(on.p)} aria-label={t("aboutOff")} title={t("aboutOff")} className="grid h-10 w-10 shrink-0 place-items-center rounded-full hover:bg-white/10"><Icon name="close" className="h-4 w-4" /></button></p>}<div className="flex items-end gap-2"><label className="min-w-0 flex-1"><span className="sr-only">{t("say")}</span><textarea rows={1} maxLength={2000} value={b} placeholder={t("say")} onChange={(e) => { setB(e.target.value); if (Date.now() - told.current > 2500) { told.current = Date.now(); send({ k: "typing" }); } }} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void go(); } }} className={cn(field, "block max-h-36 resize-none [field-sizing:content]")} /></label><button type="button" disabled={busy || !b.trim()} onClick={() => void go()} aria-label={t("send")} className="grid h-[52px] w-[52px] shrink-0 place-items-center rounded-full bg-[#C9A46A] text-[#1A0A14] disabled:opacity-45"><Icon name="arrow" className="h-5 w-5" /></button></div></div>;
}

function Voice({ s, mute, start, stop, hush, near, camBad, light, dark, other, may }: ReturnType<typeof useVoice> & { other: string; /** The camera too. */ may: boolean }) {
  const t = useTranslations("LiveTable"), [box, setBox] = useState(false), [busy, setBusy] = useState(false), live = s === "on" || s === "link" || s === "wait";
  useEffect(() => { if (s === "asked") setBox(true); if (s !== "on" || camBad) return; const id = setTimeout(() => setBox(false), 1600); return () => clearTimeout(id); }, [s, camBad]);
  const me = useRef<HTMLDivElement>(null); useEffect(() => { if (!box) return; const f = (e: PointerEvent) => { if (!me.current?.contains(e.target as Node)) setBox(false); }; document.addEventListener("pointerdown", f); return () => document.removeEventListener("pointerdown", f); }, [box]);
  const go = async (cam: boolean) => { setBusy(true); await start(cam); setBusy(false); };
  return (
    <div ref={me} className="relative">
      <button type="button" aria-expanded={box} onClick={() => setBox(!box)} className={cn("flex h-12 items-center gap-2 rounded-full px-3.5 text-[15.5px]", s === "on" ? "bg-[#6FCF97] text-[#0d2416]" : s === "asked" ? "hov-calls bg-[#C9A46A] text-[#1A0A14]" : "hover:bg-white/10")}><MicIcon off={mute} /><span className="max-sm:sr-only">{t(s === "on" ? "v.on" : may ? "v.nameCam" : "v.name")}</span></button>
      {box && <div className="z-50 rounded-[20px] max-sm:fixed max-sm:inset-x-3 max-sm:top-[calc(4.4rem+env(safe-area-inset-top))] sm:absolute sm:top-14 sm:right-0 sm:w-[21rem] bg-[#2a1423] p-5 shadow-2xl ring-1 ring-white/20"><p className="font-display text-[1.3rem] leading-tight">{t(s === "off" && may ? "v.nameCam" : `v.${s}`, { n: other })}</p><p className="mt-2 text-[15.5px] leading-relaxed text-white/80">{t(s === "bad" ? "v.badT" : s === "mic" ? "v.micT" : may ? "v.noteCam" : "v.note")}</p>{camBad && <p role="alert" className="mt-2 text-[15.5px] leading-relaxed text-[#F3B6A0]">{t("cam.bad")}</p>}
        <div className="mt-4 grid gap-2">{live ? <>{may && <button type="button" onClick={() => (near ? dark() : void light())} className={cn(ROOM_GHOST, "w-full gap-2.5")}><CamIcon off={!!near} />{t(near ? "cam.off" : "cam.on")}</button>}<button type="button" onClick={hush} className={cn(ROOM_GHOST, "w-full gap-2.5")}><MicIcon off={!mute} />{t(mute ? "v.unmute" : "v.mute")}</button><button type="button" onClick={() => { stop(); setBox(false); }} className={cn(ROOM_GHOST, "w-full")}>{t("v.stop")}</button></> : <><button type="button" disabled={busy} onClick={() => void go(false)} className={cn(ROOM_BTN, "w-full gap-2.5")}><MicIcon />{t(s === "asked" ? "v.answer" : s === "bad" ? "retry" : "v.start")}</button>{may && <button type="button" disabled={busy} onClick={() => void go(true)} className={cn(ROOM_GHOST, "w-full gap-2.5")}><CamIcon />{t(s === "asked" ? "cam.answer" : "cam.start")}</button>}</>}</div></div>}
    </div>
  );
}

const hm = (x: string) => new Date(x).toLocaleTimeString("sv-SE", { hour: "2-digit", minute: "2-digit" });
function Leave({ v, act, href }: { v: LiveView; act: P["act"]; href: string }) {
  const t = useTranslations("LiveTable"), [ask, setAsk] = useState(false), over = v.status === "done" || v.status === "closed";
  if (over || v.side === "reader" || v.side === "guest") return <Link href={href} aria-label={t("leave")} className="grid h-12 w-12 shrink-0 place-items-center rounded-full hover:bg-white/10"><Icon name="close" className="h-5 w-5" /></Link>;
  return <><button type="button" onClick={() => setAsk(true)} aria-label={t("leave")} className="grid h-12 w-12 shrink-0 place-items-center rounded-full hover:bg-white/10"><Icon name="close" className="h-5 w-5" /></button>
    {ask && <div className="fixed inset-0 z-40 grid place-items-end bg-black/60 p-4 sm:place-items-center"><div className="w-full max-w-md rounded-[26px] bg-[#2a1423] p-6 ring-1 ring-white/20"><p className="font-display text-[1.6rem] leading-tight">{t("leaveQ")}</p><p className="mt-2 text-[16.5px] leading-relaxed text-white/80">{t(v.kind === "two" ? "leaveTwo" : "leaveT")}</p><div className="mt-5 grid gap-2.5"><Link href={href} className={ROOM_BTN}>{t("leaveKeep")}</Link><button type="button" onClick={() => { void act("end"); setAsk(false); }} className={ROOM_GHOST}>{t("leaveEnd")}</button><button type="button" onClick={() => setAsk(false)} className="min-h-12 text-[16.5px]">{t("stay")}</button></div></div></div>}</>;
}

function Invite({ code, app }: { code: string; app?: boolean }) {
  const t = useTranslations("LiveTable"), loc = useLocale(), [done, setDone] = useState(false), [qr, setQr] = useState(""), url = typeof location === "undefined" ? "" : `${location.origin}/${loc}${app ? "/hovapp/live" : "/tarot/live"}/${code}`;
  useEffect(() => { void import("qrcode-generator").then((m) => { const q = m.default(0, "M"); q.addData(url); q.make(); setQr(q.createSvgTag({ scalable: true, margin: 2 })); }); }, [url]);
  const share = async () => { try { if (navigator.share) await navigator.share({ title: t("two.name"), text: t("two.invite"), url }); else { await navigator.clipboard.writeText(url); setDone(true); setTimeout(() => setDone(false), 2500); } } catch { /* closed */ } };
  return <div className="flex shrink-0 items-center gap-4 border-b border-white/15 px-5 py-4 sm:px-7">{qr && <span className="h-24 w-24 shrink-0 overflow-hidden rounded-[12px] bg-white [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: qr }} />}<div className="min-w-0"><p className="text-[16.5px] leading-snug">{t("two.wait")}</p><button type="button" onClick={() => void share()} className={cn(ROOM_BTN, "mt-3 min-h-11 px-5 text-[16px]")}>{t(done ? "copied" : "two.send")}</button></div></div>;
}

function End({ v, app }: { v: LiveView; app?: boolean }) {
  const t = useTranslations("LiveTable"), loc = useLocale(); useEffect(() => { track("live.end"); }, []);
  return <div className="rounded-[22px] border border-[#C9A46A]/50 bg-[#C9A46A]/10 p-6"><p className="font-display text-[1.6rem] leading-tight">{t(v.reading ? "savedQ" : v.kind === "two" ? "two.end" : v.status === "done" ? "ended" : "shut")}</p><p className="mt-2 text-[16.5px] leading-relaxed text-white/85">{t(v.reading ? "savedT" : v.kind === "two" ? "two.endT" : "shutT")}</p>{v.reading ? <Link href={`/readings/view/${v.reading}`} className={cn(ROOM_BTN, "mt-5")}>{t("openIt")}</Link> : <Link href={app ? "/hovapp/live" : "/tarot/live"} className={cn(ROOM_GHOST, "mt-5")}>{t("again")}</Link>}<span className="sr-only">{titlesOf(v.reader ?? {}, loc).join(", ")}</span></div>;
}

/** A question already answered at this table, folded. */
function PastRound({ i, x, spreads, faces, lines, who }: { i: number; x: LivePast; spreads: Spread[]; faces: { n: number; name: string }[]; lines: LiveLine[]; who: (l: LiveLine) => string }) {
  const t = useTranslations("LiveTable"), tr = useTranslations("TarotRoom"), lang = pickLang(useLocale()), sp = spreads.find((s) => s.id === x.spread), name = (p: number) => { const e = x.extra?.find((y) => y.p === p); return sp?.pos[p]?.name[lang] ?? e?.why ?? (e?.of !== undefined && sp?.pos[e.of] ? t("extra.of", { n: sp.pos[e.of]!.name[lang] }) : t("extra.name")); }, card = (p: number) => { const c = x.cards.find((y) => y.p === p); return c ? `${name(p)}: ${faces.find((f) => f.n === c.c)?.name ?? ""}${c.r ? `, ${tr("reversed")}` : ""}` : ""; };
  return (
    <details className="group rounded-[18px] bg-white/6 px-4 py-1"><summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 text-[16.5px] leading-snug [&::-webkit-details-marker]:hidden"><span className="min-w-0 flex-1"><span className="text-[#E3C98F]">{t("pastN", { n: i + 1 })}</span> · {x.q || t("noQ")}</span><Icon name="plus" className="h-4 w-4 shrink-0 transition-transform group-open:rotate-45" /></summary>
      <p className="pb-2 text-[15.5px] leading-relaxed text-white/75">{x.cards.map((c) => card(c.p)).join(" · ")}</p>
      {lines.map((l) => <div key={l.id} className="border-t border-white/12 py-3"><p className="text-[15px] text-[#E3C98F]">{who(l)}{l.card === TOGETHER ? ` · ${t("together")}` : l.card === FINAL ? ` · ${t("final")}` : l.card != null && card(l.card) ? ` · ${card(l.card)}` : ""}</p><p className="mt-0.5 text-[16.5px] leading-relaxed whitespace-pre-line">{l.body}</p></div>)}
    </details>
  );
}

/** Only for the reader: how long the table has been open, and how long it was meant to be. */
function Clock({ v, plan }: { v: LiveView; plan: number }) {
  const [now, setNow] = useState(() => Date.now()), gap = useRef<number | null>(null), over = v.status !== "open"; if (gap.current === null && v.now) gap.current = Date.parse(v.now) - Date.now();
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 10_000); return () => clearInterval(id); }, []);
  if (!v.opened || over) return null; const m = Math.max(0, Math.floor((now + (gap.current ?? 0) - Date.parse(v.opened)) / 60000));
  return <span className={cn("shrink-0 rounded-full px-3 py-1.5 text-[15px] tabular-nums", plan && m >= plan - 5 ? "bg-[#C9A46A] text-[#1A0A14]" : "bg-white/10")}>{m}{plan ? ` / ${plan}` : ""} min</span>;
}
