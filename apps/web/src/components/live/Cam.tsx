"use client";
/**
 * N100 (28/12/2026): the two cameras at the live table. On a phone a low strip under the header (nothing of the reading is covered), on a wide screen a small square that is moved with the hand.
 * It never opens by itself: each person opens only her own camera.
 */
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { StaffFace } from "@/components/team/Staff";
import { cn } from "@/lib/cn";
import type { useVoice } from "@/lib/live-voice";
import type { Other } from "./LiveNews";

export const CamIcon = ({ off, className = "h-5 w-5" }: { off?: boolean; className?: string }) => <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><rect x="2.500" y="6" width="13" height="12" rx="3" /><path d="M15.500 11l5.500-3.200v8.400L15.500 13" />{off && <path d="M3.500 3.500l17 17" />}</svg>;
export const MicIcon = ({ off, className = "h-5 w-5" }: { off?: boolean; className?: string }) => <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3" />{off && <path d="M4 4l16 16" />}</svg>;
const Turn = () => <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 12a8 8 0 0 1 13.700-5.600L20 8.500M20 4v4.500h-4.500M20 12a8 8 0 0 1-13.700 5.600L4 15.500M4 20v-4.500h4.500" /></svg>;

function Film({ s, mirror, label, className }: { s: MediaStream; mirror?: boolean; label: string; className?: string }) {
  const v = useRef<HTMLVideoElement>(null);
  useEffect(() => { const x = v.current; if (!x) return; if (x.srcObject !== s) x.srcObject = s; void x.play().catch(() => undefined); }, [s]);
  return <video ref={v} autoPlay playsInline muted aria-label={label} className={cn("h-full w-full bg-[#241020] object-cover", mirror && "-scale-x-100", className)} />;
}

