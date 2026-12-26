"use client";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";

const TAG: Record<string, string> = { pl: "pl-PL", en: "en-GB", it: "it-IT" };
type Bit = { say: string; block: number };
/** Short pieces (some browsers stop in the middle of long ones), each with the block of the report it belongs to. */
function bits(blocks: string[]): Bit[] {
  return blocks.flatMap((b, block) => {
    if (/^!\[/.test(b.trim())) return [];
    const s = b.replace(/^#+\s*/gm, "").replace(/\*\*|__|`/g, "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/^[-*•]\s+/gm, "").replace(/\s+/g, " ").trim();
    const out: Bit[] = []; let row = "";
    for (const x of s.match(/[^.!?…;:]+[.!?…;:]*\s*/g) ?? []) { if ((row + x).length > 200 && row) { out.push({ say: row.trim(), block }); row = ""; } row += x; }
    if (row.trim()) out.push({ say: row.trim(), block });
    return out;
  });
}

/** The report read aloud by the device's own voice (idea 45): play, pause, part by part, speed and voice. Nothing leaves the device. */
export function ReportListen({ blocks, lang, app, title }: { blocks: string[]; lang: string; app?: boolean; title?: string }) {
  const t = useTranslations("Listen");
  const list = useMemo(() => bits(blocks), [blocks]), heads = useMemo(() => blocks.map((b, i) => (b.trim().startsWith("## ") ? i : -1)).filter((i) => i >= 0), [blocks]);
  const [can, setCan] = useState(false), [on, setOn] = useState<"" | "play" | "pause">(""), [at, setAt] = useState(0), [rate, setRate] = useState(1), [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]), [voice, setVoice] = useState("");
  const run = useRef(0);
  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    setCan(true);
    const get = () => setVoices(speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith(lang)));
    get(); speechSynthesis.addEventListener?.("voiceschanged", get);
    return () => { run.current++; speechSynthesis.cancel(); speechSynthesis.removeEventListener?.("voiceschanged", get); };
  }, [lang]);
  const speak = useCallback((from: number, r = rate, v = voice) => {
    const id = ++run.current; speechSynthesis.cancel(); setOn("play");
    const next = (i: number) => {
      if (id !== run.current) return;
      if (i >= list.length) { setOn(""); setAt(0); return; }
      setAt(i);
      const u = new SpeechSynthesisUtterance(list[i]!.say); u.lang = TAG[lang] ?? "en-GB"; u.rate = r;
      const vo = speechSynthesis.getVoices().find((x) => x.name === v) ?? speechSynthesis.getVoices().find((x) => x.lang.toLowerCase().startsWith(lang)); if (vo) u.voice = vo;
      u.onend = () => next(i + 1); u.onerror = (e) => { if (id === run.current && e.error !== "interrupted" && e.error !== "canceled") setOn(""); };
      speechSynthesis.speak(u);
    };
    next(from);
  }, [lang, list, rate, voice]);
  if (!can || list.length < 2) return null;
  const part = Math.max(0, heads.filter((h) => h <= list[at]!.block).length - 1), total = Math.max(1, heads.length);
  const jump = (d: number) => { const h = heads[Math.min(heads.length - 1, Math.max(0, part + d))]; if (h === undefined) return; const i = list.findIndex((b) => b.block >= h); if (i >= 0) { speak(i); document.getElementById(`sec-${h}`)?.scrollIntoView({ behavior: "smooth", block: "start" }); } };
  const line = app ? "border-white/15" : "border-hairline", btn = cn("inline-flex min-h-11 items-center justify-center gap-2 rounded-full border px-4 text-[15px] transition-colors disabled:opacity-35", line);
  return (
    <section aria-label={title ?? t("title")} data-noprint className={cn("rounded-2xl border p-4 sm:p-5", line)}>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => { if (on === "play") { speechSynthesis.pause(); setOn("pause"); } else if (on === "pause") { speechSynthesis.resume(); setOn("play"); } else speak(0); }} className="inline-flex min-h-12 items-center gap-3 rounded-full bg-[#7A1E4E] px-6 text-[15px] text-white hover:bg-[#8f2a5e]">
          <svg viewBox="0 0 16 16" className="h-4 w-4" fill="currentColor" aria-hidden>{on === "play" ? <path d="M3 2h4v12H3zM9 2h4v12H9z" /> : <path d="M3 1.5v13l11-6.5z" />}</svg>{on === "play" ? t("pause") : on === "pause" ? t("resume") : t("play")}
        </button>
        <span className="min-w-0 flex-1"><span className="block font-display text-xl leading-tight">{title ?? t("title")}</span><span className="block text-[13px] leading-snug opacity-65">{on ? t("part", { n: part + 1, total }) : t("lead")}</span></span>
      </div>
      {on && <>
        <span aria-hidden className={cn("mt-4 block h-1 overflow-hidden rounded-full", app ? "bg-white/15" : "bg-ink/10")}><span className="block h-full rounded-full bg-gold transition-[width] duration-500" style={{ width: `${((at + 1) / list.length) * 100}%` }} /></span>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button type="button" disabled={part <= 0} onClick={() => jump(-1)} aria-label={t("prev")} className={btn}><Icon name="arrow" className="h-4 w-4 rotate-180" /></button>
          <button type="button" disabled={part >= total - 1} onClick={() => jump(1)} aria-label={t("next")} className={btn}><Icon name="arrow" className="h-4 w-4" /></button>
          <label className={btn}>{t("speed")}<select value={rate} onChange={(e) => { const r = Number(e.target.value); setRate(r); speak(at, r); }} className="bg-transparent outline-none [&>option]:text-black">{[0.8, 0.9, 1, 1.15, 1.3, 1.5].map((r) => <option key={r} value={r}>{r}×</option>)}</select></label>
          {voices.length > 1 && <label className={cn(btn, "min-w-0 max-w-full")}>{t("voice")}<select value={voice} onChange={(e) => { setVoice(e.target.value); speak(at, rate, e.target.value); }} className="min-w-0 max-w-[9rem] truncate bg-transparent outline-none [&>option]:text-black"><option value="">Auto</option>{voices.map((v) => <option key={v.name} value={v.name}>{v.name}</option>)}</select></label>}
          <button type="button" onClick={() => { run.current++; speechSynthesis.cancel(); setOn(""); setAt(0); }} className="min-h-11 px-2 text-[15px] underline underline-offset-4">{t("stop")}</button>
        </div>
        {!voices.length && <p className="mt-3 text-[13px] opacity-65">{t("noVoice")}</p>}
      </>}
    </section>
  );
}
