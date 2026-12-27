"use client";
// Idea 27 of N48 (switch «seasonSpread»): four cards at the beginning of every season, kept; the next time they lie beside the new ones.
import { CardName } from "@/components/matrix/CardName";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { DeckBack } from "@/components/matrix/CardBack";
import { cn } from "@/lib/cn";
import { ARCANUM_SKY } from "@/lib/decks";
import { type Item, useItems } from "@/lib/my-items";
import { type Season, seasonFromRef, seasonOf, seasonYear } from "@/lib/season-of";
import { track } from "@/lib/track";
import { drawCards } from "@/components/tarot/useFullDeck";
import { GOLD_BTN, H2, Kept, type Laid, lineOf, MiniCard, Opening, useCardName } from "./kit";

type Spread = { cards: Laid[]; note?: string };
const P = [0, 1, 2, 3] as const, GLOW = { 1: "#3d4a2c", 2: "#5a3416", 3: "#5b2320", 4: "#1f3050" } as const;
const EL: Record<string, string> = { aries: "fire", leo: "fire", sagittarius: "fire", sun: "fire", mars: "fire", jupiter: "fire", taurus: "earth", virgo: "earth", capricorn: "earth", saturn: "earth", gemini: "air", libra: "air", aquarius: "air", mercury: "air", venus: "earth", cancer: "water", scorpio: "water", pisces: "water", moon: "water" };
/** The element that most of the four cards share, when at least two do and no other has as many. */
function element(cards: Laid[]) {
  const m = new Map<string, number>();
  cards.forEach((c) => { const s = ARCANUM_SKY[c.n], e = s?.element ?? EL[s?.sign ?? s?.planet ?? ""]; if (e) m.set(e, (m.get(e) ?? 0) + 1); });
  const [a, b] = [...m].sort((x, y) => y[1] - x[1]);
  return a && a[1] > 1 && a[1] !== b?.[1] ? (a[0] as "fire" | "earth" | "air" | "water") : null;
}

