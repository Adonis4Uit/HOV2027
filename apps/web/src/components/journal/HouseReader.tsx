"use client";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

const VOICE: Record<string, string> = { pl: "pl-PL", en: "en-GB", it: "it-IT" };

/** The text of a story, which can also be heard: one part at a time, with the voice of the device; the part being read is lit. */
export function HouseReader({ title, sub, p, lookT, look }: { title: string; sub: string; p: string[]; lookT: string; look: string }) {
  const t = useTranslations("HouseStories"), locale = useLocale();
  const [can, setCan] = useState(false), [st, setSt] = useState<"off" | "on" | "paused">("off"), [at, setAt] = useState(-1), run = useRef(0);
  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    // Without a voice in this language the story would be read with a wrong accent: then the button stays away.
    const look = () => { const v = speechSynthesis.getVoices(); setCan(!v.length || v.some((x) => x.lang.toLowerCase().startsWith(locale))); };
    look(); speechSynthesis.addEventListener?.("voiceschanged", look);
    const r = run;
    return () => { r.current++; speechSynthesis.removeEventListener?.("voiceschanged", look); speechSynthesis.cancel(); };
  }, [locale]);
  const parts = [`${title}. ${sub}.`, ...p, `${lookT}. ${look}`];
  const say = (i: number, me: number) => {
    if (run.current !== me) return;
    if (i >= parts.length) { setSt("off"); return setAt(-1); }
    setAt(i);
    const u = new SpeechSynthesisUtterance(parts[i]!), v = speechSynthesis.getVoices().find((x) => x.lang.toLowerCase().startsWith(locale));
    u.lang = VOICE[locale] ?? "en-GB"; u.rate = 0.96; if (v) u.voice = v;
    u.onend = () => say(i + 1, me);
    u.onerror = () => { if (run.current === me) { setSt("off"); setAt(-1); } };
    speechSynthesis.speak(u);
  };
  const main = () => {
    if (st === "on") { speechSynthesis.pause(); return setSt("paused"); }
    if (st === "paused") { speechSynthesis.resume(); return setSt("on"); }
    speechSynthesis.cancel(); setSt("on"); say(0, ++run.current);
  };
  const stop = () => { run.current++; speechSynthesis.cancel(); setSt("off"); setAt(-1); };
  const lit = (i: number) => cn("-mx-3 rounded-xl px-3 py-1 transition-colors duration-500", at === i && "bg-gold/15");
  return (
    <>
      {can && <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" onClick={main} className="inline-flex min-h-12 items-center gap-3 rounded-full bg-ink px-6 text-[15px] text-bg"><svg viewBox="0 0 24 24" aria-hidden className="h-4 w-4" fill="currentColor">{st === "on" ? <path d="M6 4h4v16H6zM14 4h4v16h-4z" /> : <path d="M7 4l13 8-13 8z" />}</svg>{t(st === "on" ? "pause" : st === "paused" ? "go" : "listen")}</button>
        {st !== "off" && <button type="button" onClick={stop} className="min-h-12 rounded-full border border-current/30 px-6 text-[15px]">{t("stop")}</button>}
      </div>}
      <div className="mt-8 max-w-xl space-y-4 text-[18px] leading-[1.7]">{p.map((x, i) => <p key={i} className={lit(i + 1)}>{x}</p>)}</div>
      <div className={cn("mt-7 max-w-xl rounded-2xl border border-gold/45 px-5 py-4 transition-colors duration-500", at === p.length + 1 ? "bg-gold/20" : "bg-gold/[0.08]")}><p className="font-display text-xl">{lookT}</p><p className="mt-1.5 text-[16px] leading-relaxed">{look}</p></div>
    </>
  );
}
