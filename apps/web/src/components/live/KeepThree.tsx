"use client";
/** H2 (N102): under a reading of the live table, the page to keep: its cards in a row, three sentences and a gesture. On the dark table and in the account. */
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { useFeature } from "@/components/ui/SiteUi";
import { cn } from "@/lib/cn";
import { gestureOf, threeOf } from "@/lib/live-keep";
import type { SheetRound } from "@/lib/live-sheet";
import { useItems } from "@/lib/my-items";
import type { Lang } from "@/lib/tarot";
import { track } from "@/lib/track";

export function KeepThree({ rounds, id, lang, dark, className }: { rounds: SheetRound[]; /** The reading: the gesture done is remembered by it. */ id: string; lang: Lang; dark?: boolean; className?: string }) {
  const t = useTranslations("LiveKeep"), on = useFeature("liveKeep"), three = useMemo(() => threeOf(rounds), [rounds]), act = useMemo(() => gestureOf(rounds), [rounds]), { items, put, drop } = useItems<{ g: string }>("gesture"), done = !!items?.some((x) => x.ref === id), [said, setSaid] = useState(false);
  if (!on || three.length < 2) return null;
  const line = dark ? "border-white/18" : "border-hairline", gold = dark ? "text-[#E3C98F]" : "text-gold", ghost = cn("inline-flex min-h-12 items-center justify-center gap-2.5 rounded-full border px-5 text-[16px] transition-colors", dark ? "border-white/30 hover:border-[#C9A46A]" : "border-ink/30 hover:border-gold");
  const text = [...three.map((x) => `– ${x}`), ...(act ? ["", `${t("gesture")}: ${act[lang]}`] : [])].join("\n");
  const share = async () => { track("live.keep"); try { if (navigator.share && matchMedia("(pointer:coarse)").matches) { await navigator.share({ title: t("title"), text }); return; } await navigator.clipboard.writeText(text); setSaid(true); setTimeout(() => setSaid(false), 2600); } catch { /* closed by hand */ } };
  return (
    <section aria-label={t("title")} className={cn("break-inside-avoid overflow-hidden rounded-[28px] border p-6 text-left sm:p-10", line, dark ? "bg-[#120911]/60" : "bg-surface", className)}>
      <h2 className="font-display text-[clamp(1.7rem,4.6vw,2.5rem)] leading-[1.05] text-balance">{t("title")}</h2>
      <ol className="mt-6 space-y-5">{three.map((x, i) => <li key={i} className="grid grid-cols-[2.2rem_minmax(0,1fr)] items-baseline gap-2 sm:grid-cols-[3rem_minmax(0,1fr)]"><span aria-hidden className={cn("font-display text-[1.7rem] leading-none tabular-nums", gold)}>{i + 1}</span><p lang={lang} className="font-display text-[clamp(1.2rem,2.7vw,1.55rem)] leading-[1.35] text-pretty">{x}</p></li>)}</ol>
      {act && <div className={cn("mt-8 border-t pt-6", line)}><h3 className={cn("text-[16.5px]", gold)}>{t("gesture")}</h3><p className="mt-1.5 max-w-2xl text-[17.5px] leading-relaxed">{act[lang]}</p></div>}
      <div className="mt-7 flex flex-wrap gap-3 print:hidden">{act && items && <button type="button" aria-pressed={done} onClick={() => void (done ? drop(id) : put(id, { g: act.en.slice(0, 60) }))} className={cn(ghost, done && (dark ? "border-[#C9A46A] bg-[#C9A46A]/20" : "border-gold bg-gold/12"))}><Icon name="check" className="h-4 w-4" />{t(done ? "done" : "do")}</button>}<button type="button" onClick={() => void share()} className={ghost}><Icon name="mail" className="h-4 w-4" />{t(said ? "copied" : "share")}</button></div>
    </section>
  );
}