const POS = "hov.live.cam";
export function Cam({ voice, other }: { voice: ReturnType<typeof useVoice>; other: Other }) {
  const t = useTranslations("LiveTable"), { near, far, mute, hush, many, mirror, light, dark } = voice, [wide, setWide] = useState(false), [size, setSize] = useState<"s" | "l" | "min">("s"), [pos, setPos] = useState<{ x: number; y: number } | null>(null), box = useRef<HTMLDivElement>(null), hold = useRef<{ x: number; y: number; l: number; t: number } | null>(null);
  useEffect(() => { const q = matchMedia("(min-width:1024px)"), f = () => setWide(q.matches); f(); q.addEventListener("change", f); return () => q.removeEventListener("change", f); }, []);
  const clamp = useCallback((x: number, y: number) => { const b = box.current, w = b?.offsetWidth ?? 240, h = b?.offsetHeight ?? 200; return { x: Math.max(12, Math.min(innerWidth - w - 12, x)), y: Math.max(76, Math.min(innerHeight - h - 12, y)) }; }, []);
  useEffect(() => { try { const x = JSON.parse(localStorage.getItem(POS) ?? "null") as { x: number; y: number } | null; if (x && Number.isFinite(x.x) && Number.isFinite(x.y)) setPos(clamp(x.x, x.y)); } catch { /* storage closed */ } }, [clamp]);
  useEffect(() => { const f = () => setPos((p) => (p ? clamp(p.x, p.y) : p)); f(); window.addEventListener("resize", f); return () => window.removeEventListener("resize", f); }, [clamp, size]);
  // The first time: in the empty corner of the table, beside the panel, where neither the card nor its name is.
  const seen = !!(near || far); useEffect(() => { if (!seen || !wide || pos) return; const e = document.querySelector<HTMLElement>("[data-table-area]")?.getBoundingClientRect(); setPos(e ? clamp(e.right - 208 - 18, e.top + 14) : clamp(20, 128)); }, [seen, wide, pos, clamp]);
  if (!near && !far) return null;
  const btn = "grid h-11 w-11 shrink-0 place-items-center rounded-full bg-black/55 text-white hover:bg-black/80", tools = (<>
    <button type="button" onClick={hush} aria-pressed={mute} aria-label={t(mute ? "v.unmute" : "v.mute")} title={t(mute ? "v.unmute" : "v.mute")} className={cn(btn, mute && "bg-[#B3324F] hover:bg-[#B3324F]")}><MicIcon off={mute} /></button>
    <button type="button" onClick={() => (near ? dark() : void light())} aria-label={t(near ? "cam.off" : "cam.on")} title={t(near ? "cam.off" : "cam.on")} className={btn}><CamIcon off={!near} /></button>
    {near && many && <button type="button" onClick={() => void light(true)} aria-label={t("cam.turn")} title={t("cam.turn")} className={btn}><Turn /></button>}
  </>), face = <span className="grid h-full w-full place-items-center bg-[#2a1423]"><StaffFace c={{ name: other.name, photo: other.photo ?? null }} className="h-[46%] w-auto aspect-square" /></span>;
  if (!wide) return (
    <div data-cam className={cn("relative z-20 flex shrink-0 items-stretch gap-2 border-y border-white/12 bg-black/35 px-3 py-2 transition-[height]", size === "l" ? "h-[34dvh]" : "h-[92px]")}>
      <button type="button" onClick={() => setSize(size === "l" ? "s" : "l")} aria-label={t(size === "l" ? "cam.small" : "cam.large")} className={cn("relative overflow-hidden rounded-[14px] ring-1 ring-white/25", size === "l" ? "min-w-0 flex-1" : "aspect-[4/3] h-full")}>{far ? <Film s={far} label={other.name} /> : face}<span className="absolute right-1 bottom-1 grid h-6 w-6 place-items-center rounded-full bg-black/55"><Icon name="expand" className="h-3.5 w-3.5" /></span></button>
      {near && <span className={cn("overflow-hidden rounded-[14px] ring-1 ring-white/25", size === "l" ? "w-[30%] shrink-0 self-end h-[45%]" : "aspect-[3/4] h-full")}><Film s={near} mirror={mirror} label={t("cam.me")} /></span>}
      <span className={cn("ml-auto flex shrink-0 items-center justify-center gap-1.5 [&>button:not([aria-pressed=true])]:bg-white/14", size === "l" && "flex-col")}>{tools}</span>
    </div>
  );
  const down = (e: React.PointerEvent) => { if ((e.target as HTMLElement).closest("button")) return; const r = box.current!.getBoundingClientRect(); hold.current = { x: e.clientX, y: e.clientY, l: r.left, t: r.top }; e.currentTarget.setPointerCapture(e.pointerId); }, move = (e: React.PointerEvent) => { const h = hold.current; if (h) setPos(clamp(h.l + e.clientX - h.x, h.t + e.clientY - h.y)); }, up = () => { if (!hold.current) return; hold.current = null; try { if (pos) localStorage.setItem(POS, JSON.stringify(pos)); } catch { /* storage closed */ } };
  return (
    <div ref={box} data-cam onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} style={pos ? { left: pos.x, top: pos.y } : { left: 20, top: 128 }} className={cn("group fixed z-[35] cursor-grab touch-none overflow-hidden rounded-[22px] bg-[#1d0e19] shadow-[0_24px_60px_rgba(0,0,0,.6)] ring-1 ring-[#E8C27A]/55 active:cursor-grabbing", size === "min" ? "w-[108px]" : size === "l" ? "w-[380px]" : "w-[208px]")}>
      <div className={cn("relative", size === "min" ? "aspect-square" : "aspect-[4/3]")}>{far ? <Film s={far} label={other.name} /> : near && size !== "min" ? <Film s={near} mirror={mirror} label={t("cam.me")} /> : face}
        {far && near && size !== "min" && <span className="absolute right-2 bottom-2 w-[30%] overflow-hidden rounded-[10px] ring-1 ring-white/60 aspect-[3/4]"><Film s={near} mirror={mirror} label={t("cam.me")} /></span>}
        <span className="absolute top-1.5 right-1.5 flex gap-1"><button type="button" onClick={() => setSize(size === "min" ? "s" : "min")} aria-label={t(size === "min" ? "cam.large" : "cam.small")} title={t(size === "min" ? "cam.large" : "cam.small")} className={cn(btn, "h-9 w-9 text-[20px] leading-none")}>{size === "min" ? <Icon name="plus" className="h-4 w-4" /> : <span aria-hidden>–</span>}</button>{size !== "min" && <button type="button" onClick={() => setSize(size === "l" ? "s" : "l")} aria-label={t(size === "l" ? "cam.small" : "cam.large")} title={t(size === "l" ? "cam.small" : "cam.large")} className={cn(btn, "h-9 w-9")}><Icon name="expand" className="h-4 w-4" /></button>}</span></div>
      {size !== "min" && <div className="flex items-center gap-1.5 px-2.5 py-2"><span className="min-w-0 flex-1 truncate pl-1 text-[15px]">{far ? other.name : t("cam.onlyMe")}</span>{tools}</div>}
    </div>
  );
}
