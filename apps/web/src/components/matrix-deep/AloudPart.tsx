"use client";
// E78: twenty-two questions, one a day, answered in writing or with the voice. The voice stays on this device.
import { CardName } from "@/components/matrix/CardName";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { GOLD_BTN, H2, Kept, lineOf } from "@/components/mine/kit";
import type { DeepTexts } from "@/lib/brain/matrix-deep";
import { cn } from "@/lib/cn";
import { useItems } from "@/lib/my-items";
import { track } from "@/lib/track";
import { canRecord, record, voiceDrop, voiceGet, voiceKeys, voicePut } from "@/lib/voice-box";
import { DoorCard, useArc, useDay } from "./bits";

export type Said = { a: string; q: string; v?: boolean };
const MAX = 120, mm = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
/** Plays a voice kept on this device. */
export function VoicePlay({ id }: { id: string }) {
  const t = useTranslations("MatrixDays"), [src, setSrc] = useState("");
  useEffect(() => { let url = "", gone = false; void voiceGet(id).then((b) => { if (b && !gone) { url = URL.createObjectURL(b); setSrc(url); } }); return () => { gone = true; if (url) URL.revokeObjectURL(url); }; }, [id]);
  return src ? <audio controls src={src} className="mt-3 h-12 w-full max-w-md" /> : <p className="mt-2 text-[15.5px] opacity-65">{t("voiceElse")}</p>;
}
export function AloudPart({ x, mine, app }: { x: DeepTexts; mine: number[]; app?: boolean }) {
  const t = useTranslations("MatrixDays"), tm = useTranslations("Mine"), arc = useArc(), day = useDay(), line = lineOf(app), { items, put, drop, where, signed } = useItems<Said>("maloud"), order = [...mine, ...Array.from({ length: 22 }, (_, i) => i + 1).filter((n) => !mine.includes(n))];
  const done = new Map((items ?? []).map((i) => [Number(i.ref), i])), next = order.find((n) => !done.has(n)) ?? null, [pick, setPick] = useState(0), n = pick || next || order[0]!, had = done.get(n), [text, setText] = useState(""), [can, setCan] = useState(false), [secs, setSecs] = useState(-1), [bad, setBad] = useState(""), [voices, setVoices] = useState<Set<string>>(new Set()), [turn, setTurn] = useState(0), stop = useRef<(() => void) | null>(null), box = useRef<HTMLDivElement>(null);
  const today = new Date().toDateString(), rest = !pick && !!next && (items ?? []).some((i) => new Date(i.at).toDateString() === today), key = `m${n}`, look = useCallback(() => void voiceKeys().then((k) => setVoices(new Set(k))), []);
  useEffect(() => { setCan(canRecord()); look(); return () => stop.current?.(); }, [look]);
  useEffect(() => { setText(had?.data.a ?? ""); setBad(""); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [n, had?.ref]);
  if (!items) return <div className="min-h-80" />;
  const keep = async () => { const a = text.trim().slice(0, 1500), v = voices.has(key); if (!a && !v) return; const ok = await put(String(n), { a, q: x.arc[n]!.q!, v }); setBad(ok ? "" : "failed"); if (ok) { if (!had) track("mdays.said"); setPick(0); } };
  const rec = async () => { if (stop.current) return stop.current(); setBad(""); try { setSecs(0); stop.current = await record(MAX, setSecs, (b) => { stop.current = null; setSecs(-1); void voicePut(key, b).then((ok) => { if (!ok) setBad("noRoom"); look(); setTurn((q) => q + 1); }); }); } catch { stop.current = null; setSecs(-1); setBad("noMic"); } };
  return (
    <section>
      <h2 className={H2}>{t("aloudT")}</h2><p className="mt-4 max-w-2xl text-[17.5px] leading-relaxed opacity-85">{t("aloudX")}</p>
      <div ref={box} className="mt-9 scroll-mt-28 rounded-[26px] bg-[#2a1026] p-6 text-[#F3E9DD] sm:p-10">
        {!next && !pick ? <p className="font-display text-[clamp(1.7rem,4vw,2.4rem)] leading-snug">{t("aloudAll")}</p>
        : rest ? <><p className="font-display text-[clamp(1.7rem,4vw,2.4rem)] leading-snug">{t("aloudRest")}</p><button type="button" onClick={() => setPick(next!)} className="mt-4 min-h-12 text-[16.5px] text-[#E8CB8F] underline underline-offset-[6px]">{t("ahead")}</button></>
        : <div className="grid gap-x-10 gap-y-6 md:grid-cols-[130px_minmax(0,1fr)]"><DoorCard n={n} app={app} sizes="140px" className="w-[104px] md:w-full" />
          <div className="min-w-0"><p className="text-[16px] text-[#E8CB8F]"><CardName t={arc.name(n)} /></p><label htmlFor="maloud-t" className="mt-2 block font-display text-[clamp(1.75rem,4.6vw,2.7rem)] leading-[1.08] text-balance">{x.arc[n]!.q}</label>
            {can && <div className="mt-6"><button type="button" onClick={() => void rec()} className={cn("inline-flex min-h-14 items-center gap-3 rounded-full border px-6 text-[17px]", secs >= 0 ? "border-[#F0A79A] bg-[#F0A79A] text-[#2a1026]" : "border-white/35 hover:border-[#C9A46A]")}><span aria-hidden className={cn("h-3.5 w-3.5", secs >= 0 ? "rounded-[3px] bg-current" : "rounded-full bg-[#F0A79A]")} />{secs >= 0 ? t("recStop", { t: mm(secs) }) : t(voices.has(key) ? "recAgain" : "rec")}</button>{voices.has(key) && secs < 0 && <VoicePlay key={`${key}${turn}`} id={key} />}</div>}
            <textarea id="maloud-t" rows={4} maxLength={1500} value={text} onChange={(e) => setText(e.target.value)} placeholder={t(can ? "orWrite" : "write")} className="mt-5 block w-full resize-y rounded-2xl border border-white/25 bg-white/5 px-4 py-3 text-[17.5px] leading-relaxed outline-none placeholder:text-white/45 focus:border-[#C9A46A]" />
            {bad && <p role="alert" className="mt-3 text-[16px] text-[#F0A79A]">{bad === "failed" ? tm("failed") : t(bad as "noMic")}</p>}
            <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3"><button type="button" disabled={secs >= 0 || (!text.trim() && !voices.has(key))} onClick={() => void keep()} className={GOLD_BTN}>{t("keep")}</button>{pick > 0 && <button type="button" onClick={() => setPick(0)} className="min-h-12 text-[16.5px] underline underline-offset-[6px]">{t("back")}</button>}</div></div></div>}
      </div>
      <p className="mt-4 text-[15.5px] leading-relaxed opacity-75">{t("voiceHere")}</p><Kept signed={signed} where={where} app={app} here={app ? "/hovapp/matrix-days?part=aloud" : "/matrix/days?part=aloud"} className="mt-1" />
      {done.size > 0 && <><h3 className="mt-12 font-display text-[1.9rem] leading-tight">{t("aloudKept", { n: done.size })}</h3><ul className={cn("mt-4 border-b", line)}>{(items ?? []).map((i) => <li key={i.ref} className={cn("grid grid-cols-[52px_minmax(0,1fr)] gap-5 border-t py-6 sm:grid-cols-[72px_minmax(0,1fr)] sm:gap-7", line)}><DoorCard n={Number(i.ref)} app={app} sizes="76px" /><div className="min-w-0 max-w-3xl"><p className="text-[15.5px] opacity-70">{day(i.at)}</p><h4 className="mt-1 font-display text-[1.35rem] leading-tight">{i.data.q}</h4>{i.data.a && <p className="mt-2 text-[17.5px] leading-relaxed whitespace-pre-line [overflow-wrap:anywhere]">{i.data.a}</p>}{i.data.v && <VoicePlay id={`m${i.ref}`} />}<div className="mt-1 flex gap-6"><button type="button" onClick={() => { setPick(Number(i.ref)); box.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }} className="min-h-11 text-[15.5px] underline underline-offset-[6px] opacity-80 hover:text-gold">{t("edit")}</button><button type="button" onClick={() => { void drop(i.ref); void voiceDrop(`m${i.ref}`).then(look); }} className="min-h-11 text-[15.5px] underline underline-offset-[6px] opacity-80 hover:text-gold">{tm("remove")}</button></div></div></li>)}</ul></>}
    </section>
  );
}
