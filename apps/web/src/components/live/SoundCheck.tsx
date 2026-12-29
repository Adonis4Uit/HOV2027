"use client";
/** H1 (N102): before the live table, one minute to be sure that everything works: the sound, the microphone, the camera, the connection. Nothing is recorded and nothing is sent. */
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { ROOM_BTN, ROOM_GHOST } from "@/components/tarot-room/kit";
import { useFeature } from "@/components/ui/SiteUi";
import { cn } from "@/lib/cn";
import { track } from "@/lib/track";

type St = "" | "wait" | "ok" | "bad" | "no";
const Row = ({ st, title, text, children }: { st: St; title: string; text: string; children?: React.ReactNode }) => (
  <li className="grid grid-cols-[2.75rem_minmax(0,1fr)] items-start gap-x-5 gap-y-3 border-t border-white/15 py-6 sm:grid-cols-[2.75rem_minmax(0,1fr)_auto] sm:items-center">
    <span aria-hidden className={cn("grid h-11 w-11 place-items-center rounded-full border transition-colors duration-500", st === "ok" ? "border-[#6FCF97] bg-[#6FCF97]/20 text-[#8FE0B2]" : st === "bad" || st === "no" ? "border-[#F3A7A0]/70 text-[#F3A7A0]" : "border-white/30 text-white/50")}>{st === "bad" || st === "no" ? <Icon name="close" className="h-4 w-4" /> : <Icon name="check" className={cn("h-5 w-5", st !== "ok" && "opacity-40")} />}</span>
    <div className="min-w-0"><h3 className="font-display text-[1.35rem] leading-tight">{title}</h3><p role="status" className="mt-1 text-[16.5px] leading-relaxed text-white/80">{text}</p></div>
    {children && <div className="col-start-2 flex flex-wrap items-center gap-3 sm:col-start-auto sm:justify-end">{children}</div>}
  </li>
);

export function SoundCheck({ className }: { className?: string }) {
  const t = useTranslations("LiveCheck"), on = useFeature("liveCheck"), [open, setOpen] = useState(false);
  useEffect(() => { if (location.hash === "#check") setOpen(true); }, []);
  if (!on) return null;
  return (
    <section id="check" className={cn("relative scroll-mt-32 border-t border-white/15 bg-[#170b14]/70 px-6 py-8 sm:px-10 lg:px-14", className)}>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5"><div className="min-w-0"><h2 className="font-display text-[1.8rem] leading-tight">{t("title")}</h2><p className="mt-2 max-w-xl text-[16.5px] leading-relaxed text-white/80">{t("lead")}</p></div><button type="button" aria-expanded={open} onClick={() => { setOpen(!open); if (!open) track("live.check"); }} className={open ? ROOM_GHOST : ROOM_BTN}>{t(open ? "close" : "start")}</button></div>
      {open && <Tests />}
    </section>
  );
}

