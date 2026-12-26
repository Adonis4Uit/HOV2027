"use client";
// E57 (switch «cardNotebook»): the notebook of who studies: one's own meanings beside those of House of Venus, for the 78 cards, with search, filters and a PDF to print.
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { GOLD_BTN, H2, Kept, lineOf, MiniCard, Opening, useCardName } from "@/components/mine/kit";
import { useFullDeck } from "@/components/tarot/useFullDeck";
import { useFeature } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { finder } from "@/lib/find";
import { minorSlug, SUIT, SUITS } from "@/lib/minor";
import { useItems } from "@/lib/my-items";
import { track } from "@/lib/track";

export type Note = { u?: string; r?: string; w?: string };
/** Upright and reversed meaning of House of Venus, by card number. */
export type Ours = Record<number, [string, string]>;
const MAX = 1200, WORDS = 90, ALL = 78, nums = Array.from({ length: ALL }, (_, i) => i + 1);
const groupOf = (n: number) => (n <= 22 ? "major" : SUITS[Math.floor((n - 23) / 14)]!);
export const cardPath = (n: number) => (n <= 22 ? `/tarot/${n}` : `/tarot/${minorSlug(SUITS[Math.floor((n - 23) / 14)]!, ((n - 23) % 14) + 1)}`);
const PAPER = { background: "repeating-linear-gradient(#FBF5EA 0 33px, #d9c8ac 33px 34px)", backgroundPosition: "0 10px", backgroundAttachment: "local" } as const;
const FIELD = "mt-2 block w-full resize-y rounded-[12px] border-0 px-4 py-[10px] text-[17px] leading-[34px] text-[#2A1A20] outline-none ring-1 ring-[#2A1A20]/12 placeholder:text-[#2A1A20]/45 focus-visible:ring-2 focus-visible:ring-[#A97F3F]";

/** The note of one card: read, changed and kept by itself a moment after the last letter. */
export function useNote(n: number) {
  const { items, put, drop, signed, where } = useItems<Note>("cardnote"), ref = String(n), kept = items?.find((x) => x.ref === ref)?.data, [f, setF] = useState<Note | null>(null), [state, setState] = useState<"" | "ok" | "bad">(""), v = f ?? kept ?? {}, dirty = useRef<{ n: number; v: Note } | null>(null);
  const save = useCallback(async () => { const d = dirty.current; if (!d) return; dirty.current = null; const x: Note = { u: d.v.u?.trim().slice(0, MAX) || undefined, r: d.v.r?.trim().slice(0, MAX) || undefined, w: d.v.w?.trim().slice(0, WORDS) || undefined }, full = x.u || x.r || x.w, ok = full ? await put(String(d.n), x) : (await drop(String(d.n)), true); setState(ok ? "ok" : "bad"); if (!ok) dirty.current ??= d; else if (full) track("notebook.write"); }, [put, drop]);
  const set = (p: Note) => { const nv = { ...v, ...p }; dirty.current = { n, v: nv }; setF(nv); setState(""); };
  useEffect(() => { if (!f || !dirty.current) return; const h = window.setTimeout(() => void save(), 1200); return () => window.clearTimeout(h); }, [f, save]);
  // Another card, or the page left in the middle of a sentence: what was written is kept first.
  useEffect(() => { setF(null); setState(""); return () => { void save(); }; }, [n, save]);
  return { items, v, set, save, state, signed, where };
}

