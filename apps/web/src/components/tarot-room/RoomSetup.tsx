"use client";
import { useLocale, useTranslations } from "next-intl";
import { Icon } from "@/components/icons/Icon";
import { CardBack } from "@/components/matrix/CardBack";
import { CardImage } from "@/components/matrix/CardImage";
import { cn } from "@/lib/cn";
import { deckRatio, isClassic, type Deck } from "@/lib/decks";
import { GROUPS, type Room, type Spread, TOPICS, type Topic } from "@/lib/spreads";
import { pickLang } from "@/lib/tarot";
import { ROOM_BTN, SpreadMap } from "./kit";

export type Setup = { spread: string; topic: Topic; q: string; size: 22 | 78; rev: boolean };

/** Before the cards: the question, the spread, the deck. */
export function RoomSetup({ room, spreads, decks, deck, setDeck, v, set, only22, onGo }: { room: Room; spreads: Spread[]; decks: Deck[]; deck?: Deck; setDeck: (s: string) => void; v: Setup; set: (p: Partial<Setup>) => void; only22: boolean; onGo: () => void }) {
  const t = useTranslations("TarotRoom"), lang = pickLang(useLocale()), cur = spreads.find((s) => s.id === v.spread) ?? spreads[0]!, big = !!deck && ["venus", "rws"].includes(deck.slug);
  const chip = (on: boolean) => cn("min-h-11 rounded-full border px-4.5 text-[16px] transition-colors", on ? "border-[#C9A46A] bg-[#C9A46A] text-[#1A0A14]" : "border-white/25 hover:border-[#C9A46A]");
  return (
    <div className="mx-auto w-full max-w-[1280px] px-5 pt-6 pb-40 sm:px-8 lg:pt-10">
      <h2 className="max-w-3xl font-display text-[clamp(2.2rem,6vw,4rem)] leading-[1] text-balance">{t(`${room}.title`)}</h2>
      <p className="mt-4 max-w-2xl text-[17.5px] leading-relaxed text-white/80">{t(`${room}.lead`)}</p>

      <div className="mt-10 grid gap-x-14 gap-y-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="min-w-0 space-y-10">
          <div>
            <label htmlFor="room-q" className="font-display text-[1.6rem] leading-tight">{t(`${room}.q`)}</label>
            <textarea id="room-q" rows={3} maxLength={240} value={v.q} placeholder={t(`${room}.ph`)} onChange={(e) => set({ q: e.target.value.replace(/\n/g, " ") })} className="mt-3 block w-full resize-none rounded-[18px] border border-white/25 bg-black/25 p-4 text-[18px] leading-relaxed outline-none placeholder:text-white/45 focus:border-[#C9A46A]" />
            <p className="mt-2 text-[15px] text-white/65">{t("qNote")}</p>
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
            {only22 && big && <label className="flex min-h-11 cursor-pointer items-center gap-3.5"><input type="checkbox" checked={v.size === 22} onChange={(e) => set({ size: e.target.checked ? 22 : 78 })} className="h-5 w-5 accent-[#C9A46A]" />{t("majorsOnly")}</label>}
            {!big && <p className="text-[15.5px] text-white/70">{t("majorsDeck")}</p>}
            <label className="flex min-h-11 cursor-pointer items-center gap-3.5"><input type="checkbox" checked={v.rev} onChange={(e) => set({ rev: e.target.checked })} className="h-5 w-5 accent-[#C9A46A]" />{t("withReversed")}</label>
          </div>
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
                      <SpreadMap pos={s.pos} on={on} className="h-14 w-full" />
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

      <div className="fixed inset-x-0 bottom-0 z-10 border-t border-white/12 bg-[#140a12]/92 px-5 pt-3.5 pb-[calc(0.9rem+env(safe-area-inset-bottom))] backdrop-blur sm:px-8">
        <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-4">
          <p className="hidden min-w-0 text-[16px] sm:block"><span className="text-[#E3C98F]">{cur.name[lang]}</span> · {deck?.name[lang] || deck?.name.en}</p>
          <button type="button" onClick={onGo} className={cn(ROOM_BTN, "w-full sm:w-auto")}>{t("start")}<Icon name="arrow" className="h-4 w-4" /></button>
        </div>
      </div>
    </div>
  );
}
