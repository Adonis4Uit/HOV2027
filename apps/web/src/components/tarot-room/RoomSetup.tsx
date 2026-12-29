"use client";
import { Speak } from "@/components/ui/Speak";
import { DelicateNote, useDelicate } from "@/components/ui/Delicate";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { CardBack } from "@/components/matrix/CardBack";
import { CardImage } from "@/components/matrix/CardImage";
import { cn } from "@/lib/cn";
import { deckRatio, isClassic, isFull, type Deck } from "@/lib/decks";
import { GROUPS, type Room, type Spread, TOPICS, type Topic } from "@/lib/spreads";
import { pickLang } from "@/lib/tarot";
import { useMyChart } from "@/components/hovapp/useMyChart";
import { type RoomCfg, type Way, WAYS } from "@/lib/tarot-rooms";
import { ROOM_BTN, SpreadMap } from "./kit";
import { useFaces } from "./RoomExtras";
import { AskHelp } from "./AskHelp";

export type Setup = { spread: string; topic: Topic; q: string; size: 22 | 78; rev: boolean; way: Way; /** My significator, 23–78. */ me?: number; names?: [string, string]; own?: boolean; clean?: boolean };

/** The court card of a Sun sign: its element gives the suit, its quality the person (cardinal = queen, fixed = king, mutable = knight). */
const COURT: Record<string, number> = Object.fromEntries((["aries:w:q", "taurus:p:k", "gemini:s:n", "cancer:c:q", "leo:w:k", "virgo:p:n", "libra:s:q", "scorpio:c:k", "sagittarius:w:n", "capricorn:p:q", "aquarius:s:k", "pisces:c:n"]).map((x) => { const [s, e, r] = x.split(":") as [string, "c" | "w" | "p" | "s", "n" | "q" | "k"]; return [s, { c: 23, w: 37, p: 51, s: 65 }[e] + { n: 11, q: 12, k: 13 }[r]]; }));

