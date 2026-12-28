"use client";
/** What is behind the cards of the live table (N93): velvet, three short films, and three lights drawn by the page. Always dark in the middle, where the cards are; still when the device asks for less movement or saves data. */
import { useEffect, useRef, useState } from "react";
import { Cloth } from "@/components/tarot-room/RoomTable";
import { FILMS, type LiveCfg, type SceneId, sceneOf } from "@/lib/live-cfg";
import { cn } from "@/lib/cn";

const KEY = "hov.live.scene";
export type MyScene = { id: SceneId; move: boolean; /** The two notes of a notice (N100). */ sound?: boolean };
/** The background of this person: her own choice when the administration lets people choose, otherwise the one of the house style. */
export function useScene(cfg: LiveCfg): [MyScene, (x: MyScene) => void] {
  const own = cfg.offer.length > 1, [m, setM] = useState<MyScene>({ id: cfg.scene, move: cfg.move, sound: true });
  useEffect(() => { if (!own) return; try { const x = JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<MyScene> | null, id = sceneOf(x?.id); if (id && cfg.offer.includes(id)) setM({ id, move: x?.move !== false && cfg.move, sound: x?.sound !== false }); } catch { /* storage closed */ } }, [own, cfg]);
  return [m, (x) => { setM(x); try { localStorage.setItem(KEY, JSON.stringify(x)); } catch { /* storage closed */ } }];
}
/** Less movement asked for, or data saving. */
export function useCalm() {
  const [calm, setCalm] = useState(true);
  useEffect(() => { const q = matchMedia("(prefers-reduced-motion: reduce)"), f = () => setCalm(q.matches || (navigator as { connection?: { saveData?: boolean } }).connection?.saveData === true); f(); q.addEventListener("change", f); return () => q.removeEventListener("change", f); }, []);
  return calm;
}
const PLACE: Partial<Record<SceneId, string>> = { candles: "object-center max-sm:object-[3%_50%]", incense: "object-[34%_50%]", moon: "object-top" };

export function Scene({ id, level = 75, move = true, className }: { id: SceneId; level?: number; move?: boolean; className?: string }) {
  const calm = useCalm(), alive = move && !calm, film = FILMS.includes(id), v = useRef<HTMLVideoElement>(null), [on, setOn] = useState(false);
  useEffect(() => { setOn(false); }, [id]);
  // The film rests while the page is hidden.
  useEffect(() => { if (!film || !alive) return; const f = () => { const x = v.current; if (!x) return; if (document.visibilityState === "visible") void x.play().catch(() => {}); else x.pause(); }; f(); document.addEventListener("visibilitychange", f); return () => document.removeEventListener("visibilitychange", f); }, [film, alive, id]);
  if (id === "velvet") return <div aria-hidden className={cn("absolute inset-0", !alive && "[&_*]:!animate-none", className)}><Cloth /></div>;
  const k = level / 100;
  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-0 overflow-hidden bg-[#0f0812]", className)}>
      <div className="absolute inset-0 bg-[radial-gradient(95%_80%_at_50%_45%,#3f1531_0%,#241020_48%,#0f0812_88%)]" style={{ opacity: film ? 0.6 : 1 }} />
      {film && <div key={id} className="hov-scene-in absolute inset-0" style={{ opacity: 0.25 + 0.75 * k }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/gen/live/${id}.jpg`} alt="" className={cn("absolute inset-0 h-full w-full object-cover", PLACE[id])} />
        {alive && <video ref={v} src={`/gen/live/${id}.mp4`} autoPlay muted loop playsInline preload="auto" onPlaying={() => setOn(true)} className={cn("absolute inset-0 h-full w-full object-cover transition-opacity duration-[1600ms]", PLACE[id], on ? "opacity-100" : "opacity-0")} />}
      </div>}
      {id === "stars" && <div className="hov-scene-in absolute inset-0" style={{ opacity: 0.3 + 0.7 * k }}><i className={cn("hov-star-a", !alive && "!animate-none")} /><i className={cn("hov-star-b", !alive && "!animate-none")} /><i className={cn("hov-star-c", !alive && "!animate-none")} /></div>}
      {id === "mist" && <div className="hov-scene-in absolute inset-0" style={{ opacity: 0.3 + 0.7 * k }}><i className={cn("hov-mist-a", !alive && "!animate-none")} /><i className={cn("hov-mist-b", !alive && "!animate-none")} /></div>}
      {id === "glow" && <div className="hov-scene-in absolute inset-0" style={{ opacity: 0.3 + 0.7 * k }}><i className={cn("hov-beam", !alive && "!animate-none")} /><i className="hov-beam-pool" /></div>}
      <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(15,8,18,.45),transparent_26%,transparent_62%,rgba(15,8,18,.72))]" />
    </div>
  );
}
