"use client";
// Ideas 39 and 40 (22/12): the matrix of a child (words for the parents) and of a business or a brand. Three points are enough here.
import { CardName } from "@/components/matrix/CardName";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { DeckFace } from "@/components/matrix/DeckBits";
import { useOracle } from "@/components/matrix/OracleProvider";
import { Icon } from "@/components/icons/Icon";
import { useFeature } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { destinyMatrix } from "@/lib/numerology";
import { pickLang } from "@/lib/tarot";

export function KindMatrix({ app }: { app?: boolean }) {
  const project = useFeature("matrixProject");
  const t = useTranslations("KindMatrix");
  const { arcanum } = useOracle();
  const lang = pickLang(useLocale());
  const [kind, setKind] = useState<"child" | "brand">("child");
  const [date, setDate] = useState({ child: "", brand: "" });
  const d = date[kind], ok = /^(1[89]|20)\d{2}-\d{2}-\d{2}$/.test(d), m = ok ? destinyMatrix(d) : null;
  // A child: the gift (talent), how it comes into the world (personality), what it needs (core). A brand: voice, strength, promise.
  const three = m ? ([["one", m.personality, kind === "child" ? "gift" : "brand2"], ["two", m.talent, kind === "child" ? "gift" : "brand2"], ["three", m.core, kind === "child" ? "need" : "brand2"]] as const) : [];
  return (
    <div>
      <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{t("kicker")}</p>
      <h2 className="mt-3 font-display text-[clamp(2.2rem,4.5vw,3.6rem)] leading-[0.95]">{t("title")}</h2>
      <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-muted">{t(`${kind}.lead`)}</p>
      <div className="mt-6 flex flex-wrap items-end gap-x-8 gap-y-5">
        <div role="tablist" aria-label={t("title")} className="flex gap-2">{(["child", "brand"] as const).map((k) => <button key={k} type="button" role="tab" aria-selected={k === kind} onClick={() => setKind(k)} className={cn("min-h-12 rounded-full border px-5 text-[14px] transition-colors", k === kind ? "border-gold bg-gold/15" : "border-hairline hover:border-gold")}>{t(`${k}.tab`)}</button>)}</div>
        <label className="block w-full max-w-xs"><span className="block text-sm text-muted">{t(`${kind}.date`)}</span>
          <input key={kind} type="date" min="1800-01-01" value={d} onChange={(e) => setDate((x) => ({ ...x, [kind]: e.target.value }))} className="h-12 w-full border-b border-ink bg-transparent text-lg focus:outline-none" />
        </label>
      </div>
      {m ? (
        <ol key={kind + d} aria-live="polite" className="mt-8 grid gap-4 md:grid-cols-3">
          {three.map(([k, n, set], i) => (
            <li key={k} style={{ animationDelay: `${i * 110}ms` }} className="flex animate-[hov-fade-in_.6s_both] gap-4 rounded-[20px] border border-hairline p-4 md:p-5">
              <span className="relative block aspect-[2/3] w-[92px] shrink-0 self-start overflow-hidden rounded-lg ring-1 ring-gold/50"><DeckFace n={n} sizes="92px" /></span>
              <div className="min-w-0"><p className="text-[13px] text-gold">{t(`${kind}.${k}`)}</p><p className="mt-1 font-display text-xl leading-tight"><CardName t={arcanum(n).full[lang]} /></p><p className="mt-2 text-[15px] leading-relaxed">{t(`${set}.${n}` as "gift.1")}</p></div>
            </li>
          ))}
        </ol>
      ) : <div className="mt-8 rounded-[20px] border border-dashed border-hairline p-10 text-center text-sm text-muted">{t(`${kind}.empty`)}</div>}
      {kind === "brand" && project && <Link href={app ? "/hovapp/matrix-project" : "/matrix/project"} className="mt-6 inline-flex min-h-12 items-center gap-3 text-[17px] underline decoration-gold underline-offset-[7px]">{t("more")}<Icon name="arrow" className="h-4 w-4" /></Link>}
      <p className="mt-4 text-[13px] text-muted">{t("note")}</p>
    </div>
  );
}
