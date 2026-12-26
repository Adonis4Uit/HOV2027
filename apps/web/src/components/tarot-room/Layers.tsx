"use client";
// F19 «The reading in layers»: one sentence, the story, card by card, the symbols. Everybody stops where they like, or opens everything at once.
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { CardImage } from "@/components/matrix/CardImage";
import { cn } from "@/lib/cn";
import type { Drawn, Reading } from "./kit";
import { ROOM_BTN } from "./kit";

export type Layer = 0 | 1 | 2 | 3 | 4;
const KEY = "hov.room.layers";
/** The way chosen lasts as long as the tab: all at once, or in layers from the first sentence. */
export function useLayers(on: boolean, all: boolean) {
  const [at, setAt] = useState<Layer>(on && !all ? 1 : 0);
  useEffect(() => { if (!on || all) return; try { if (sessionStorage.getItem(KEY) === "all") setAt(0); } catch { /* storage closed */ } }, [on, all]);
  const set = (n: Layer) => { setAt(n); try { sessionStorage.setItem(KEY, n ? "layers" : "all"); } catch { /* storage closed */ } };
  return [on ? at : 0, set] as const;
}
/** `has` = the layers this reading really has. */
export function LayerBar({ at, set, has }: { at: Layer; set: (n: Layer) => void; has: Layer[] }) {
  const t = useTranslations("TarotRoom.layers");
  return (
    <nav aria-label={t("label")} className="hov-noscrollbar -mx-5 mt-8 flex gap-2.5 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
      {has.map((n, i) => <button key={n} type="button" aria-pressed={at === n} onClick={() => set(n)} className={cn("min-h-12 shrink-0 rounded-full border px-5 text-[16px] whitespace-nowrap transition-colors", at === n ? "border-[#C9A46A] bg-[#C9A46A] text-[#1A0A14]" : at > n ? "border-[#C9A46A]/70 text-[#F0D9A4]" : "border-white/25 hover:border-[#C9A46A]")}>{i + 1}. {t(`n${n as 1}`)}</button>)}
      <button type="button" aria-pressed={at === 0} onClick={() => set(at === 0 ? 1 : 0)} className={cn("min-h-12 shrink-0 rounded-full px-4 text-[16px] whitespace-nowrap underline underline-offset-[6px]", at === 0 ? "text-[#F0D9A4]" : "text-white/75 hover:text-white")}>{t(at === 0 ? "step" : "all")}</button>
    </nav>
  );
}
export function LayerNext({ at, set, has }: { at: Layer; set: (n: Layer) => void; has: Layer[] }) {
  const t = useTranslations("TarotRoom.layers"), next = has[has.indexOf(at) + 1]; if (!at || !next) return null;
  return <div className="mt-14 flex flex-wrap items-center gap-x-7 gap-y-3 border-t border-white/15 pt-8"><button type="button" onClick={() => { set(next); setTimeout(() => document.getElementById(`layer-${next}`)?.scrollIntoView({ behavior: "smooth", block: "start" }), 60); }} className={ROOM_BTN}>{t(`go${next as 2}`)}<Icon name="arrow" className="h-4 w-4 rotate-90" /></button><p className="max-w-md text-[16px] leading-relaxed text-white/70">{t("stop")}</p></div>;
}
type Spot = { id: string; name: string; text: string };
/** The last layer: what is drawn on the cards, two or three signs for each. */
export function SymbolsLayer({ drawn, r, deck, ratio, contain }: { drawn: Drawn[]; r: Reading; deck?: string; ratio: number; contain: boolean }) {
  const t = useTranslations("TarotRoom.layers"), lang = useLocale(), [got, setGot] = useState<Record<number, Spot[]>>({}), key = drawn.map((c) => c.n).join("."), [ready, setReady] = useState(false);
  useEffect(() => {
    let on = true; const seen = new Set<string>();
    void Promise.all(drawn.map(async (c) => { try { const x = await fetch(`/api/signs?n=${c.n}&l=${lang}&d=${deck ?? "venus"}`); return x.ok ? ((await x.json()) as { spots?: Spot[] }).spots ?? [] : []; } catch { return []; } })).then((all) => {
      if (!on) return; const out: Record<number, Spot[]> = {};
      // The same sign is told once, on the first card that shows it.
      all.forEach((list, i) => { const mine = list.filter((x) => !seen.has(x.id)).slice(0, drawn.length > 5 ? 2 : 3); mine.forEach((x) => seen.add(x.id)); out[i] = mine; }); setGot(out); setReady(true);
    });
    return () => { on = false; };
  }, [key, lang, deck]); // eslint-disable-line react-hooks/exhaustive-deps
  const some = r.cards.map((c, i) => ({ c, i, s: got[i] ?? [] })).filter((x) => x.s.length);
  return (
    <section id="layer-4" className="mt-20 scroll-mt-6"><h2 className="font-display text-[clamp(1.8rem,4.4vw,2.7rem)] leading-[1.05]">{t("n4")}</h2>
      {!ready ? <p role="status" className="mt-5 text-[17px] text-white/75">{t("wait")}</p> : !some.length ? <p className="mt-5 text-[17px] text-white/75">{t("none")}</p> : (
        <ul className="mt-8 grid gap-x-14 gap-y-10 lg:grid-cols-2">{some.map(({ c, i, s }) => <li key={i} className="grid grid-cols-[84px_minmax(0,1fr)] gap-5 border-t border-white/15 pt-6 sm:grid-cols-[108px_minmax(0,1fr)] sm:gap-7"><span className={cn("relative block w-full self-start overflow-hidden rounded-[8px] bg-[#F3EEE6]", c.rev && "rotate-180")} style={{ aspectRatio: ratio }}><CardImage src={c.img} alt="" sizes="108px" fit={contain ? "contain" : "cover"} /></span><div className="min-w-0"><h3 className="font-display text-[1.6rem] leading-tight">{c.name}</h3><dl className="mt-3 space-y-3">{s.map((x) => <div key={x.id}><dt className="text-[16.5px] text-[#E3C98F]">{x.name}</dt><dd className="text-[17px] leading-relaxed text-white/90">{x.text}</dd></div>)}</dl></div></li>)}</ul>
      )}
    </section>
  );
}
