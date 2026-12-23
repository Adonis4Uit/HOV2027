"use client";
// 3D idea 74 (23/12): a record for every day of the week, each with the light and the rhythm of its planet. The music is played by the browser, only after a tap.
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

const ALBUM = [
  { g: "☽", c: ["#DDE4FF", "#46538A"], bpm: 58, base: 57, s: [0, 3, 5, 7, 10], w: "sine", d: 1.9 }, { g: "♂", c: ["#FF8A66", "#7D1D16"], bpm: 112, base: 50, s: [0, 3, 5, 6, 10], w: "triangle", d: 0.5 },
  { g: "☿", c: ["#B9F0DC", "#256B63"], bpm: 126, base: 69, s: [0, 2, 4, 7, 9], w: "triangle", d: 0.35 }, { g: "♃", c: ["#D9BAFF", "#4C2C86"], bpm: 74, base: 53, s: [0, 4, 5, 7, 11], w: "sine", d: 1.4 },
  { g: "♀", c: ["#FFB3C8", "#8E2A52"], bpm: 82, base: 62, s: [0, 2, 4, 7, 11], w: "sine", d: 1.3 }, { g: "♄", c: ["#E6CE97", "#4A3B21"], bpm: 50, base: 45, s: [0, 2, 3, 7, 8], w: "triangle", d: 2.4 },
  { g: "☉", c: ["#FFE08A", "#A35B0E"], bpm: 92, base: 60, s: [0, 2, 4, 7, 9], w: "triangle", d: 0.9 },
] as const;