/** Before the cards: the question, the spread, the deck. */
export function RoomSetup({ room, spreads, decks, deck, setDeck, v, set, only22, hasMinors, cfg, onGo }: { /** Spreads of the Minor Arcana exist, but this deck has only the 22 major ones. */ hasMinors?: boolean; cfg: RoomCfg } & { room: Room; spreads: Spread[]; decks: Deck[]; deck?: Deck; setDeck: (s: string) => void; v: Setup; set: (p: Partial<Setup>) => void; only22: boolean; onGo: () => void }) {
  const dl = useDelicate(v.q), t = useTranslations("TarotRoom"), lang = pickLang(useLocale()), cur = spreads.find((s) => s.id === v.spread) ?? spreads[0]!, big = !!deck && isFull(deck), full = big && (v.size === 78 || !!cur.minors), { chart } = useMyChart(), sky = chart ? COURT[chart.sun.sign] : undefined, [hand, setHand] = useState(false), faces = useFaces(room, deck?.slug, cfg.signif && full && (hand || !!v.me || !!sky)), nameOf = (n?: number) => faces.find((f) => f.n === n)?.name ?? "";
  const chip = (on: boolean) => cn("min-h-11 rounded-full border px-4.5 text-[16px] transition-colors", on ? "border-[#C9A46A] bg-[#C9A46A] text-[#1A0A14]" : "border-white/25 hover:border-[#C9A46A]");
  return (
    <div className="mx-auto w-full max-w-[1280px] px-5 pt-6 pb-40 sm:px-8 lg:pt-10">
      <h2 className="max-w-3xl font-display text-[clamp(2.2rem,6vw,4rem)] leading-[1] text-balance">{t(`${room}.title`)}</h2>
      <p className="mt-4 max-w-2xl text-[17.5px] leading-relaxed text-white/80">{t(`${room}.lead`)}</p>

      <div className="mt-10 grid gap-x-14 gap-y-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="min-w-0 space-y-10">
          <div>
            <label htmlFor="room-q" className="font-display text-[1.6rem] leading-tight">{t(`${room}.q`)}</label>
            <textarea id="room-q" rows={3} maxLength={240} value={v.q} placeholder={t(`${room}.ph`)} onChange={(e) => set({ q: e.target.value.replace(/\n/g, " ") })} className="mt-3 block w-full resize-none rounded-[18px] border border-white/25 bg-black/25 p-4 text-[18px] leading-relaxed outline-none placeholder:text-white/45 focus:border-[#C9A46A]" /><Speak value={v.q} max={240} onText={(q) => set({ q: q.replace(/\n/g, " ") })} />
            {dl.kind && <DelicateNote kind={dl.kind} dark other={dl.stop} className="mt-4" />}
            <p className="mt-2 text-[15px] text-white/65">{t("qNote")}</p>
            {cfg.helpQ && !dl.stop && <AskHelp room={room} spreads={spreads} full={big} ai={cfg.helpAi} onPick={(r) => set({ q: r.q, ...(r.spread ? { spread: r.spread } : {}) })} />}
          </div>
          {room === "classic" && !cur.topic && (
            <fieldset>
              <legend className="font-display text-[1.6rem] leading-tight">{t("topic")}</legend>
              <div className="mt-3 flex flex-wrap gap-2.5">{TOPICS.map((k) => <button key={k} type="button" aria-pressed={v.topic === k} onClick={() => set({ topic: k })} className={chip(v.topic === k)}>{t(`topics.${k}`)}</button>)}</div>
            </fieldset>
          )}
          {decks.length > 1 && (
            <fieldset>
              <legend className="font-display text-[1.6rem] leading-tight">{t("deck")}</legend>
              <div className="hov-noscrollbar -mx-5 mt-4 flex gap-4 overflow-x-auto px-5 pt-2 pb-2 sm:mx-0 sm:flex-wrap sm:px-0">
                {decks.map((d) => { const on = d.slug === deck?.slug; return (
                  <button key={d.slug} type="button" aria-pressed={on} onClick={() => setDeck(d.slug)} className="group w-[86px] shrink-0 text-left">
                    <span style={{ aspectRatio: deckRatio(d) }} className={cn("relative block w-full overflow-hidden rounded-[8px] bg-[#1A1320] ring-2 transition duration-300", on ? "-translate-y-1.5 ring-[#C9A46A]" : "opacity-70 ring-white/10 group-hover:opacity-100")}>{d.cover ? <CardImage src={d.cover} alt="" sizes="86px" fit={isClassic(d) ? "contain" : "cover"} className={isClassic(d) ? "bg-[#F3EEE6]" : undefined} /> : <CardBack src={d.back} />}</span>
                    <span className={cn("mt-2.5 block text-[14.5px] leading-snug", on ? "text-[#F0D9A4]" : "text-white/75")}>{d.name[lang] || d.name.en}</span>
                  </button>
                ); })}
              </div>
            </fieldset>
          )}
          <div className="space-y-3 text-[16.5px]">
            {cur.minors && <p className="text-[16px] leading-relaxed text-[#E3C98F]">{t("minorsOnly")}</p>}
            {only22 && big && !cur.minors && <label className="flex min-h-11 cursor-pointer items-center gap-3.5"><input type="checkbox" checked={v.size === 22} onChange={(e) => set({ size: e.target.checked ? 22 : 78 })} className="h-5 w-5 accent-[#C9A46A]" />{t("majorsOnly")}</label>}
            {!big && <p className="text-[15.5px] text-white/70">{t("majorsDeck")}{hasMinors ? ` ${t("minorsNeed")}` : ""}</p>}
            <label className="flex min-h-11 cursor-pointer items-center gap-3.5"><input type="checkbox" checked={v.rev} onChange={(e) => set({ rev: e.target.checked })} className="h-5 w-5 accent-[#C9A46A]" />{t("withReversed")}</label>
            {v.rev && cfg.ways && (
              <fieldset className="border-l border-[#C9A46A]/60 pt-1 pl-5">
                <legend className="sr-only">{t("ways.title")}</legend>
                <p className="text-[16.5px] text-white/85">{t("ways.title")}</p>
                <div className="mt-2 space-y-1">{WAYS.map((k) => <label key={k} className="flex cursor-pointer items-start gap-3.5 py-2"><input type="radio" name="room-way" checked={v.way === k} onChange={() => set({ way: k })} className="mt-1 h-5 w-5 shrink-0 accent-[#C9A46A]" /><span className="min-w-0"><span className={cn("block text-[17px]", v.way === k && "text-[#F0D9A4]")}>{t(`ways.${k}`)}</span><span className="mt-0.5 block text-[15.5px] leading-relaxed text-white/70">{t(`ways.${k}Text`)}</span></span></label>)}</div>
              </fieldset>
            )}
          </div>
          {cur.duo && (
            <fieldset>
              <legend className="font-display text-[1.6rem] leading-tight">{t("x.names")}</legend>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">{([0, 1] as const).map((i) => <input key={i} value={v.names?.[i] ?? ""} maxLength={40} aria-label={t(i ? "x.name2" : "x.name1")} placeholder={t(i ? "x.name2" : "x.name1")} onChange={(e) => { const n: [string, string] = [v.names?.[0] ?? "", v.names?.[1] ?? ""]; n[i] = e.target.value.replace(/:/g, ""); set({ names: n }); }} className="h-13 min-w-0 rounded-[14px] border border-white/25 bg-black/25 px-4 text-[17px] outline-none placeholder:text-white/50 focus:border-[#C9A46A]" />)}</div>
            </fieldset>
          )}
          {cfg.signif && full && (
            <fieldset>
              <legend className="font-display text-[1.6rem] leading-tight">{t("me.title")}</legend>
              <p className="mt-1.5 max-w-xl text-[15.5px] leading-relaxed text-white/70">{t("me.text")}</p>
              <div className="mt-3 flex flex-wrap gap-2.5">
                <button type="button" aria-pressed={!v.me} onClick={() => { set({ me: undefined }); setHand(false); }} className={chip(!v.me && !hand)}>{t("me.none")}</button>
                {sky && <button type="button" aria-pressed={v.me === sky && !hand} onClick={() => { set({ me: sky }); setHand(false); }} className={chip(v.me === sky && !hand)}>{t("me.sky", { c: nameOf(sky) || "…" })}</button>}
                <button type="button" aria-pressed={hand} onClick={() => setHand(!hand)} className={chip(hand || (!!v.me && v.me !== sky))}>{v.me && v.me !== sky && nameOf(v.me) ? nameOf(v.me) : t("me.hand")}</button>
              </div>
              {hand && <ul className="hov-noscrollbar -mx-5 mt-4 flex scroll-px-5 gap-3 overflow-x-auto px-5 pt-2 pb-2 sm:mx-0 sm:grid sm:grid-cols-8 sm:px-0">{faces.filter((f) => f.n > 22 && (f.n - 23) % 14 > 9).map((f) => <li key={f.n} className="w-[74px] shrink-0 sm:w-auto"><button type="button" aria-pressed={v.me === f.n} aria-label={f.name} title={f.name} onClick={() => { set({ me: f.n }); setHand(false); }} className="block w-full text-left"><span style={{ aspectRatio: deckRatio(deck) }} className={cn("relative block overflow-hidden rounded-[6px] bg-[#F3EEE6] ring-2 transition", v.me === f.n ? "ring-[#F0D9A4]" : "ring-white/10 hover:ring-white/50")}><CardImage src={f.img} alt="" sizes="80px" fit={isClassic(deck) ? "contain" : "cover"} /></span><span className="mt-1.5 block text-[13.5px] leading-snug text-white/75 sm:hidden">{f.name}</span></button></li>)}</ul>}
            </fieldset>
          )}
          {(cfg.ownDeck || cfg.clean) && (
            <div className="space-y-3 border-t border-white/15 pt-6 text-[16.5px]">
              {cfg.ownDeck && <label className="flex cursor-pointer items-start gap-3.5 py-1"><input type="checkbox" checked={!!v.own} onChange={(e) => set({ own: e.target.checked })} className="mt-1 h-5 w-5 shrink-0 accent-[#C9A46A]" /><span><span className="block">{t("own.on")}</span><span className="mt-0.5 block text-[15.5px] leading-relaxed text-white/70">{t("own.onText")}</span></span></label>}
              {cfg.clean && !(v.own && cfg.ownDeck) && <label className="flex cursor-pointer items-start gap-3.5 py-1"><input type="checkbox" checked={!!v.clean} onChange={(e) => set({ clean: e.target.checked })} className="mt-1 h-5 w-5 shrink-0 accent-[#C9A46A]" /><span><span className="block">{t("clean.on")}</span><span className="mt-0.5 block text-[15.5px] leading-relaxed text-white/70">{t("clean.onText")}</span></span></label>}
            </div>
          )}
        </div>

        <fieldset className="min-w-0">
          <legend className="font-display text-[1.6rem] leading-tight">{t("spread")}</legend>
          {GROUPS[room].map((g) => { const list = spreads.filter((s) => s.group === g); if (!list.length) return null; return (
            <div key={g} className="mt-5 border-t border-white/15 pt-4">
              <p className="text-[16px] text-[#E3C98F]">{t(`groups.${g}`)}</p>
              <ul className="mt-2">
                {list.map((s) => { const on = s.id === cur.id; return (
                  <li key={s.id}>
                    <button type="button" aria-pressed={on} onClick={() => set({ spread: s.id })} className={cn("grid w-full grid-cols-[84px_minmax(0,1fr)_auto] items-center gap-4 rounded-[16px] px-3 py-3 text-left transition-colors", on ? "bg-[#C9A46A]/15 ring-1 ring-[#C9A46A]" : "hover:bg-white/6")}>
                      <SpreadMap pos={s.pos} figure={s.figure} on={on} className="h-14 w-full" />
                      <span className="min-w-0"><span className="block font-display text-[1.35rem] leading-tight">{s.name[lang]}</span><span className="mt-1 block text-[15.5px] leading-snug text-white/75">{s.when[lang]}</span></span>
                      <span className="self-start pt-1 text-[15px] whitespace-nowrap text-white/65">{t("n", { n: s.pos.length })}</span>
                    </button>
                  </li>
                ); })}
              </ul>
            </div>
          ); })}
        </fieldset>
      </div>

      {/* With thoughts of self-harm no cards are laid: only the note with the numbers. */}
      <div hidden={dl.stop} className="fixed inset-x-0 bottom-0 z-10 border-t border-white/12 bg-[#140a12]/92 px-5 pt-3.5 pb-[calc(0.9rem+env(safe-area-inset-bottom))] backdrop-blur sm:px-8">
        <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-4">
          <p className="hidden min-w-0 text-[16px] sm:block"><span className="text-[#E3C98F]">{cur.name[lang]}</span> · {deck?.name[lang] || deck?.name.en}</p>
          <button type="button" onClick={onGo} className={cn(ROOM_BTN, "w-full sm:w-auto")}>{t("start")}<Icon name="arrow" className="h-4 w-4" /></button>
        </div>
      </div>
    </div>
  );
}
