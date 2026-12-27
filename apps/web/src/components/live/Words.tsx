"use client";
/** N94: the ready words at the live table: a few that suit this very moment, and the whole library with its search, by moment and by subject. */
import { useFeature } from "@/components/ui/SiteUi";
import { useLocale } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { l } from "@/components/desk/kit";
import { Icon } from "@/components/icons/Icon";
import { normalizePhrases, phraseIn } from "@/lib/admin-phrases";
import { useOften } from "@/lib/often";
import { cn } from "@/lib/cn";
import { finder } from "@/lib/find";
import { ABOUT_NAME, WHEN_NAME } from "@/lib/live-phrase-names";
import { type About, ABOUTS, livePhrases, type LivePhrase, type LivePhrasesCfg, type When, WHENS } from "@/lib/live-phrases";

const T = {
  fit: l("Pasuje teraz", "Fits now", "Adatte adesso"), more: l("Inne propozycje", "Other suggestions", "Altri suggerimenti"), all: l("Wszystkie gotowe zdania", "All the ready phrases", "Tutte le frasi pronte"), title: l("Gotowe zdania", "Ready phrases", "Frasi pronte"), find: l("Szukaj w zdaniach", "Search the phrases", "Cerca nelle frasi"), every: l("Wszystkie", "All", "Tutte"), often: l("Najczęstsze", "Most used", "Le più usate"), mine: l("Moje", "Mine", "Le mie"), none: l("Nie ma takiego zdania. Spróbuj krótszego słowa.", "There is no such phrase. Try a shorter word.", "Nessuna frase così. Prova con una parola più corta."), close: l("Zamknij", "Close", "Chiudi"), n: l("{n} zdań", "{n} phrases", "{n} frasi"), told: l("Zdania są w języku klientki; pod spodem widzisz je w swoim.", "The phrases are in the client's language; below each you see it in yours.", "Le frasi sono nella lingua della cliente; sotto le leggi nella tua."),
};
type L1 = "pl" | "en" | "it";
/** {card} and {place} take the name of the card on the table. */
const fill = (s: string, card: string, place: string) => { const x = s.replaceAll("{card}", card).replaceAll("{place}", place).trim(); return x.charAt(0).toUpperCase() + x.slice(1); };