export function SeasonSpread({ app }: { app?: boolean }) {
  const t = useTranslations("SeasonSpread"), tt = useTranslations("ThemeSpreads"), tm = useTranslations("Mine"), fmt = useFormatter(), { arcanum, name, lang } = useCardName(), { items, put, where, signed } = useItems<Spread>("season"), id = useId();
  const [s, setS] = useState<Season | null>(null), [open, setOpen] = useState<number[] | null>(null), [note, setNote] = useState<string | null>(null), [state, setState] = useState<"" | "ok" | "bad">(""), table = useRef<HTMLDivElement>(null), line = lineOf(app);
  useEffect(() => setS(seasonOf(new Date())), []);
  const mine = s && items ? items.find((x) => x.ref === s.ref) : undefined, before = s && items ? items.filter((x) => x.ref !== s.ref && seasonFromRef(x.ref)).sort((a, b) => (a.ref < b.ref ? 1 : -1)) : [], last = before[0];
  // Cards laid now are turned by hand; cards laid another day are already open.
  const up = (i: number) => !open || open.includes(i), all = !!mine && P.every(up), title = (x: { n: number; year: number }) => t("year", { season: t(`n.${x.n}` as "n.1"), year: seasonYear(x) }), lab = (x: Item<Spread>) => title(seasonFromRef(x.ref)!);
  const lay = async () => { if (!s) return; setState(""); setOpen([]); setNote(null); if (await put(s.ref, { cards: drawCards(22, 4).map((c) => (c.rev ? c : { n: c.n })) }, new Date().toISOString())) { track("season.lay"); window.setTimeout(() => table.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60); } else setState("bad"); };
  const keep = async () => { if (!s || !mine) return; const x = (note ?? "").trim().slice(0, 300); setState((await put(s.ref, { cards: mine.data.cards, ...(x ? { note: x } : {}) }, mine.at)) ? "ok" : "bad"); };
  const fresh = !!mine && Date.now() - new Date(mine.at).getTime() < 86_400_000, el = mine ? element(mine.data.cards) : null, back = mine && last ? mine.data.cards.filter((c) => last.data.cards.some((x) => x.n === c.n)) : [];
  return (
    <div className="space-y-16 md:space-y-24">
      <Opening pic="season" title={t("title")} lead={t("lead")} glow={GLOW[s?.n ?? 4]}>
        {s && items && <>
          <p className="mt-8 font-display text-[clamp(1.7rem,5vw,2.4rem)] leading-tight">{title(s)}</p>
          <p className="mt-1 text-[16.5px] text-white/75">{t("until", { date: fmt.dateTime(s.to, { day: "numeric", month: "long", year: "numeric" }) })}</p>
          {!mine && <button type="button" onClick={() => void lay()} className={cn(GOLD_BTN, "mt-7")}>{t("lay")}<Icon name="arrow" className="h-4 w-4" /></button>}
          <Kept signed={signed} where={where} app={app} here={app ? "/hovapp/season" : "/tarot/season"} className="mt-6" />
        </>}
      </Opening>

      {mine && <section ref={table} className="scroll-mt-28">
        {!all && <p className="mb-7 max-w-xl text-[17px] leading-relaxed" aria-live="polite">{t("tap")}</p>}
        <ol className="grid gap-x-6 gap-y-10 md:grid-cols-2 xl:grid-cols-4">
          {P.map((i) => { const c = mine.data.cards[i]; if (!c) return null; const o = up(i), a = arcanum(c.n); return (
            <li key={`${mine.at}${i}`} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-5 xl:block">
              <div className="[perspective:1000px] xl:max-w-[230px]"><div className="grid transition-transform duration-700 [transform-style:preserve-3d] motion-reduce:transition-none" style={{ transform: o ? "rotateY(180deg)" : "none" }}>
                <button type="button" disabled={o} onClick={() => setOpen((x) => [...(x ?? []), i])} aria-label={t("turn", { name: t(`p.${i}.n`) })} className="relative col-start-1 row-start-1 block aspect-[2/3] w-full rounded-[10px] [backface-visibility:hidden]"><DeckBack mark={i + 1} /></button>
                <div aria-hidden={!o} className="col-start-1 row-start-1 [backface-visibility:hidden] [transform:rotateY(180deg)]">{o && <MiniCard c={c} sizes="(min-width: 1280px) 230px, 40vw" />}</div>
              </div></div>
              <div className="min-w-0 xl:mt-5">
                <h2 className="font-display text-[1.6rem] leading-tight">{t(`p.${i}.n`)}</h2>
                <p className="mt-1 text-[15px] leading-snug opacity-70">{t(`p.${i}.h`)}</p>
                {o && <div aria-live="polite" className="mt-4 animate-[hov-fade-in_.6s_.2s_both]"><p className="text-[16px] text-gold"><CardName t={name(c)} /></p><p className="mt-1.5 text-[17px] leading-relaxed">{c.rev ? a.shadow[lang] : a.style[lang]}</p></div>}
              </div>
            </li>); })}
        </ol>
        {all && <div className="mt-12 max-w-2xl">
          {el && <p className="mb-7 font-display text-[1.6rem] leading-snug">{t("element", { element: t(`el.${el}`) })}</p>}
          <label htmlFor={id} className="block text-[15px] opacity-75">{t("note")}</label>
          <div className="mt-1 flex flex-col gap-3 sm:flex-row sm:items-end"><input id={id} value={note ?? mine.data.note ?? ""} maxLength={300} placeholder={t("notePh")} onChange={(e) => { setNote(e.target.value); setState(""); }} className={cn("h-14 w-full min-w-0 border-b-2 bg-transparent font-display text-[1.35rem] outline-none placeholder:text-current placeholder:opacity-40 focus:border-[#C9A46A]", app ? "border-white/25" : "border-ink/25")} /><button type="button" disabled={note === null || state === "ok"} onClick={() => void keep()} className={cn(GOLD_BTN, "min-h-13 shrink-0 px-7")}>{t(state === "ok" ? "saved" : "save")}</button></div>
          {state === "bad" && <p role="alert" className="mt-3 text-[16px]">{tm("failed")}</p>}
          {fresh && <button type="button" onClick={() => void lay()} className="mt-5 min-h-12 text-[16px] underline underline-offset-[6px] opacity-80 hover:opacity-100">{t("again")}</button>}
        </div>}
      </section>}

      {all && <section><h2 className={H2}>{t("compare")}</h2>
        {!last ? <p className="mt-5 max-w-xl text-[17px] leading-relaxed opacity-85">{t("noPrev")}</p> : <>
          {back.map((c) => <p key={c.n} className="mt-5 font-display text-[1.5rem] leading-snug text-gold">{t("same", { card: name({ n: c.n }) })}</p>)}
          <div className={cn("mt-8 border-b", line)}>
            <div className="grid grid-cols-2 gap-4 pb-3 text-[15px] opacity-75 md:grid-cols-[minmax(0,3fr)_minmax(0,4fr)_minmax(0,4fr)]"><span className="hidden md:block" /><span>{lab(last)}</span><span>{title(s!)}</span></div>
            {P.map((i) => <div key={i} className={cn("grid grid-cols-2 gap-x-4 gap-y-3 border-t py-6 md:grid-cols-[minmax(0,3fr)_minmax(0,4fr)_minmax(0,4fr)]", line)}><h3 className="col-span-2 font-display text-[1.35rem] leading-tight md:col-span-1">{t(`p.${i}.n`)}</h3>{[last.data.cards[i], mine!.data.cards[i]].map((c, k) => c && <div key={k} className={cn("flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:gap-4", k === 0 && "opacity-75")}><span className="w-16 shrink-0"><MiniCard c={c} alt={false} sizes="64px" /></span><span className="min-w-0 text-[16.5px] leading-snug"><CardName t={name(c)} /></span></div>)}</div>)}
          </div>
          {last.data.note && <p className="mt-5 text-[17px] opacity-85">{t("said", { note: last.data.note })}</p>}
        </>}
      </section>}

      {before.length > 1 && <section><h2 className={H2}>{t("old")}</h2><div className={cn("mt-6 border-b", line)}>{before.slice(1).map((x) => <details key={x.ref} className={cn("group border-t", line)}><summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 font-display text-[1.4rem] [&::-webkit-details-marker]:hidden">{lab(x)}<Icon name="plus" className="h-4 w-4 text-gold transition-transform group-open:rotate-45" /></summary><ol className="grid grid-cols-2 gap-5 pb-7 sm:grid-cols-4">{x.data.cards.map((c, i) => <li key={i}><MiniCard c={c} alt={false} sizes="200px" /><p className="mt-2 text-[14px] opacity-70">{t(`p.${i}.n` as "p.0.n")}</p><p className="text-[16px]"><CardName t={name(c)} /></p></li>)}</ol>{x.data.note && <p className="pb-7 text-[17px]">{t("said", { note: x.data.note })}</p>}</details>)}</div></section>}
      <p className="max-w-2xl text-[15px] leading-relaxed opacity-70">{tt("note")}</p>
    </div>
  );
}
