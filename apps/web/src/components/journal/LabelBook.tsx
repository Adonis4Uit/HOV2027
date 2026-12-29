"use client";
// H53: the dictionary of labels. One box: she writes what she reads on the label, in whatever language, and the book answers.
import { useTranslations } from "next-intl";
import { useEffect, useId, useMemo, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { finder } from "@/lib/find";
import { LABEL_PARTS, type LabelData, type LabelPart } from "@/lib/labels";

export function LabelBook({ d, app }: { d: LabelData; app?: boolean }) {
  const t = useTranslations("LabelRoom"), id = useId(), [q, setQ] = useState(""), [part, setPart] = useState<LabelPart | "">(""), line = app ? "border-white/15" : "border-hairline";
  useEffect(() => { const h = location.hash.slice(1); if ((LABEL_PARTS as readonly string[]).includes(h)) setPart(h as LabelPart); }, []);
  const hits = useMemo(() => { const f = finder(q); return LABEL_PARTS.map((p) => ({ p, l: d[p].filter((e) => !f || f(`${e.n} ${e.a ?? ""} ${e.x}`)).sort((a, b) => (f ? Number(f(`${b.n} ${b.a ?? ""}`)) - Number(f(`${a.n} ${a.a ?? ""}`)) : 0)) })).filter((x) => x.l.length && (q || !part || x.p === part)); }, [q, d, part]);
  return (
    <div>
      <label htmlFor={id} className={cn("flex min-h-16 max-w-3xl items-center gap-4 rounded-full border px-6 transition-colors focus-within:border-gold", line, app && "bg-white/[0.04]")}><Icon name="search" className="h-5 w-5 shrink-0 text-gold" /><span className="sr-only">{t("label")}</span><input id={id} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("ph")} autoComplete="off" className="min-w-0 flex-1 bg-transparent text-[18px] outline-none [&::-webkit-search-cancel-button]:hidden" />{q && <button type="button" onClick={() => setQ("")} aria-label={t("clear")} className="-mr-2 grid h-11 w-11 shrink-0 place-items-center"><Icon name="close" className="h-4 w-4" /></button>}</label>
      {!q && <div role="group" aria-label={t("parts")} className="mt-6 flex flex-wrap gap-2.5">{(["", ...LABEL_PARTS] as const).map((p) => <button key={p} type="button" aria-pressed={part === p} onClick={() => setPart(p)} className={cn("min-h-12 rounded-full border px-5 text-[16px] transition-colors", part === p ? "border-gold bg-gold/15" : cn(line, "hover:border-gold"))}>{t(p ? `p.${p}` : "all")}</button>)}</div>}
      {q && !hits.length && <p role="status" className="mt-10 max-w-2xl text-[18px] leading-relaxed">{t("none")} <Link href={app ? "/hovapp/ask" : "/journal/ask"} className="underline decoration-gold underline-offset-[6px]">{t("noneGo")}</Link></p>}
      {hits.map(({ p, l }) => (
        <section key={p} id={p} className="mt-14 scroll-mt-28 md:mt-20">
          <h2 className="font-display text-[clamp(1.9rem,5vw,3rem)] leading-tight">{t(`p.${p}`)}</h2>
          <p className="mt-3 max-w-2xl text-[17px] leading-relaxed opacity-85">{t(`x.${p}`)}</p>
          <dl className={cn("mt-7 grid gap-x-14 border-b md:grid-cols-2", line)}>{l.map((e) => <div key={e.n} className={cn("border-t py-5", line)}><dt className="font-display text-[1.45rem] leading-tight [overflow-wrap:anywhere]">{e.n}</dt>{e.a && <dd className="mt-1.5 text-[16px] leading-relaxed text-gold [overflow-wrap:anywhere]">{e.a}</dd>}<dd className="mt-2 text-[16.5px] leading-relaxed opacity-90">{e.x}</dd></div>)}</dl>
        </section>
      ))}
    </div>
  );
}
