"use client";
/** A gentle word before the reading when the question is about health, grief, fear, violence or self-harm (idea E14, lib/delicate.ts). */
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import { DELICATE_DEFAULT, delicateOf, type DelicateCfg, type DelicateKind } from "@/lib/delicate";
import type { delicateText } from "@/lib/delicate-texts";
import { pickLang } from "@/lib/tarot";
import { useSiteUi } from "./SiteUi";

type Said = ReturnType<typeof delicateText>;
/** What the question is about. `ready`: no AI is asked, the ready words are the answer. */
export function useDelicate(text: string) {
  const cfg = useSiteUi().delicate ?? DELICATE_DEFAULT, kind = useMemo(() => delicateOf(text, cfg), [text, cfg]);
  return { cfg, kind, stop: kind === "harm", ready: kind === "harm" || (!!kind && cfg.mode !== "ai") };
}
export function DelicateNote({ kind, cfg, dark, other, className }: { kind: DelicateKind; cfg?: DelicateCfg; dark?: boolean; /** «You can write another question» under it. */ other?: boolean; className?: string }) {
  const ui = useSiteUi().delicate ?? DELICATE_DEFAULT, c = cfg ?? ui, lang = pickLang(useLocale()), t = useTranslations("Delicate"), [said, setSaid] = useState<Said | null>(null);
  useEffect(() => { let on = true; void import("@/lib/delicate-texts").then((m) => { if (on) setSaid(m.delicateText(kind, c, lang)); }); return () => { on = false; }; }, [kind, c, lang]);
  if (!said) return null;
  return (
    <aside role="note" data-delicate={kind} className={cn("rounded-[22px] border p-5 text-left sm:p-6", dark ? "border-[#C9A46A]/45 bg-[#2a1522] text-[#F3E9DD]" : "border-gold/45 bg-gold/8", className)}>
      <p className="font-display text-[1.45rem] leading-tight">{t(kind === "harm" ? "now" : "title")}</p>
      <p className="mt-2.5 max-w-2xl text-[17px] leading-relaxed whitespace-pre-line">{said.text}</p>
      {said.lines.length > 0 && <ul className={cn("mt-4 divide-y", dark ? "divide-white/15" : "divide-hairline")}>{said.lines.map((x) => (
        <li key={x.label}><a href={`tel:${x.tel.replace(/[^\d+]/g, "")}`} className="flex min-h-12 flex-wrap items-center justify-between gap-x-5 py-2 text-[16px]"><span className="min-w-0">{x.label}</span><span className={cn("text-[18px] whitespace-nowrap tabular-nums underline underline-offset-4", dark ? "text-[#F0D9A4]" : "font-medium")}>{x.tel}</span></a></li>
      ))}</ul>}
      {other && <p className="mt-4 text-[16px] opacity-85">{t("other")}</p>}
    </aside>
  );
}
