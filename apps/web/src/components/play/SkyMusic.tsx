"use client";
// New idea I1 (23/12): your sky as a music box. The seven planets stand where they were at your birth; a hand goes round and each one plays its note.
// Nothing sounds before a tap. The notes are always in tune together (a scale of five notes): the sign chooses the note, the planet its height.
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { SIGNS, toZodiac, type Sign } from "@hov/astro/zodiac";
import { offerBirth } from "@/components/auth/useBirth";
import { useMyChart } from "@/components/hovapp/useMyChart";
import { cn } from "@/lib/cn";

const BODY = ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn"] as const;
const GLYPH = ["☉", "☽", "☿", "♀", "♂", "♃", "♄"], TINT = ["#FFC94D", "#DDE6FF", "#9FD8C8", "#FF8FB0", "#FF7A5C", "#C9A0FF", "#CDB27A"];
const STEP = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26], BASE = [57, 69, 69, 64, 52, 45, 45], LANES = [148, 118, 88, 58], ROUND = 11;
type P = { lon: number; sign: Sign };
// Counter-clockwise, as in a chart.
const xy = (lon: number, r: number): [number, number] => { const a = (lon * Math.PI) / 180; return [Math.round((200 + Math.cos(a) * r) * 100) / 100, Math.round((200 - Math.sin(a) * r) * 100) / 100]; };
/** Planets close to each other stand on different rings, so that every one can be seen and tapped. */
function places(pos: P[]): [number, number][] { const out: [number, number][] = []; for (const p of pos) { const all = LANES.map((r) => xy(p.lon, r)), room = (q: [number, number]) => Math.min(999, ...out.map((o) => Math.hypot(o[0] - q[0], o[1] - q[1]))); out.push(all.find((q) => room(q) > 29) ?? all.sort((a, b) => room(b) - room(a))[0]!); } return out; }

