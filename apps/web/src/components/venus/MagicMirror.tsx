"use client";
// 3D idea 45 (22/12): the palette as light on the face. The camera of the visitor shows in a gold oval and the chosen colour falls on
// it like a lamp. Nothing is recorded, saved or sent: the picture stays in the page and stops with the button.
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

type Labels = { title: string; lead: string; on: string; off: string; denied: string; compare: string; power: string; privacy: string };

export function MagicMirror({ colours, labels: t }: { colours: readonly string[]; labels: Labels }) {
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const live = useRef(true);
  const [on, setOn] = useState(false);
  const [denied, setDenied] = useState(false);
  const [c, setC] = useState(colours[0] ?? "#C9A46A");
  const [bare, setBare] = useState(false);
  const [power, setPower] = useState(65);
  const stop = () => { stream.current?.getTracks().forEach((k) => k.stop()); stream.current = null; if (video.current) video.current.srcObject = null; setOn(false); };
  useEffect(() => { live.current = true; return () => { live.current = false; stream.current?.getTracks().forEach((k) => k.stop()); }; }, []);
  const start = async () => {
    setDenied(false);
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 960 }, height: { ideal: 1280 } }, audio: false });
      if (!live.current) { s.getTracks().forEach((k) => k.stop()); return; }
      stream.current = s;
      if (video.current) { video.current.srcObject = s; await video.current.play().catch(() => {}); }
      setOn(true);
    } catch { setDenied(true); }
  };
  const p = bare ? 0 : power / 100;
  return (
    <div className="grid items-center gap-8 rounded-[28px] bg-[radial-gradient(80%_90%_at_30%_40%,#2B2029,#0E0A10)] p-5 text-[#EDE6DA] md:grid-cols-2 md:p-10">
      <div className="mx-auto w-full max-w-[300px] [perspective:900px]">
        <div className="relative aspect-[3/4] rounded-[50%] bg-[linear-gradient(135deg,#F4DA98,#8A6128_30%,#EBCB82_55%,#6F4A1C)] p-3 shadow-[0_30px_60px_rgba(0,0,0,.55)] [transform:rotateY(-6deg)]">
          <div className="relative h-full w-full overflow-hidden rounded-[50%] bg-[radial-gradient(circle_at_40%_30%,#5A5563,#1A1620)] [isolation:isolate]">
            <video ref={video} playsInline muted className={cn("absolute inset-0 h-full w-full -scale-x-100 object-cover transition-opacity duration-700", on ? "opacity-100" : "opacity-0")} />
            <span aria-hidden className="absolute inset-0 mix-blend-soft-light transition-opacity" style={{ opacity: p, background: `radial-gradient(75% 90% at 0% 45%, ${c}, transparent 85%), radial-gradient(75% 90% at 100% 45%, ${c}, transparent 85%)` }} />
            <span aria-hidden className="absolute inset-0 mix-blend-color transition-opacity" style={{ opacity: p * 0.32, background: `radial-gradient(60% 80% at 0% 60%, ${c}, transparent), radial-gradient(60% 80% at 100% 60%, ${c}, transparent)` }} />
            <span aria-hidden className="absolute inset-0 rounded-[50%]" style={{ boxShadow: `inset 0 0 60px 8px ${bare ? "transparent" : c}` }} />
            <span aria-hidden className="absolute -top-1/4 -left-1/3 h-[150%] w-1/3 rotate-[24deg] bg-white/10 blur-md" />
          </div>
        </div>
      </div>
      <div>
        <h3 className="font-display text-[clamp(1.8rem,3.6vw,2.8rem)] leading-[1]">{t.title}</h3>
        <p className="mt-3 text-[15px] leading-relaxed text-white/75">{t.lead}</p>
        <div className="mt-5 flex flex-wrap gap-2.5">{colours.map((x) => <button key={x} type="button" aria-label={x} aria-pressed={x === c && !bare} onClick={() => { setC(x); setBare(false); }} className={cn("h-12 w-12 rounded-full border-2 transition-transform", x === c && !bare ? "scale-110 border-white" : "border-white/25")} style={{ background: x }} />)}</div>
        <label className="mt-5 block text-[14px]">{t.power}<input type="range" min={20} max={100} value={power} onChange={(e) => setPower(Number(e.target.value))} className="mt-1 block h-9 w-full accent-[#C6A15B]" /></label>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => (on ? stop() : void start())} className="min-h-12 rounded-full bg-[#C9A46A] px-6 text-[14px] text-[#120C10]">{on ? t.off : t.on}</button>
          {on && <button type="button" aria-pressed={bare} onClick={() => setBare((v) => !v)} className={cn("min-h-12 rounded-full border px-5 text-[14px]", bare ? "border-[#E3C27E]" : "border-white/25")}>{t.compare}</button>}
        </div>
        {denied && <p role="alert" className="mt-3 text-[14px] text-[#F0A9A0]">{t.denied}</p>}
        <p className="mt-4 text-[12px] leading-relaxed text-white/55">{t.privacy}</p>
      </div>
    </div>
  );
}
