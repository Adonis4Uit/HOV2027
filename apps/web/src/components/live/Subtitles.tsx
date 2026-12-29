"use client";
/** H3 (N102): the button of whoever reads and the band with the words. The band has its own place under the header, so it covers nothing. */
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { useAuth } from "@/components/auth/AuthProvider";
import { useFeature } from "@/components/ui/SiteUi";
import { cn } from "@/lib/cn";
import type { LiveView } from "@/lib/live";
import { canCaption, sayIn, type Sub, type useCaptions } from "@/lib/live-subs";
import { type Lang, pickLang } from "@/lib/tarot";
import { track } from "@/lib/track";

const LANGS = ["pl", "en", "it"] as const, KEEP = "hov.live.subs";
export const CapIcon = ({ className = "h-5 w-5" }: { className?: string }) => <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><rect x="2.500" y="5" width="19" height="14" rx="3.500" /><path d="M6.500 11.500h4M13.500 11.500h4M6.500 15h7M16.500 15h1" /></svg>;

/** For whoever reads: on and off, the language she speaks, and what the client is seeing. */
export function CaptionDesk({ cap, name }: { cap: ReturnType<typeof useCaptions>; /** Who reads the words. */ name: string }) {
  const t = useTranslations("LiveSubs"), loc = pickLang(useLocale()), on = useFeature("liveSubs"), [can, setCan] = useState(false), [lang, setLang] = useState<Lang>(loc);
  useEffect(() => { setCan(canCaption()); try { const x = localStorage.getItem(KEEP); if (x === "pl" || x === "en" || x === "it") setLang(x); } catch { /* private window */ } }, []);
  if (!on || !can) return null;
  const pick = (x: Lang) => { setLang(x); try { localStorage.setItem(KEEP, x); } catch { /* private window */ } if (cap.on) cap.start(x); };
  return (
    <div className="relative z-20 flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 border-b border-white/12 bg-black/30 px-4 py-1.5 text-[15px] sm:px-6">
      <button type="button" aria-pressed={cap.on} onClick={() => { if (cap.on) cap.stop(); else { track("live.subs"); cap.start(lang); } }} className={cn("inline-flex min-h-10 items-center gap-2.5 rounded-full border px-3.5 transition-colors", cap.on ? "border-[#E3C27E] bg-[#E3C27E]/18" : "border-white/25 hover:border-[#C9A46A]")}><CapIcon />{t(cap.on ? "stop" : "start")}</button>
      <span role="group" aria-label={t("speak")} className="flex">{LANGS.map((x) => <button key={x} type="button" aria-pressed={lang === x} onClick={() => pick(x)} className={cn("min-h-10 min-w-10 rounded-full text-[14.5px] uppercase", lang === x ? "bg-white/15" : "text-white/65 hover:bg-white/10")}>{x}</button>)}</span>
      <p role="status" className="min-w-0 flex-1 truncate text-white/70">{cap.bad ? t("bad") : cap.on ? cap.said || t("listening") : <span className="max-sm:hidden">{t("hint", { n: name })}</span>}</p>
    </div>
  );
}

/** For the other side: the words as they come, in her language when she wants. */
export function CaptionBand({ v, list }: { v: Pick<LiveView, "id" | "key">; list: Sub[] }) {
  const t = useTranslations("LiveSubs"), loc = pickLang(useLocale()), on = useFeature("liveSubs"), tr = useFeature("liveTranslate"), { user } = useAuth(), [shut, setShut] = useState(false), [to, setTo] = useState<Lang | null>(null), [got, setGot] = useState<Record<string, string>>({}), asked = useRef(new Set<string>()), box = useRef<HTMLDivElement>(null), from = list.at(-1)?.l;
  useEffect(() => { if (!to) return; for (const x of list) { const k = `${x.i}.${to}`; if (!x.end || x.l === to || asked.current.has(k)) continue; asked.current.add(k); void sayIn(v, x.t, to).then((r) => { if (r) setGot((o) => ({ ...o, [k]: r })); }); } }, [list, to, v]);
  useEffect(() => { const b = box.current; if (b) b.scrollTop = b.scrollHeight; }, [list, got]);
  if (!on || !list.length) return null;
  const text = (x: Sub) => (to && x.l !== to ? got[`${x.i}.${to}`] ?? x.t : x.t);
  if (shut) return <button type="button" onClick={() => setShut(false)} className="relative z-20 flex min-h-10 shrink-0 items-center justify-center gap-2.5 border-b border-white/12 bg-black/40 text-[15px]"><CapIcon />{t("show")}</button>;
  return (
    <div className="hov-rise relative z-20 flex shrink-0 items-start gap-3 border-b border-white/12 bg-black/55 px-4 py-2.5 sm:px-6">
      <div ref={box} aria-live="polite" className="max-h-[5.6rem] min-w-0 flex-1 overflow-y-auto text-[clamp(1.05rem,2.2vw,1.35rem)] leading-[1.4]">{list.slice(-3).map((x, i, a) => <p key={x.i} lang={to ?? x.l} className={cn("transition-opacity duration-500", i < a.length - 1 && "opacity-60", !x.end && "italic")}>{text(x)}</p>)}</div>
      <div className="flex shrink-0 items-center">{tr && user && from !== loc && <button type="button" aria-pressed={to === loc} onClick={() => setTo(to === loc ? null : loc)} title={t("mine")} aria-label={t("mine")} className={cn("grid h-11 w-11 place-items-center rounded-full", to === loc ? "bg-[#C9A46A] text-[#1A0A14]" : "hover:bg-white/10")}><Icon name="translate" className="h-5 w-5" /></button>}<button type="button" onClick={() => setShut(true)} aria-label={t("hide")} title={t("hide")} className="grid h-11 w-11 place-items-center rounded-full text-white/70 hover:bg-white/10"><Icon name="close" className="h-4 w-4" /></button></div>
    </div>
  );
}