export function Suggestions({ list, told, card, place, onUse, onAll }: { list: LivePhrase[]; told: L1; card: string; place: string; onUse: (s: string) => void; onAll: () => void }) {
  const L = useLocale() as L1, t = (k: keyof typeof T) => T[k][L] ?? T[k].en, [from, setFrom] = useState(0), show = Array.from({ length: Math.min(3, list.length) }, (_, i) => list[(from + i) % list.length]!);
  useEffect(() => { setFrom(0); }, [list]);
  return (
    <section className="mt-5"><div className="flex items-center justify-between gap-3"><h4 className="font-display text-[1.3rem] leading-tight">{t("fit")}</h4>{list.length > 3 && <button type="button" onClick={() => setFrom((from + 3) % list.length)} className="min-h-11 text-[15px] text-[#E3C98F] underline underline-offset-4">{t("more")}</button>}</div>
      <ul className="mt-1 divide-y divide-white/12">{show.map((x) => <li key={x.id}><button type="button" onClick={() => onUse(fill(x.t[told] || x.t.pl, card, place))} className="group flex w-full items-start gap-3 py-3 text-left"><Icon name="plus" className="mt-1 h-4 w-4 shrink-0 text-[#E3C98F] transition-transform group-hover:rotate-90" /><span><span lang={told} className="block text-[16px] leading-snug">{fill(x.t[told] || x.t.pl, card, place)}</span>{told !== L && <span className="mt-1 block text-[14.5px] leading-snug text-white/60">{fill(x.t[L], card, place)}</span>}</span></button></li>)}</ul>
      <button type="button" onClick={onAll} className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-full border border-white/25 px-4 text-[15.5px] hover:border-[#C9A46A]"><Icon name="search" className="h-4 w-4" />{t("all")}</button>
    </section>
  );
}

export function PhraseShelf({ cfg, mine, told, card, place, about: firstAbout, when: firstWhen, onUse, onClose }: { cfg: LivePhrasesCfg; mine?: unknown; told: L1; card: string; place: string; about: About | null; when: When | null; onUse: (s: string) => void; onClose: () => void }) {
  const L = useLocale() as L1, t = (k: keyof typeof T) => T[k][L] ?? T[k].en, [q, setQ] = useState(""), [when, setWhen] = useState<When | "mine" | "often" | "">(firstWhen ?? ""), [about, setAbout] = useState<About | "">(""), box = useRef<HTMLInputElement>(null);
  const own = useMemo(() => normalizePhrases(mine).map((p) => ({ id: `m.${p.k}`, text: phraseIn(p, told), low: told !== L ? phraseIn(p, L) : "" })), [mine, told, L]), all = useMemo(() => livePhrases(cfg), [cfg]);
  useEffect(() => { if (matchMedia("(pointer:fine)").matches) box.current?.focus(); const k = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } }; document.addEventListener("keydown", k, true); return () => document.removeEventListener("keydown", k, true); }, [onClose]);
  const used = useOften(useFeature("oftenPhrases")); const usedRows = (q: ((s: string) => boolean) | null) => used.filter((x) => (q || when === "often") && !about && (!q || q(x.body)));
  const hit = finder(q), rows = all.filter((x) => (hit || !when || when === x.when) && (!about || x.about === about) && (!hit || hit(`${x.t.pl} ${x.t.en} ${x.t.it} ${WHEN_NAME[x.when][L]} ${x.about ? ABOUT_NAME[x.about][L] : ""}`))), mineRows = own.filter((x) => (hit || !when || when === "mine") && !about && (!hit || hit(`${x.text} ${x.low}`))), often = usedRows(hit || null), list = (when === "mine" || when === "often") && !hit ? [] : firstAbout && !about ? [...rows].sort((a, b) => Number(b.about === firstAbout) - Number(a.about === firstAbout)) : rows, n = list.length + mineRows.length + often.length;
  const pill = (on: boolean) => cn("min-h-11 shrink-0 rounded-full border px-4 text-[15.5px] whitespace-nowrap transition-colors", on ? "border-[#C9A46A] bg-[#C9A46A] text-[#1A0A14]" : "border-white/25 hover:border-white/55"), row = (id: string, text: string, low: string, tag: string) => <li key={id}><button type="button" onClick={() => { onUse(fill(text, card, place)); onClose(); }} className="w-full rounded-[16px] px-4 py-3.5 text-left transition-colors hover:bg-white/8"><span lang={told} className="block text-[17px] leading-snug">{fill(text, card, place)}</span>{low && <span className="mt-1 block text-[15px] leading-snug text-white/60">{fill(low, card, place)}</span>}<span className="mt-1.5 block text-[14.5px] text-[#E3C98F]">{tag}</span></button></li>;
  return createPortal(
    <div role="dialog" aria-modal aria-label={t("title")} className="fixed inset-0 z-[130] flex text-[#FBF3E8] items-end justify-center bg-black/65 sm:items-center sm:p-6" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }} data-no-phrases>
      <div className="hov-two-in flex h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-t-[26px] bg-[#241020] shadow-2xl ring-1 ring-white/15 sm:h-[min(84dvh,860px)] sm:rounded-[26px]">
        <header className="flex shrink-0 items-start gap-3 px-5 pt-5 sm:px-7"><div className="min-w-0 flex-1"><h2 className="font-display text-[1.8rem] leading-tight">{t("title")}</h2>{told !== L && <p className="mt-1 text-[15px] leading-snug text-white/70">{t("told")}</p>}</div><button type="button" onClick={onClose} aria-label={t("close")} className="grid h-12 w-12 shrink-0 place-items-center rounded-full hover:bg-white/10"><Icon name="close" className="h-5 w-5" /></button></header>
        <div className="shrink-0 px-5 pt-3 sm:px-7"><label className="flex min-h-13 items-center gap-3 rounded-full border border-white/25 bg-black/30 px-5 focus-within:border-[#C9A46A]"><Icon name="search" className="h-5 w-5 shrink-0 text-white/60" /><span className="sr-only">{t("find")}</span><input ref={box} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("find")} className="min-w-0 flex-1 bg-transparent py-3 text-[17px] outline-none placeholder:text-white/50" /></label></div>
        <div className="hov-noscrollbar flex shrink-0 gap-2 overflow-x-auto px-5 pt-4 sm:px-7"><button type="button" aria-pressed={!when} onClick={() => setWhen("")} className={pill(!when)}>{t("every")}</button>{used.length > 0 && <button type="button" aria-pressed={when === "often"} onClick={() => { setWhen("often"); setAbout(""); }} className={pill(when === "often")}>{t("often")}</button>}{own.length > 0 && <button type="button" aria-pressed={when === "mine"} onClick={() => { setWhen("mine"); setAbout(""); }} className={pill(when === "mine")}>{t("mine")}</button>}{WHENS.map((k) => <button key={k} type="button" aria-pressed={when === k} onClick={() => setWhen(k)} className={pill(when === k)}>{WHEN_NAME[k][L]}</button>)}</div>
        {when !== "mine" && when !== "often" && <div className="hov-noscrollbar flex shrink-0 gap-1.5 overflow-x-auto px-5 pt-2.5 sm:px-7">{ABOUTS.map((k) => <button key={k} type="button" aria-pressed={about === k} onClick={() => { setAbout(about === k ? "" : k); if (about !== k) setWhen(""); }} className={cn("min-h-10 shrink-0 rounded-full px-3.5 text-[15px] whitespace-nowrap", about === k ? "bg-white text-[#1A0A14]" : "bg-white/8 hover:bg-white/16")}>{ABOUT_NAME[k][L]}</button>)}</div>}
        <p role="status" className="shrink-0 px-5 pt-3 text-[15px] text-white/65 sm:px-7">{n ? t("n").replace("{n}", String(n)) : t("none")}</p>
        <ul className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pt-1 pb-[calc(1.2rem+env(safe-area-inset-bottom))] sm:px-4 md:columns-2 md:gap-2 [&>li]:break-inside-avoid">{often.map((x) => row(`o.${x.id}`, x.body, "", t("often")))}{mineRows.map((x) => row(x.id, x.text, x.low, t("mine")))}{list.map((x) => row(x.id, x.t[told] || x.t.pl, told !== L ? x.t[L] : "", `${WHEN_NAME[x.when][L]}${x.about ? ` · ${ABOUT_NAME[x.about][L]}` : ""}`))}</ul>
      </div>
    </div>, document.body);
}