export function NoteFields({ h, dark }: { h: ReturnType<typeof useNote>; dark?: boolean }) {
  const t = useTranslations("CardNotebook"), tm = useTranslations("Mine"), lab = cn("block font-display text-[1.35rem] leading-tight", dark && "text-[#2A1A20]");
  return (
    <div className="space-y-5">
      <label className="block"><span className={lab}>{t("words")}</span><input value={h.v.w ?? ""} maxLength={WORDS} disabled={!h.items} onChange={(e) => h.set({ w: e.target.value })} onBlur={() => void h.save()} placeholder={t("wordsPh")} className="mt-2 block min-h-12 w-full rounded-[12px] border-0 bg-[#FBF5EA] px-4 text-[17px] text-[#2A1A20] ring-1 ring-[#2A1A20]/12 outline-none placeholder:text-[#2A1A20]/45 focus-visible:ring-2 focus-visible:ring-[#A97F3F]" /></label>
      {(["u", "r"] as const).map((k) => <label key={k} className="block"><span className={lab}>{t(k === "u" ? "up" : "rev")}</span><textarea rows={k === "u" ? 5 : 3} maxLength={MAX} disabled={!h.items} value={h.v[k] ?? ""} onChange={(e) => h.set({ [k]: e.target.value })} onBlur={() => void h.save()} placeholder={t(k === "u" ? "upPh" : "revPh")} className={FIELD} style={PAPER} /></label>)}
      <p role="status" className={cn("min-h-6 text-[15px]", dark ? "text-[#2A1A20]/70" : "opacity-70")}>{h.state === "ok" ? t("kept") : h.state === "bad" ? tm("failed") : ""}</p>
    </div>
  );
}

/** Under the classic meaning, on the page of a card. */
export function MyCardNote({ n }: { n: number }) {
  const t = useTranslations("CardNotebook"), h = useNote(n), on = useFeature("cardNotebook");
  if (!on) return null;
  return (
    <section className="rounded-[24px] bg-[#F4ECDF] p-6 text-[#2A1A20] sm:p-9">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2"><h2 className="font-display text-[clamp(1.7rem,4vw,2.3rem)] leading-none">{t("mine")}</h2><Link href={`/tarot/notebook#c${n}`} className="inline-flex min-h-11 items-center text-[16px] underline underline-offset-[6px]">{t("open")}</Link></div>
      <p className="mt-3 mb-6 max-w-2xl text-[16.5px] leading-relaxed text-[#2A1A20]/80">{t("onCard")}</p>
      <NoteFields h={h} dark />
      <Kept signed={h.signed} where={h.where} here={cardPath(n)} />
    </section>
  );
}

