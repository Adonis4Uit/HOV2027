"use client";
// Ideas 63 and 67 (22/12): the number of the home, the phone and the plate. Worked out in the browser, never sent nor kept.
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { useOracle } from "@/components/matrix/OracleProvider";
import { cn } from "@/lib/cn";
import { LETTER, letters, reduce } from "@/lib/numerology";
import { pickLang } from "@/lib/tarot";

const KINDS = ["home", "phone", "car"] as const;
type Kind = (typeof KINDS)[number];

export function AroundNumbers() {
  const t = useTranslations("AroundNumbers");
  const { meaning } = useOracle();
  const lang = pickLang(useLocale());
  const [kind, setKind] = useState<Kind>("home");
  const [v, setV] = useState<Record<Kind, string>>({ home: "", phone: "", car: "" });
  // The tiles keep the order of what was typed; letters go through the same table as the names (accents included).
  const tiles = [...v[kind]].flatMap((ch) => { if (/\d/.test(ch)) return [{ ch, n: Number(ch) }]; const l = letters(ch); return l ? [{ ch: ch.toUpperCase(), n: [...l].reduce((s, c) => s + (LETTER[c] ?? 0), 0) }] : []; }).slice(0, 24);
  const sum = tiles.reduce((s, x) => s + x.n, 0), n = sum ? reduce(sum) : 0, base = n ? reduce(n, false) : 0;
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] lg:gap-10">
      <div>
        <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{t("kicker")}</p>
        <h2 className="mt-3 font-display text-[clamp(2.2rem,4.5vw,3.6rem)] leading-[0.95]">{t("title")}</h2>
        <p className="mt-4 max-w-md text-[15px] leading-relaxed text-muted">{t("lead")}</p>
        <div role="tablist" className="mt-6 flex gap-2">
          {KINDS.map((k) => <button key={k} type="button" role="tab" aria-selected={k === kind} onClick={() => setKind(k)} className={cn("min-h-11 flex-1 rounded-full border px-3 text-[14px] transition-colors sm:flex-none sm:px-6", k === kind ? "border-gold bg-gold/15" : "border-hairline hover:border-gold")}>{t(`k.${k}.t`)}</button>)}
        </div>
        <label className="mt-6 block max-w-md"><span className="block text-sm text-muted">{t(`k.${kind}.l`)}</span>
          <input key={kind} value={v[kind]} maxLength={24} autoComplete="off" inputMode={kind === "phone" ? "tel" : "text"} onChange={(e) => setV((x) => ({ ...x, [kind]: e.target.value }))} placeholder={t(`k.${kind}.ph`)} className="h-12 w-full border-b border-ink bg-transparent font-display text-2xl placeholder:text-muted/50 focus:border-gold focus:outline-none" />
        </label>
        <p className="mt-3 max-w-md text-[13px] leading-relaxed text-muted">{t(`tip.${kind}`)}</p>
      </div>
      <div aria-live="polite">
        {!n ? <div className="flex min-h-56 items-center justify-center rounded-[18px] border border-dashed border-hairline p-8 text-center text-sm text-muted">{t("empty")}</div> : (
          <article className={cn("rounded-[18px] border p-5 md:p-7", base === 6 ? "border-gold bg-gold/10" : "border-hairline")}>
            <div className="flex flex-wrap gap-1" aria-hidden>{tiles.map((x, i) => <span key={`${x.ch}${i}`} className="flex w-7 animate-[hov-pop_.4s_both] flex-col items-center rounded-md border border-hairline py-1 leading-none"><b className="font-display text-lg font-normal">{x.ch}</b>{x.ch !== String(x.n) && <span className="mt-0.5 font-mono text-[11px] text-muted">{x.n}</span>}</span>)}</div>
            <div className="mt-5 flex items-start gap-5">
              <p key={n} className="shrink-0 animate-[hov-pop_.5s_both] font-display text-7xl leading-[0.8] text-gold">{n}</p>
              <div className="min-w-0">
                <p className="font-display text-2xl leading-tight">{meaning(n).title[lang].replace(/\s*\([^)]*\)$/, "")}</p>
                <p className="mt-1 font-mono text-[12px] text-muted">{sum}{sum !== n ? ` → ${n}` : ""}</p>
                <p className="mt-3 text-[16px] leading-relaxed">{t(`${kind}.${base}` as "home.1")}</p>
                {n !== base && <p className="mt-3 text-sm leading-relaxed text-gold">{t("master", { n, m: base })}</p>}
              </div>
            </div>
            <p className="mt-5 text-[13px] text-muted">{t("note")}</p>
          </article>
        )}
      </div>
    </div>
  );
}
