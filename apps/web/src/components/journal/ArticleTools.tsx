"use client";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

export const SAVED = "hov.journal.saved";
export const readSaved = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem(SAVED) ?? "[]");
  } catch {
    return [];
  }
};
const LANG: Record<string, string> = { pl: "pl-PL", en: "en-GB", it: "it-IT" };

/** Keep the article for later, have it read aloud, and choose the text size. */
export function ArticleTools({ slug }: { slug: string }) {
  const t = useTranslations("ArticleTools");
  const locale = useLocale();
  const [saved, setSaved] = useState(false);
  const [speaking, setSpeaking] = useState<"off" | "on" | "paused">("off");
  const [canSpeak, setCanSpeak] = useState(false);
  const [size, setSize] = useState(17);
  const utter = useRef<SpeechSynthesisUtterance | null>(null);
  useEffect(() => {
    setSaved(readSaved().includes(slug));
    setCanSpeak("speechSynthesis" in window);
    const s = Number(localStorage.getItem("hov.journal.size"));
    if (s >= 15 && s <= 23) setSize(s);
    return () => window.speechSynthesis?.cancel();
  }, [slug]);
  useEffect(() => {
    const el = document.querySelector<HTMLElement>("[data-article-body]");
    if (el) el.style.fontSize = `${size}px`;
    try {
      localStorage.setItem("hov.journal.size", String(size));
    } catch { /* storage blocked */ }
  }, [size]);
  const toggleSave = () => {
    const list = readSaved();
    const next = list.includes(slug) ? list.filter((x) => x !== slug) : [slug, ...list];
    try {
      localStorage.setItem(SAVED, JSON.stringify(next));
    } catch { /* storage blocked */ }
    setSaved(next.includes(slug));
  };
  const listen = () => {
    const sy = window.speechSynthesis;
    if (speaking === "on") return (sy.pause(), setSpeaking("paused"));
    if (speaking === "paused") return (sy.resume(), setSpeaking("on"));
    const text = [document.querySelector("h1")?.textContent ?? "", document.querySelector("[data-article-body]")?.textContent ?? ""].join(". ");
    const u = new SpeechSynthesisUtterance(text);
    u.lang = LANG[locale] ?? "en-GB";
    u.rate = 0.97;
    const v = sy.getVoices().find((x) => x.lang.startsWith(locale));
    if (v) u.voice = v;
    u.onend = () => setSpeaking("off");
    utter.current = u;
    sy.cancel();
    sy.speak(u);
    setSpeaking("on");
  };
  const btn = "inline-flex h-10 items-center gap-2 border px-4 text-[10px] tracking-[0.2em] uppercase transition-colors";
  return (
    <div className="flex flex-wrap items-center justify-start gap-2 md:justify-center">
      <button type="button" onClick={toggleSave} aria-pressed={saved} className={cn(btn, saved ? "border-gold bg-gold/15" : "border-hairline hover:border-gold")}>
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.4" aria-hidden><path d="M6 3h12v18l-6-4-6 4z" /></svg>
        {saved ? t("saved") : t("save")}
      </button>
      {canSpeak && (
        <button type="button" onClick={listen} className={cn(btn, speaking !== "off" ? "border-gold bg-gold/15" : "border-hairline hover:border-gold")}>
          {speaking === "on" ? (
            <span className="flex h-4 items-end gap-[2px]" aria-hidden>{[0, 1, 2].map((i) => <span key={i} className="w-[3px] animate-pulse rounded-full bg-gold" style={{ height: `${8 + i * 4}px`, animationDelay: `${i * 150}ms` }} />)}</span>
          ) : (
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden><path d="M8 5v14l11-7z" /></svg>
          )}
          {speaking === "on" ? t("pause") : speaking === "paused" ? t("resume") : t("listen")}
        </button>
      )}
      {speaking !== "off" && (
        <button type="button" onClick={() => { window.speechSynthesis.cancel(); setSpeaking("off"); }} className={cn(btn, "border-hairline hover:border-gold")}>■ {t("stop")}</button>
      )}
      <span className="inline-flex h-10 items-center border border-hairline" role="group" aria-label={t("size")}>
        <button type="button" onClick={() => setSize((s) => Math.max(15, s - 1))} className="h-full px-3 text-xs hover:text-gold" aria-label={t("smaller")}>A−</button>
        <span className="h-4 w-px bg-hairline" />
        <button type="button" onClick={() => setSize((s) => Math.min(23, s + 1))} className="h-full px-3 text-base hover:text-gold" aria-label={t("bigger")}>A+</button>
      </span>
    </div>
  );
}