export function PlanetRecords() {
  const t = useTranslations("PlanetRecords"), days = t.raw("days") as { d: string; p: string; say: string }[];
  const [i, setI] = useState(0), [on, setOn] = useState(false), today = useRef(0), ac = useRef<AudioContext | null>(null);
  useEffect(() => { today.current = (new Date().getDay() + 6) % 7; setI(today.current); const hide = () => { if (document.hidden) setOn(false); }; document.addEventListener("visibilitychange", hide); return () => { document.removeEventListener("visibilitychange", hide); void ac.current?.close().catch(() => {}); ac.current = null; }; }, []);
  useEffect(() => {
    if (!on) return;
    const c = (ac.current ??= new AudioContext()), a = ALBUM[i]!, out = c.createGain(), lp = c.createBiquadFilter(), beat = 60 / a.bpm / 2; void c.resume();
    lp.type = "lowpass"; lp.frequency.value = 2400; out.gain.value = 0; out.gain.linearRampToValueAtTime(0.8, c.currentTime + 0.6); out.connect(lp).connect(c.destination);
    const play = (m: number, at: number, v: number, d: number) => { const o = c.createOscillator(), g = c.createGain(); o.type = a.w; o.frequency.value = 440 * 2 ** ((m - 69) / 12); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, at + d); o.connect(g).connect(out); o.start(at); o.stop(at + d + 0.05); };
    // A melody that wanders by small steps on the five notes of the planet, over a slow bass; never twice the same.
    let k = 0, step = 5, next = c.currentTime + 0.15; const id = setInterval(() => { while (next < c.currentTime + 0.35) { if (k % 16 === 0) { play(a.base - 12, next, 0.16, beat * 14); play(a.base - 5, next, 0.07, beat * 14); } if (k % 16 === 8) play(a.base - 12 + a.s[2 + (k % 3)]!, next, 0.12, beat * 7); if (Math.random() < (k % 4 === 0 ? 0.95 : k % 2 ? 0.28 : 0.6)) { step = Math.max(0, Math.min(12, step + Math.floor(Math.random() * 5) - 2)); play(a.base + 12 * Math.floor(step / 5) + a.s[step % 5]!, next, 0.13, a.d); } next += beat; k++; } }, 90);
    return () => { clearInterval(id); out.gain.cancelScheduledValues(c.currentTime); out.gain.setTargetAtTime(0, c.currentTime, 0.12); setTimeout(() => out.disconnect(), 700); };
  }, [on, i]);
  const a = ALBUM[i]!, d = days[i]!;
  return (
    <div className="overflow-hidden rounded-[22px] p-5 text-[#FBF3E6] transition-[background] duration-1000 md:p-12" style={{ background: `radial-gradient(90% 90% at 25% 20%,${a.c[1]},#120c12 80%)` }}>
      <div className="grid items-center gap-8 md:grid-cols-2 md:gap-14">
        <svg viewBox="0 0 420 400" role="img" aria-label={t("title")} className="mx-auto w-full max-w-[500px]">
          <defs><linearGradient id="pr-w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7A4C2C" /><stop offset=".5" stopColor="#5A3319" /><stop offset="1" stopColor="#3A1F0E" /></linearGradient><linearGradient id="pr-m" x1="0" x2="1"><stop offset="0" stopColor="#F4F1EA" /><stop offset=".5" stopColor="#8F8B86" /><stop offset="1" stopColor="#DAD6CE" /></linearGradient><radialGradient id="pr-l" cx=".4" cy=".35" r=".8"><stop offset="0" stopColor={a.c[0]} /><stop offset="1" stopColor={a.c[1]} /></radialGradient></defs>
          <rect x="10" y="22" width="400" height="362" rx="22" fill="url(#pr-w)" /><path d="M20 90Q200 70 400 96M20 180Q180 200 400 172M20 300Q210 280 400 306" stroke="#2c1608" strokeOpacity=".35" fill="none" /><rect x="10" y="22" width="400" height="362" rx="22" fill="none" stroke="#fff" strokeOpacity=".12" />
          <circle cx="180" cy="203" r="163" fill="#1a1618" />
          <g style={{ transformOrigin: "180px 203px", animation: "hov-turn 1.9s linear infinite", animationPlayState: on ? "running" : "paused" }}>
            <circle cx="180" cy="203" r="156" fill="#0c0a0c" />{Array.from({ length: 15 }, (_, k) => <circle key={k} cx="180" cy="203" r={64 + k * 6} fill="none" stroke="#fff" strokeOpacity={k % 4 ? 0.05 : 0.13} />)}
            <circle cx="180" cy="203" r="54" fill="url(#pr-l)" /><text x="180" y="192" textAnchor="middle" fontSize="28" fill="#1a1012" >{a.g}{"\uFE0E"}</text><text x="180" y="238" textAnchor="middle" fontSize="10" fill="#1a1012">{d.p}</text>
          </g>
          <path d="M180 203L70 92A156 156 0 0 1 118 60ZM180 203L290 314A156 156 0 0 1 242 346Z" fill="#fff" opacity=".07" /><circle cx="180" cy="203" r="4" fill="url(#pr-m)" />
          <g style={{ transformOrigin: "368px 82px", transform: `rotate(${on ? 24 : 0}deg)`, transition: "transform 1.1s cubic-bezier(.4,0,.2,1)" }}><circle cx="368" cy="82" r="24" fill="#2a2426" /><circle cx="368" cy="82" r="15" fill="url(#pr-m)" /><path d="M368 82L364 280" stroke="url(#pr-m)" strokeWidth="7" strokeLinecap="round" /><path d="M355 272h18l-3 40h-13z" fill="#26201f" /><path d="M368 82V52" stroke="url(#pr-m)" strokeWidth="13" strokeLinecap="round" /></g>
        </svg>
        <div>
          <h2 className="font-display text-[clamp(2.1rem,4.4vw,3.4rem)] leading-[0.98]">{t("title")}</h2>
          <p className="mt-3 max-w-md text-[15px] leading-relaxed text-white/75">{t("lead")}</p>
          <div role="group" aria-label={t("pick")} className="mt-5 grid max-w-md grid-cols-7 gap-1.5">{ALBUM.map((x, k) => <button key={x.g} type="button" aria-pressed={k === i} aria-label={`${days[k]!.d}, ${days[k]!.p}`} onClick={() => setI(k)} className={cn("grid aspect-square min-h-11 place-items-center rounded-full border text-[18px]", k === i ? "border-white bg-white/20" : "border-white/25")}>{x.g}{"\uFE0E"}</button>)}</div>
          <div key={i} className="mt-5 max-w-md animate-[hov-fade-in_.5s_both]"><p className="font-display text-2xl leading-tight">{d.d} · {d.p}</p><p className="mt-1 text-[16px] leading-relaxed text-white/85">{d.say}</p></div>
          <button type="button" aria-pressed={on} onClick={() => { if (!on) { ac.current ??= new AudioContext(); void ac.current.resume(); } setOn((v) => !v); }} className={cn("mt-6 min-h-12 rounded-full px-8 text-[16px]", on ? "border border-white/60" : "bg-[#FBF3E6] text-[#1d1214]")}>{t(on ? "stop" : "play")}</button>
        </div>
      </div>
    </div>
  );
}