export function CardNotebook({ ours, app }: { ours: Ours; app?: boolean }) {
  const t = useTranslations("CardNotebook"), { arcanum, lang } = useCardName(), { load } = useFullDeck(lang), line = lineOf(app), [n, setN] = useState(1), h = useNote(n), { items } = h;
  const [g, setG] = useState<"all" | "done" | "open" | "major" | (typeof SUITS)[number]>("all"), [q, setQ] = useState(""), [hide, setHide] = useState(false), [seen, setSeen] = useState(0), [busy, setBusy] = useState(false), [both, setBoth] = useState(true), book = useRef<HTMLElement>(null);
  useEffect(() => { void load(); }, [load]);
  // The page of a card opens the notebook at that card.
  useEffect(() => { const k = Number(/^#c(\d+)$/.exec(window.location.hash)?.[1]); if (k >= 1 && k <= ALL) { setN(k); book.current?.scrollIntoView({ block: "start" }); } }, []);
  const mine = useMemo(() => new Map((items ?? []).map((x) => [Number(x.ref), x.data] as const).filter(([k]) => k >= 1 && k <= ALL)), [items]);
  const name = (k: number) => arcanum(k).title[lang], old = (k: number) => (k <= 22 ? arcanum(k).name[lang] : ""), find = q.trim() ? finder(q) : null, note = (k: number) => { const x = mine.get(k); return [x?.w, x?.u, x?.r].filter(Boolean).join(" "); };
  const list = nums.filter((k) => (g === "all" || (g === "done" ? mine.has(k) : g === "open" ? !mine.has(k) : groupOf(k) === g)) && (!find || find(`${name(k)} ${old(k)} ${note(k)}`)));
  const go = (k: number, move = true) => { setN(k); setSeen(0); if (move) window.setTimeout(() => book.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50); };
  const show = !hide || seen === n, o = ours[n]!;
  const pdf = async () => {
    setBusy(true);
    try {
      await h.save(); const [{ downloadPdf }, { pictureBytes, cardBlock, own }] = await Promise.all([import("@/lib/pdf/download"), import("@/lib/pdf/card-bytes")]), images: Record<string, Uint8Array> = {}, done = nums.filter((k) => mine.has(k));
      for (const k of done) { const s = arcanum(k).image, b = await pictureBytes(typeof s === "string" ? s : (s?.src ?? ""), 180); if (b) images[`c${k}`] = b; }
      const body = done.map((k) => { const x = mine.get(k)!; return cardBlock({ img: images[`c${k}`] && `c${k}`, k: old(k), t: name(k), lines: [x.w && `**${own(x.w).trim()}**`, x.u && `**${t("up")}.** ${x.u}`, x.r && `**${t("rev")}.** ${x.r}`, both && `@m *House of Venus.* ${ours[k]![0]}`] }); }).join("\n\n");
      await downloadPdf({ title: t("title"), kicker: "House of Venus", subtitle: t("done", { n: done.length }), body, images, footer: "House of Venus · houseofvenus.pl", file: "house-of-venus-notebook" }); track("notebook.pdf");
    } finally { setBusy(false); }
  };
  const chip = (k: typeof g, x: string) => <button key={k} type="button" aria-pressed={g === k} onClick={() => setG(k)} className={cn("min-h-12 rounded-full border px-5 text-[16px]", g === k ? "border-gold bg-gold/15" : cn(line, "hover:border-gold"))}>{x}</button>;
  return (
    <div className="space-y-16 md:space-y-24">
      <Opening title={t("title")} lead={t("lead")} glow="#24344a" art={<div aria-hidden className="mx-auto flex w-full max-w-[420px] justify-center">{[3, 18, 20].map((k, i) => <span key={k} className={cn("block w-[38%]", i > 0 && "-ml-[8%]")} style={{ transform: `rotate(${(i - 1) * 7}deg) translateY(${Math.abs(i - 1) * 12}px)` }}><MiniCard c={{ n: k }} sizes="170px" alt={false} /></span>)}</div>}>
        <div className="mt-8 max-w-md"><p className="text-[17px]">{t("done", { n: mine.size })}</p><span aria-hidden className="mt-3 block h-2 overflow-hidden rounded-full bg-white/15"><span className="block h-full rounded-full bg-[#C9A46A] transition-[width] duration-700" style={{ width: `${(mine.size / ALL) * 100}%` }} /></span></div>
        <button type="button" onClick={() => go(nums.find((k) => !mine.has(k)) ?? 1)} className={cn(GOLD_BTN, "mt-8")}>{t(mine.size ? "next" : "start")}<Icon name="arrow" className="h-4 w-4" /></button>
      </Opening>

      <section ref={book} className="scroll-mt-24">
        <div className="overflow-hidden rounded-[26px] bg-[#F4ECDF] text-[#2A1A20] shadow-[0_40px_80px_-50px_rgba(0,0,0,.65)] lg:grid lg:grid-cols-2">
          <div className="relative p-6 sm:p-10 lg:border-r lg:border-[#2A1A20]/12">
            <div className="grid grid-cols-[104px_minmax(0,1fr)] items-end gap-5 sm:grid-cols-[150px_minmax(0,1fr)] sm:gap-7"><MiniCard key={n} c={{ n }} sizes="150px" className="hov-rise" /><div className="min-w-0"><h2 className="font-display text-[clamp(1.8rem,5vw,2.7rem)] leading-[1.02] text-balance">{name(n)}</h2>{old(n) && <p className="mt-1.5 text-[16px] text-[#2A1A20]/70">{old(n)}</p>}<Link href={app ? "/hovapp/library" : cardPath(n)} className="mt-2 inline-flex min-h-11 items-center text-[16px] underline underline-offset-[6px]">{t("page")}</Link></div></div>
            <div className="mt-7 flex flex-wrap items-center justify-between gap-x-6"><h3 className="font-display text-[1.45rem]">{t("ours")}</h3><button type="button" aria-pressed={hide} onClick={() => { setHide(!hide); setSeen(0); }} className="min-h-11 text-[15.5px] underline underline-offset-[6px]">{t(hide ? "showOurs" : "hideOurs")}</button></div>
            {show ? <div className="space-y-4 text-[17px] leading-relaxed"><p className="mt-2">{o[0]}</p><p><span className="font-medium">{t("rev")}: </span>{o[1]}</p></div> : <button type="button" onClick={() => setSeen(n)} className="mt-3 grid min-h-36 w-full place-items-center rounded-[16px] border border-dashed border-[#2A1A20]/30 p-6 text-center text-[17px] leading-relaxed hover:border-[#A97F3F]">{t("covered")}</button>}
          </div>
          <div className="border-t border-[#2A1A20]/12 p-6 sm:p-10 lg:border-t-0">
            <h3 className="mb-5 font-display text-[1.7rem] leading-none">{t("mine")}</h3>
            <NoteFields h={h} dark />
          </div>
          <div className="flex items-center justify-between gap-4 border-t border-[#2A1A20]/12 px-4 py-3 sm:px-8 lg:col-span-2"><button type="button" onClick={() => go(n === 1 ? ALL : n - 1)} className="inline-flex min-h-12 items-center gap-2.5 px-2 text-[16px]"><Icon name="arrow" className="h-4 w-4 rotate-180" />{t("prev")}</button><span className="text-[15.5px] whitespace-nowrap text-[#2A1A20]/65">{n} / {ALL}</span><button type="button" onClick={() => go(n === ALL ? 1 : n + 1)} className="inline-flex min-h-12 items-center gap-2.5 px-2 text-[16px]">{t("following")}<Icon name="arrow" className="h-4 w-4" /></button></div>
        </div>
        <Kept signed={h.signed} where={h.where} app={app} here={app ? "/hovapp/notebook" : "/tarot/notebook"} className="mt-4" />
      </section>

      <section>
        <h2 className={H2}>{t("all")}</h2>
        <label className="mt-6 block max-w-xl"><span className="sr-only">{t("find")}</span><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("find")} className={cn("block min-h-13 w-full rounded-full border bg-transparent px-6 py-3 text-[17px] outline-none focus:border-gold", line)} /></label>
        <div role="group" aria-label={t("filter")} className="mt-5 flex flex-wrap gap-2.5">{chip("all", t("gAll"))}{chip("done", t("gDone"))}{chip("open", t("gOpen"))}{chip("major", t("gMajor"))}{SUITS.map((s) => chip(s, SUIT[s].name[lang]))}</div>
        {list.length ? <ul className="mt-8 grid grid-cols-3 gap-x-3.5 gap-y-7 sm:grid-cols-5 lg:grid-cols-8 lg:gap-x-5">{list.map((k) => <li key={k}><button type="button" onClick={() => go(k)} aria-current={k === n ? "true" : undefined} className="group block w-full text-left"><span className={cn("relative block rounded-[8px]", k === n && "ring-2 ring-gold ring-offset-4 ring-offset-transparent")}><MiniCard c={{ n: k }} sizes="(min-width: 1024px) 130px, 30vw" alt={false} className={cn("transition-transform duration-300 group-hover:-translate-y-1", !mine.has(k) && "opacity-70 group-hover:opacity-100")} />{mine.has(k) && <span aria-hidden className="absolute -top-2 -right-2 grid h-7 w-7 place-items-center rounded-full bg-[#C9A46A] text-[#1A0A14] shadow"><Icon name="check" className="h-4 w-4" /></span>}</span><span className="mt-2.5 line-clamp-2 text-[15px] leading-tight">{name(k)}</span>{old(k) && <span className="mt-0.5 line-clamp-1 text-[14.5px] leading-tight opacity-65">{old(k)}</span>}{mine.has(k) && <span className="sr-only">{t("written")}</span>}</button></li>)}</ul> : <p className="mt-8 text-[17px]">{t("nothing")}</p>}
        {mine.size > 0 && <div className={cn("mt-12 flex flex-wrap items-center gap-x-8 gap-y-4 border-t pt-8", line)}><button type="button" disabled={busy} onClick={() => void pdf()} className={GOLD_BTN}><Icon name="journal" className="h-4 w-4" />{t(busy ? "making" : "pdf")}</button><label className="flex min-h-12 cursor-pointer items-center gap-3 text-[16.5px]"><input type="checkbox" checked={both} onChange={(e) => setBoth(e.target.checked)} className="h-5 w-5 accent-[#C9A46A]" />{t("pdfOurs")}</label></div>}
      </section>
    </div>
  );
}