export function SkyMusic() {
  const t = useTranslations("SkyMusic"), tb = useTranslations("Astrology.bodies"), ts = useTranslations("Signs");
  const { chart, birth } = useMyChart();
  const [date, setDate] = useState(""), [pos, setPos] = useState<P[] | null>(null), [play, setPlay] = useState(false), [lit, setLit] = useState(-1);
  const ac = useRef<AudioContext | null>(null), hand = useRef<SVGGElement>(null), at = useRef(0);
  useEffect(() => { if (birth.ready && birth.date) setDate((d) => d || birth.date); }, [birth.ready, birth.date]);
  useEffect(() => {
    let stop = false; const ok = /^(19|20)\d{2}-\d{2}-\d{2}$/.test(date);
    void import("@hov/astro").then((A) => {
      if (stop) return;
      const when = ok ? new Date(`${date}T12:00:00Z`) : new Date(), mine = chart && ok && date === birth.date ? (chart as unknown as Record<string, { longitude: number } | undefined>) : null;
      setPos(BODY.map((b) => { const lon = mine?.[b.toLowerCase()]?.longitude ?? A.eclipticLongitude(b, when); return { lon, sign: toZodiac(lon).sign as Sign }; }));
    });
    return () => { stop = true; };
  }, [date, chart, birth.date]);
  const note = (i: number) => {
    if (!pos) return;
    const c = (ac.current ??= new AudioContext()); void c.resume();
    const f = 440 * 2 ** ((BASE[i]! + STEP[SIGNS.indexOf(pos[i]!.sign)]! - 69) / 12), n = c.currentTime + 0.01;
    // A small bell: the note, its octave and a far fifth, each fading in its own time.
    ([[1, 0.2, 3.2], [2, 0.07, 1.7], [3, 0.035, 0.9]] as const).forEach(([k, v, len]) => { const o = c.createOscillator(), g = c.createGain(); o.type = "sine"; o.frequency.value = f * k; g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(v, n + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, n + len); o.connect(g).connect(c.destination); o.start(n); o.stop(n + len); });
    setLit(i); window.setTimeout(() => setLit((x) => (x === i ? -1 : x)), 900);
  };
  const ring = useRef(note); ring.current = note;
  useEffect(() => {
    if (!play || !pos) return;
    let id = 0, last = performance.now();
    const run = (n: number) => {
      const from = at.current, to = from + (Math.min(80, n - last) / 1000) * (360 / ROUND); last = n; at.current = to;
      pos.forEach((p, i) => { const d = (((p.lon - from) % 360) + 360) % 360; if (d > 0 && d <= to - from) ring.current(i); });
      hand.current?.setAttribute("transform", `rotate(${-to} 200 200)`); id = requestAnimationFrame(run);
    };
    id = requestAnimationFrame(run); return () => cancelAnimationFrame(id);
  }, [play, pos]);
  useEffect(() => { const hush = () => { if (document.hidden) setPlay(false); }; document.addEventListener("visibilitychange", hush); return () => { document.removeEventListener("visibilitychange", hush); void ac.current?.close().catch(() => {}); ac.current = null; }; }, []);
  const at2 = pos ? places(pos) : [];
  return (
    <div className="grid items-center gap-8 overflow-hidden rounded-[22px] bg-[radial-gradient(70%_80%_at_30%_35%,#1f2a4d,#0A0C18)] p-6 text-[#EDF0FF] md:grid-cols-2 md:p-12">
      <svg viewBox="0 0 400 400" className="mx-auto block w-full max-w-[420px]" role="group" aria-label={t("title")}>
        <circle cx="200" cy="200" r="192" fill="none" stroke="#C9A46A" strokeWidth="1.2" /><circle cx="200" cy="200" r="174" fill="none" stroke="#C9A46A" strokeOpacity=".45" />
        {SIGNS.map((s, i) => { const [a, b] = xy(i * 30, 174), [c, d] = xy(i * 30, 192), [e, f] = xy(i * 30 + 15, 183); return <g key={s} aria-hidden><path d={`M${a} ${b}L${c} ${d}`} stroke="#C9A46A" /><text x={e} y={f + 5} textAnchor="middle" fontSize="13" fill="#E9CF9A">{"♈♉♊♋♌♍♎♏♐♑♒♓"[i]}{"\uFE0E"}</text></g>; })}
        {LANES.map((r) => <circle key={r} cx="200" cy="200" r={r} fill="none" stroke="#fff" strokeOpacity=".08" />)}
        <g ref={hand} aria-hidden><path d="M200 200H372" stroke="#FFE3A3" strokeWidth="1.6" /><path d="M200 200L370 178A172 172 0 0 1 372 200Z" fill="#FFE3A3" opacity=".1" /></g>
        <circle cx="200" cy="200" r="7" fill="#E9C987" />
        {pos?.map((p, i) => { const [a, b] = at2[i]!, on = lit === i; return (
          <g key={BODY[i]} role="button" tabIndex={0} aria-label={`${tb(BODY[i]!)}, ${ts(p.sign)}`} onClick={() => note(i)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); note(i); } }} className="cursor-pointer">
            <circle cx={a} cy={b} r="24" fill="transparent" /><circle cx={a} cy={b} r={on ? 28 : 13} fill={TINT[i]} opacity={on ? 0.28 : 0} style={{ transition: "all .5s ease-out" }} />
            <circle cx={a} cy={b} r="13" fill={on ? TINT[i] : "#141A33"} stroke={TINT[i]} strokeWidth="1.6" /><text x={a} y={b + 5.5} textAnchor="middle" fontSize="15" fill={on ? "#141A33" : TINT[i]}>{GLYPH[i]}{"\uFE0E"}</text>
          </g>); })}
      </svg>
      <div>
        <h2 className="font-display text-[clamp(2.1rem,4.4vw,3.4rem)] leading-[0.98]">{t("title")}</h2>
        <p className="mt-3 max-w-md text-[15px] leading-relaxed text-white/75">{t("lead")}</p>
        <label className="mt-6 block max-w-xs"><span className="block text-sm text-white/65">{t("date")}</span><input type="date" min="1900-01-01" value={date} onChange={(e) => setDate(e.target.value)} onBlur={(e) => offerBirth(e.target.value)} className="h-12 w-full border-b border-white/40 bg-transparent text-lg [color-scheme:dark] focus:border-[#E8C27A] focus:outline-none" /></label>
        <button type="button" disabled={!pos} onClick={() => { if (!play && pos) { ac.current ??= new AudioContext(); void ac.current.resume(); } setPlay((v) => !v); }} aria-pressed={play} className={cn("mt-6 min-h-12 rounded-full px-8 text-[16px]", play ? "border border-[#E8C27A] text-[#E8C27A]" : "bg-[#E8C27A] text-[#1a1408]")}>{play ? t("stop") : t("play")}</button>
        <p aria-live="off" className="mt-4 min-h-6 text-[15px] text-white/75">{lit >= 0 && pos ? `${tb(BODY[lit]!)} · ${ts(pos[lit]!.sign)}` : date ? t("hint") : t("today")}</p>
      </div>
    </div>
  );
}
