"use client";
// 3D idea 38: the planets of the birth chart threaded on a necklace, in the order of the signs. The pearls have the real
// surface of each planet; the chain swings when dragged or when the phone is tilted; a tap tells sign and degree.
import { lightUrl } from "@/lib/light-img";
import { useEffect, useRef, useState } from "react";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";

export type NecklacePearl = { key: string; name: string; sign: string; signKey: string; degree: number; lon: number; role: string };
const MAPS = "https://kwtphyuywrnlxulanqsd.supabase.co/storage/v1/object/public/media/gen/planets/";
const MAP: Record<string, string> = { sun: "sun.jpg", moon: "moon.jpg", mercury: "mercury.jpg", venus: "venus_atmosphere.jpg", mars: "mars.jpg", jupiter: "jupiter.jpg", saturn: "saturn.jpg" };
const SIZE: Record<string, number> = { sun: 1.25, venus: 1.4, moon: 1, mercury: 0.78, mars: 0.88, jupiter: 1.2, saturn: 1.1, ascendant: 1.12 };

export function PlanetNecklace({ pearls, labels: t, className }: { pearls: NecklacePearl[]; labels: { title: string; lead: string; hint: string; at: string }; className?: string }) {
  const list = [...pearls].sort((a, b) => a.lon - b.lon);
  const venus = Math.max(0, list.findIndex((p) => p.key === "venus"));
  const [on, setOn] = useState(venus);
  const box = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(340);
  const sway = useRef(0), v = useRef(0), pull = useRef<number | null>(null);
  const [s, setS] = useState(0);
  useEffect(() => { const el = box.current; if (!el) return; const ro = new ResizeObserver(() => setW(el.clientWidth)); ro.observe(el); return () => ro.disconnect(); }, []);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0, vis = false, wind = 0, base: number | null = null;
    const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting && !vis) v.current += 0.035; vis = !!e?.isIntersecting; });
    if (box.current) io.observe(box.current);
    const tilt = (e: DeviceOrientationEvent) => { if (e.gamma == null) return; base ??= e.gamma; wind = Math.max(-1, Math.min(1, (e.gamma - base) / 40)); };
    addEventListener("deviceorientation", tilt);
    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (!vis) return;
      if (pull.current !== null) { sway.current += (pull.current - sway.current) * 0.25; v.current = 0; }
      else { v.current += (wind * 0.6 - sway.current) * 0.012; v.current *= 0.982; sway.current += v.current; }
      if (Math.abs(v.current) > 0.0004 || pull.current !== null) setS(sway.current);
    };
    loop();
    return () => { cancelAnimationFrame(raf); io.disconnect(); removeEventListener("deviceorientation", tilt); };
  }, []);
  if (!list.length) return null;
  const H = Math.min(300, W * 0.62), unit = Math.min(52, W / (list.length + 1.6));
  // The chain hangs in a curve; the lowest pearls swing the most.
  const at = (k: number) => { const u = k * 2 - 1; const drop = 1 - Math.pow(Math.abs(u), 2.2); return { x: W / 2 + u * W * 0.44 + s * drop * W * 0.22, y: 14 + drop * (H - 70) - Math.abs(s) * drop * 14 }; };
  const path = Array.from({ length: 61 }, (_, i) => { const p = at(i / 60); return `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`; }).join("");
  const c = list[on]!;
  return (
    <section className={cn("relative overflow-hidden rounded-[24px] bg-[#0F0C16] text-[#F3ECE0]", className)}>
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_110%,rgba(110,35,64,.55),transparent_60%)]" />
      <div className="relative p-6 md:p-8">
        <h2 className="font-display text-2xl md:text-3xl">{t.title}</h2>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/60">{t.lead}</p>
        <div
          ref={box} className="relative mx-auto mt-2 max-w-[760px] cursor-grab touch-pan-y select-none active:cursor-grabbing" style={{ height: H }}
          onPointerDown={(e) => { pull.current = sway.current; (e.currentTarget as HTMLElement).dataset.x = String(e.clientX - sway.current * W * 0.22); }}
          onPointerMove={(e) => { if (pull.current === null) return; pull.current = Math.max(-1.1, Math.min(1.1, (e.clientX - Number((e.currentTarget as HTMLElement).dataset.x)) / (W * 0.22))); }}
          onPointerUp={() => { pull.current = null; }} onPointerLeave={() => { pull.current = null; }} onPointerCancel={() => { pull.current = null; }}
        >
          <svg aria-hidden className="absolute inset-0 overflow-visible" width={W} height={H}>
            <path d={path} fill="none" stroke="#5A4322" strokeWidth="4" /><path d={path} fill="none" stroke="#E9CF96" strokeWidth="2.4" strokeDasharray="2.4 3" strokeLinecap="round" />
          </svg>
          {list.map((p, i) => {
            const q = at((i + 1) / (list.length + 1)), d = unit * (SIZE[p.key] ?? 1), act = i === on;
            return (
              <button key={p.key} type="button" onClick={() => setOn(i)} aria-pressed={act} aria-label={`${p.name}: ${p.sign} ${p.degree}°`} className="absolute rounded-full transition-shadow duration-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E9CF96]"
                style={{ width: d, height: d, left: q.x - d / 2, top: q.y - 3, boxShadow: act ? "0 0 0 2px #0F0C16, 0 0 0 4px #E9CF96, 0 12px 30px rgba(233,207,150,.35)" : "0 10px 22px rgba(0,0,0,.6)" }}>
                <span aria-hidden className="absolute -top-1.5 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-[radial-gradient(circle_at_35%_30%,#fff,#E9CF96_45%,#7a5a2a)]" />
                <span aria-hidden className="absolute inset-0 overflow-hidden rounded-full">
                  {MAP[p.key] ? <span className="absolute inset-0 bg-[length:220%_110%]" style={{ backgroundImage: `url(${lightUrl(MAPS + MAP[p.key], 256)})`, backgroundPosition: `${50 + s * 40}% 50%` }} /> : <span className="absolute inset-0 bg-[linear-gradient(135deg,#f3e2b8,#a07b3c)]" />}
                  <span className="absolute inset-0 bg-[radial-gradient(circle_at_32%_26%,rgba(255,255,255,.55)_0,transparent_34%),radial-gradient(circle_at_40%_36%,transparent_45%,rgba(0,0,0,.7)_100%)]" />
                  {/* The ascendant has no planet: «ASC» in small and, in the middle, the symbol of its sign. */}
                  {!MAP[p.key] && <span className="absolute inset-0 flex flex-col items-center justify-center text-[#2A1A08]"><span className="font-semibold leading-none" style={{ fontSize: Math.max(7, d * 0.15) }}>ASC</span>{p.signKey in ZODIAC_ICONS && <Icon name={ZODIAC_ICONS[p.signKey as keyof typeof ZODIAC_ICONS]} className="h-[48%] w-[48%]" />}</span>}
                </span>
              </button>
            );
          })}
        </div>
        <div className="mt-4 min-h-[84px] text-center" aria-live="polite">
          <p className="font-display text-2xl">{t.at.replace("{planet}", c.name).replace("{sign}", c.sign)} <span className="font-mono text-base text-[#C6A15B]">{c.degree}°</span></p>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-white/65">{c.role}</p>
        </div>
        <p className="mt-2 text-center text-[11px] text-white/40">{t.hint}</p>
      </div>
    </section>
  );
}