function Tests() {
  const t = useTranslations("LiveCheck"), [ear, setEar] = useState<St>(""), [mic, setMic] = useState<St>(""), [cam, setCam] = useState<St>(""), [net, setNet] = useState<St>("wait"), [ms, setMs] = useState(0), bar = useRef<HTMLSpanElement>(null), film = useRef<HTMLVideoElement>(null), held = useRef<MediaStream[]>([]), ctx = useRef<AudioContext | null>(null), raf = useRef(0);
  const audio = () => (ctx.current ??= new AudioContext()), drop = useCallback(() => { cancelAnimationFrame(raf.current); held.current.forEach((s) => s.getTracks().forEach((x) => x.stop())); held.current = []; }, []);
  useEffect(() => () => { drop(); void ctx.current?.close(); }, [drop]);
  const line = useCallback(async () => {
    setNet("wait"); const got: number[] = [];
    try { for (let i = 0; i < 4; i++) { const a = performance.now(); const r = await fetch(`/api/ping?c=${Date.now()}`, { cache: "no-store", signal: AbortSignal.timeout(8000) }); if (!r.ok) throw new Error(); if (i) got.push(performance.now() - a); } } catch { setNet("bad"); return; }
    const m = Math.round(got.sort((a, b) => a - b)[1]!); setMs(m); setNet(m < 900 ? "ok" : "bad");
  }, []);
  useEffect(() => { void line(); }, [line]);
  const ring = () => { const c = audio(); void c.resume(); [523.25, 659.25, 783.99].forEach((f, i) => { const o = c.createOscillator(), g = c.createGain(), at = c.currentTime + 0.08 + i * 0.32; o.type = "sine"; o.frequency.value = f; g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.32, at + 0.04); g.gain.exponentialRampToValueAtTime(0.0001, at + 1.1); o.connect(g).connect(c.destination); o.start(at); o.stop(at + 1.2); }); setEar("wait"); };
  const listen = async () => {
    setMic("wait");
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); held.current.push(s); const c = audio(); void c.resume(); const a = c.createAnalyser(); a.fftSize = 1024; c.createMediaStreamSource(s).connect(a); const d = new Float32Array(a.fftSize); let heard = 0;
      const go = () => { a.getFloatTimeDomainData(d); let e = 0; for (const x of d) e += x * x; const v = Math.min(1, Math.sqrt(e / d.length) * 9); if (bar.current) bar.current.style.transform = `scaleX(${v.toFixed(3)})`; if (v > 0.14) heard += 1; if (heard === 14) setMic("ok"); raf.current = requestAnimationFrame(go); }; go();
    } catch { setMic("no"); }
  };
  const look = async () => { setCam("wait"); try { const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 640 } } }); held.current.push(s); if (film.current) { film.current.srcObject = s; await film.current.play().catch(() => undefined); } setCam("ok"); } catch { setCam("no"); } };
  const all = ear === "ok" && mic === "ok" && net === "ok", may = typeof navigator !== "undefined" && !!navigator.mediaDevices?.getUserMedia;
  return (
    <div className="hov-rise mt-6">
      <ul>
        <Row st={ear} title={t("ear")} text={t(ear === "ok" ? "earOk" : ear === "bad" ? "earBad" : ear === "wait" ? "earAsk" : "earT")}>{ear === "wait" ? <><button type="button" onClick={() => setEar("ok")} className={ROOM_BTN}>{t("yes")}</button><button type="button" onClick={() => setEar("bad")} className={ROOM_GHOST}>{t("no")}</button></> : <button type="button" onClick={ring} className={ROOM_GHOST}>{t(ear ? "again" : "play")}</button>}</Row>
        <Row st={mic} title={t("mic")} text={t(mic === "ok" ? "micOk" : mic === "no" ? "denied" : mic === "wait" ? "micSay" : "micT")}>{(mic === "wait" || mic === "ok") && <span aria-hidden className="block h-3 w-40 overflow-hidden rounded-full bg-white/15"><span ref={bar} className="block h-full origin-left scale-x-0 rounded-full bg-[linear-gradient(90deg,#C9A46A,#F0D9A4)]" /></span>}{(!mic || mic === "no") && <button type="button" disabled={!may} onClick={() => void listen()} className={ROOM_GHOST}>{t(mic ? "again" : "micGo")}</button>}</Row>
        <Row st={cam} title={t("cam")} text={t(cam === "ok" ? "camOk" : cam === "no" ? "denied" : "camT")}><video ref={film} muted playsInline aria-label={t("cam")} className={cn("aspect-[4/3] w-44 -scale-x-100 rounded-[16px] bg-black object-cover", cam !== "ok" && "hidden")} />{cam !== "ok" && <button type="button" disabled={!may || cam === "wait"} onClick={() => void look()} className={ROOM_GHOST}>{t(cam === "no" ? "again" : "camGo")}</button>}</Row>
        <Row st={net} title={t("net")} text={net === "ok" ? t("netOk", { n: ms }) : t(net === "bad" ? "netBad" : "netT")}>{net !== "wait" && <button type="button" onClick={() => void line()} className={ROOM_GHOST}>{t("again")}</button>}</Row>
      </ul>
      <p role="status" className={cn("border-t border-white/15 pt-6 text-[16.5px] leading-relaxed", all ? "font-display text-[1.5rem] text-[#F0D9A4]" : "text-white/75")}>{t(all ? "ready" : "note")}</p>
    </div>
  );
}
