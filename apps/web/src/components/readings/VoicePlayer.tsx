"use client";
// E21: the voice message of whoever wrote the reading. The address is signed and lasts an hour; when it has run out a new one is asked for.
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { cn } from "@/lib/cn";

export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** `src` for a recording just made; `path` for one kept in the bucket `reading-voice`. */
export function VoicePlayer({ path, src, secs, title, className }: { path?: string; src?: string; secs: number; title?: string; className?: string }) {
  const t = useTranslations("Readings.voice"), audio = useRef<HTMLAudioElement>(null), [url, setUrl] = useState(src ?? ""), [on, setOn] = useState(false), [at, setAt] = useState(0), [bad, setBad] = useState(false), until = useRef(0), total = Math.max(1, secs);
  useEffect(() => { setUrl(src ?? ""); setAt(0); setOn(false); }, [src, path]);
  const toggle = async () => {
    const a = audio.current; if (!a) return;
    if (on) { a.pause(); return; }
    setBad(false);
    if (path && (!url || Date.now() > until.current)) {
      const { data } = await supabaseBrowser().storage.from("reading-voice").createSignedUrl(path, 3600);
      if (!data?.signedUrl) { setBad(true); return; }
      until.current = Date.now() + 3_500_000; setUrl(data.signedUrl); a.src = data.signedUrl; a.currentTime = at;
    }
    try { await a.play(); } catch { setBad(true); }
  };
  const seek = (v: number) => { setAt(v); if (audio.current && url) audio.current.currentTime = v; };
  return (
    <div className={cn("print:hidden", className)}>
      {title && <p className="mb-3 font-display text-2xl leading-tight">{title}</p>}
      <div className="flex items-center gap-4 rounded-full border border-gold/60 py-2 pr-6 pl-2">
        <button type="button" onClick={() => void toggle()} aria-label={on ? t("pause") : t("play")} className="grid h-13 w-13 shrink-0 place-items-center rounded-full bg-ink text-bg transition-colors hover:bg-plum">
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden>{on ? <path d="M7 5h3.4v14H7zM13.6 5H17v14h-3.4z" /> : <path d="M8.2 4.8 19 12 8.2 19.2z" />}</svg>
        </button>
        <input type="range" min={0} max={total} step={0.1} value={Math.min(at, total)} onChange={(e) => seek(Number(e.target.value))} aria-label={t("move")} aria-valuetext={clock(at)} className="hov-seek h-11 min-w-0 flex-1" style={{ "--p": `${total ? (Math.min(at, total) / total) * 100 : 0}%` } as React.CSSProperties} />
        <span className="shrink-0 text-[15px] tabular-nums">{clock(on || at > 0 ? Math.min(at, total) : total)}</span>
      </div>
      <audio ref={audio} src={url || undefined} preload="none" onPlay={() => setOn(true)} onPause={() => setOn(false)} onEnded={() => { setOn(false); setAt(0); }} onTimeUpdate={(e) => setAt(e.currentTarget.currentTime)} onError={() => { if (url) { setOn(false); setBad(true); until.current = 0; } }} />
      {bad && <p role="alert" className="mt-2 text-[15px]">{t("bad")}</p>}
    </div>
  );
}
