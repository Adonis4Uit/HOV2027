"use client";
/** N94: «Translate» under what the other person writes at the live table: the small sign, then the words in Polish, English or Italian. */
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { Icon } from "@/components/icons/Icon";
import { useFeature } from "@/components/ui/SiteUi";
import { cn } from "@/lib/cn";
import { type LiveLine, liveTranslate, type LiveView } from "@/lib/live";
import { pickLang } from "@/lib/tarot";

const LANGS = ["pl", "en", "it"] as const;
export function Translate({ v, l, className }: { v: LiveView; l: LiveLine; className?: string }) {
  const t = useTranslations("LiveTable"), mine = pickLang(useLocale()), on = useFeature("liveTranslate"), { user } = useAuth(), [to, setTo] = useState<(typeof LANGS)[number] | null>(null), [got, setGot] = useState<Partial<Record<(typeof LANGS)[number], string>>>({}), [st, setSt] = useState<"" | "busy" | "bad">("");
  if (!on || !user) return null;
  const text = to ? (got[to] ?? l.tr?.[to]) : undefined;
  const ask = async (x: (typeof LANGS)[number]) => { setTo(x); setSt(""); if (got[x] ?? l.tr?.[x]) return; setSt("busy"); const r = await liveTranslate(v, l.id, x); if (r) setGot((g) => ({ ...g, [x]: r })); setSt(r ? "" : "bad"); };
  if (!to) return <button type="button" onClick={() => void ask(mine)} className={cn("inline-flex min-h-10 items-center gap-2 rounded-full px-2.5 -ml-2.5 text-[15px] text-white/70 transition-colors hover:bg-white/10 hover:text-white", className)}><Icon name="translate" className="h-[18px] w-[18px]" />{t("tr.go")}</button>;
  return (
    <div className={cn("mt-2 border-l-2 border-[#C9A46A]/70 pl-4", className)}>
      <div className="flex flex-wrap items-center gap-1"><Icon name="translate" className="mr-1 h-[18px] w-[18px] text-[#E3C98F]" />{LANGS.map((x) => <button key={x} type="button" aria-pressed={to === x} onClick={() => void ask(x)} className={cn("min-h-9 min-w-11 rounded-full px-2.5 text-[14.5px] uppercase", to === x ? "bg-[#C9A46A] text-[#1A0A14]" : "hover:bg-white/10")}>{x}</button>)}<button type="button" onClick={() => setTo(null)} aria-label={t("tr.hide")} title={t("tr.hide")} className="ml-auto grid h-9 w-9 place-items-center rounded-full text-white/70 hover:bg-white/10"><Icon name="close" className="h-4 w-4" /></button></div>
      {text ? <><p lang={to} className="hov-two-in mt-1.5 text-[16.5px] leading-relaxed whitespace-pre-line">{text}</p><p className="mt-1 text-[14px] text-white/60">{t("tr.auto")}</p></> : <p role="status" className={cn("mt-1.5 text-[15.5px]", st === "bad" ? "text-[#F3A7A0]" : "animate-pulse text-white/75")}>{t(st === "bad" ? "tr.bad" : "tr.wait")}</p>}
    </div>
  );
}
