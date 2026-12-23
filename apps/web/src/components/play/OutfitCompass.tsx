"use client";
// New idea I9 (23/12): a compass with three rings: colour, shape and fabric of the day. Tap to let the rings look for the north; on a phone they also turn with the hand.
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

const COL = ["#8C1D2F", "#D98CA6", "#E0A33A", "#3F6B52", "#2F5E8C", "#6B4A8F", "#EFE5D2", "#1F1B24"], N = 8;
type Ask = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<string> };

export function OutfitCompass() {
  const t = useTranslations("OutfitCompass"), shapes = t.raw("shapes") as string[], fabrics = t.raw("fabrics") as string[], colours = t.raw("colours") as string[], why = t.raw("why") as string[];
  const [go, setGo] = useState(false), [day, setDay] = useState<number | null>(null), [yaw, setYaw] = useState(0), [hand, setHand] = useState(false);
  useEffect(() => { const n = new Date(); setDay(Math.floor((n.getTime() - n.getTimezoneOffset() * 6e4) / 864e5)); }, []);
  useEffect(() => { if (!hand) return; let id = 0; const on = (e: DeviceOrientationEvent) => { if (e.alpha === null) return; cancelAnimationFrame(id); const a = e.alpha; id = requestAnimationFrame(() => setYaw((p) => { let d = a - (((p % 360) + 360) % 360); if (d > 180) d -= 360; if (d < -180) d += 360; return p + d * 0.25; })); }; window.addEventListener("deviceorientation", on); return () => { window.removeEventListener("deviceorientation", on); cancelAnimationFrame(id); }; }, [hand]);
  const k = day ?? 0, pick = [(k * 5 + 2) % N, (k * 3 + 1) % N, (k * 7 + 4) % N] as const, turn = (i: number) => (go ? -(pick[i]! * 45) - 360 * (i + 2) : i * 40);
  const start = async () => { setGo(true); const D = typeof DeviceOrientationEvent === "undefined" ? null : (DeviceOrientationEvent as Ask); if (!D || !matchMedia("(pointer:coarse)").matches) return; try { if (!D.requestPermission || (await D.requestPermission()) === "granted") setHand(true); } catch { /* stays still */ } };
  const sect = (r: number, w: number, i: number) => { const a = ((i * 45 - 112.5) * Math.PI) / 180, b = ((i * 45 - 67.5) * Math.PI) / 180, q = r - w, p = (x: number, y: number) => `${(200 + Math.cos(y) * x).toFixed(2)} ${(200 + Math.sin(y) * x).toFixed(2)}`; return `M${p(r, a)}A${r} ${r} 0 0 1 ${p(r, b)}L${p(q, b)}A${q} ${q} 0 0 0 ${p(q, a)}Z`; };
  const ring = (i: number) => ({ transform: `rotate(${turn(i) + (go ? yaw * [1, 0.6, 0.3][i]! : 0)}deg)`, transformOrigin: "200px 200px", transition: hand ? "transform .15s linear" : `transform ${2.1 + i * 0.5}s cubic-bezier(.16,.9,.24,1)` });
  const word = (r: number, i: number, s: string, size: number) => <g key={i} transform={`rotate(${i * 45} 200 200)`}><text x="200" y={200 - r} textAnchor="middle" fontSize={size} fill="#F6E9CC">{s}</text></g>;
  return (
    <div className="grid items-center gap-8 md:grid-cols-2 md:gap-16">
      <svg viewBox="0 0 400 400" role="img" aria-label={t("title")} className="mx-auto block w-full max-w-[460px] drop-shadow-[0_24px_40px_rgba(0,0,0,.4)]">
        <defs><linearGradient id="oc-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFF0C4" /><stop offset=".4" stopColor="#C4934A" /><stop offset=".6" stopColor="#EACB86" /><stop offset="1" stopColor="#7F581F" /></linearGradient><radialGradient id="oc-s" cx=".35" cy=".25" r=".9"><stop offset="0" stopColor="#fff" stopOpacity=".28" /><stop offset=".45" stopColor="#fff" stopOpacity="0" /></radialGradient></defs>
        <circle cx="200" cy="200" r="196" fill="url(#oc-g)" /><circle cx="200" cy="200" r="184" fill="#19111B" />
        <g style={ring(0)}>{COL.map((c, i) => <path key={c} d={sect(180, 42, i)} fill={c} stroke="#19111B" strokeWidth="2" />)}</g>
        <g style={ring(1)}>{shapes.map((_, i) => <path key={i} d={sect(135, 40, i)} fill={i % 2 ? "#3A2434" : "#4A2D40"} />)}{shapes.map((s, i) => word(111, i, s, 11.5))}</g>
        <g style={ring(2)}>{fabrics.map((_, i) => <path key={i} d={sect(92, 34, i)} fill={i % 2 ? "#2B2A3A" : "#37364B"} />)}{fabrics.map((s, i) => word(71, i, s, 10))}</g>
        <path d="M200 40L208 190H192Z" fill="#C8324A" /><path d="M200 40L208 190H200Z" fill="#8E1D30" /><path d="M192 210H208L200 262Z" fill="#EDE3CF" /><circle cx="200" cy="200" r="15" fill="url(#oc-g)" /><path d="M200 6l9 20h-18z" fill="#C8324A" />
        <circle cx="200" cy="200" r="184" fill="url(#oc-s)" pointerEvents="none" />
      </svg>
      <div>
        <h2 className="font-display text-[clamp(2.1rem,4.4vw,3.4rem)] leading-[0.98]">{t("title")}</h2>
        {!go ? <><p className="mt-3 max-w-md text-[15px] leading-relaxed text-muted">{t("lead")}</p><button type="button" disabled={day === null} onClick={() => void start()} className="mt-6 min-h-12 rounded-full bg-ink px-8 text-[15px] text-bg">{t("find")}</button></> : (
          <div aria-live="polite" className="mt-6 animate-[hov-fade-in_.8s_2.6s_both]">
            <dl className="max-w-md divide-y divide-hairline border-y border-hairline text-[16px]">{([["colour", colours[pick[0]]], ["shape", shapes[pick[1]]], ["fabric", fabrics[pick[2]]]] as const).map(([a, b], i) => <div key={a} className="flex items-center gap-4 py-3.5"><dt className="w-24 shrink-0 text-[14px] text-muted">{t(a)}</dt><dd className="flex items-center gap-3 font-display text-xl">{i === 0 && <span className="h-7 w-7 rounded-full border border-ink/15" style={{ background: COL[pick[0]] }} />}{b}</dd></div>)}</dl>
            <p className="mt-4 max-w-md text-[16px] leading-relaxed">{why[pick[0]]}</p><p className="mt-3 text-[14px] text-muted">{t(hand ? "turning" : "tomorrow")}</p>
          </div>)}
      </div>
    </div>
  );
}
