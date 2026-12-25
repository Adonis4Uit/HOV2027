"use client";
// D60 (switch «sentenceSearch»): the box above the pieces. A sentence is read by lib/sentence.ts and shown back in small labels, each with
// its cross; when no piece has everything, the nearest ones are shown and it says so. A single word works as the usual search.
import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";
import { flatText } from "@/lib/find";
import { type Part, sizeLetter } from "@/lib/sentence";

/** The sentence without the words of one part: accents and capitals of the others stay as they were typed. */
export const without = (q: string, words: string) => { const off = new Set(flatText(words).trim().split(" ")); return q.split(/\s+/).filter((x) => !flatText(x).trim().split(" ").some((y) => off.has(y))).join(" ").replace(/^[\s,.;:]+/, "").trim(); };

export function SentenceBar({ q, setQ, onEnter, parts, near, n }: { q: string; setQ: (q: string, typing?: boolean) => void; /** Enter: go and see. */ onEnter: () => void; parts: Part[]; /** No piece has everything: the list shows the nearest ones. */ near: boolean; n: number }) {
  const t = useTranslations("Sentence"), id = useId(), [on, setOn] = useState(false);
  const say = (p: Part) => {
    const v = Number(p.v), money = p.money === "EUR" ? `${p.v} €` : p.money === "PLN" ? `${p.v} zł` : p.v;
    if (p.k === "size") return t("size", { v: sizeLetter(p.v) ? `${p.v} (${sizeLetter(p.v)})` : p.v });
    if (p.k === "max") return t("max", { v: money }); if (p.k === "min") return t("min", { v: money });
    if (p.k === "colour") return null; if (p.k === "sale" || p.k === "fresh") return t(p.k);
    return t(`${p.k}.${p.v}` as "occ.dinner", { n: v });
  };
  return (
    <div className="mt-8">
      <label htmlFor={id} className="text-[16px] text-muted">{t("label")}</label>
      <div className={cn("mt-2 flex items-center gap-3 border-b pb-1 transition-colors", on ? "border-ink" : "border-hairline")}>
        <Icon name="search" className="h-5 w-5 shrink-0 text-gold" />
        <input id={id} type="text" enterKeyHint="search" autoComplete="off" value={q} onFocus={() => setOn(true)} onBlur={() => setOn(false)} onKeyDown={(e) => { if (e.key === "Enter") { e.currentTarget.blur(); onEnter(); } }} onChange={(e) => setQ(e.target.value.slice(0, 120), true)} placeholder={t("ph")} className="h-14 w-full min-w-0 bg-transparent font-display text-[clamp(1.15rem,4.6vw,1.7rem)] placeholder:text-muted/70 focus:outline-none" />
        {q && <button type="button" onClick={() => setQ("")} aria-label={t("clear")} className="grid h-11 w-11 shrink-0 place-items-center rounded-full hover:text-gold"><Icon name="close" className="h-4 w-4" /></button>}
      </div>
      {parts.length > 0 ? (
        <div data-results className="mt-4 scroll-mt-[calc(var(--hov-header-h)+88px)]" aria-live="polite">
          <ul aria-label={t("got")} className="flex flex-wrap gap-2">{parts.map((p) => { const text = say(p) ?? p.words; return (
            <li key={`${p.k}${p.v}`}><button type="button" onClick={() => setQ(without(q, p.words))} aria-label={t("drop", { v: text })} className="inline-flex min-h-11 items-center gap-2.5 rounded-full border border-hairline pr-3.5 pl-4 text-[16px] transition-colors hover:border-gold">
              {p.k === "colour" && <span aria-hidden className="h-4.5 w-4.5 rounded-full ring-1 ring-current/25" style={{ background: p.v }} />}{text}<Icon name="close" className="h-3 w-3 opacity-60" /></button></li>); })}</ul>
          {near && <p className="mt-4 text-[17px] leading-relaxed">{t(n ? "near" : "nothing")}</p>}
        </div>
      ) : !q && <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1">{(["a", "b", "c"] as const).map((k) => <button key={k} type="button" onClick={() => setQ(t(`try.${k}`))} className="min-h-10 text-left text-[15.5px] text-muted underline decoration-current/30 underline-offset-[6px] hover:text-gold">{t(`try.${k}`)}</button>)}</div>}
    </div>
  );
}
