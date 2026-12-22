"use client";
// 3D idea 47 (22/12): a small game to learn which signs a planet rules. Pick a planet and put it on one of its signs: tap and tap, or
// drag. The board leans like a table; a right move raises the square.
import { useRef, useState } from "react";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";

export type Pawn = { slug: string; name: string; glyph: string; colour: string; homes: Sign[] };
type Labels = { title: string; lead: string; pick: string; put: string; wrong: string; right: string; done: string; again: string; moves: string };

export function PlanetBoard({ pawns, signs, labels: t }: { pawns: Pawn[]; signs: Record<string, string>; labels: Labels }) {
  const [sel, setSel] = useState<string | null>(null);
  const [home, setHome] = useState<Partial<Record<Sign, string>>>({});
  const [bad, setBad] = useState<Sign | null>(null);
  const [say, setSay] = useState("");
  const [moves, setMoves] = useState(0);
  const [drag, setDrag] = useState<{ slug: string; x: number; y: number } | null>(null);
  const start = useRef<[number, number] | null>(null);
  // Every one of the twelve signs has one ruler: the game ends when they are all taken.
  const done = SIGNS.every((s) => home[s]);
  const left = (p: Pawn) => p.homes.filter((h) => !home[h]).length;
  const place = (slug: string | null, s: Sign) => {
    const p = pawns.find((x) => x.slug === slug);
    if (!p || home[s]) return;
    setMoves((m) => m + 1);
    if (p.homes.includes(s)) { setHome((h) => ({ ...h, [s]: p.slug })); setSay(t.right.replace("{planet}", p.name).replace("{sign}", signs[s] ?? s)); setSel(left(p) > 1 ? p.slug : null); }
    else { setBad(s); setSay(t.wrong.replace("{planet}", p.name).replace("{sign}", signs[s] ?? s)); window.setTimeout(() => setBad(null), 600); }
  };
  const reset = () => { setHome({}); setSel(null); setSay(""); setMoves(0); };
  return (
    <div className="overflow-hidden rounded-[28px] bg-[radial-gradient(90%_80%_at_50%_0%,#26203F,#0A0812)] p-5 text-[#EDE6DA] md:p-10">
      <h2 className="font-display text-[clamp(1.9rem,4vw,3.2rem)] leading-[1]">{t.title}</h2>
      <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-white/75">{t.lead}</p>
      <div className="mt-6 flex flex-wrap gap-2">
        {pawns.map((p) => (
          <button
            key={p.slug} type="button" disabled={!left(p)} aria-pressed={sel === p.slug} onClick={() => setSel(p.slug)}
            onPointerDown={(e) => { start.current = [e.clientX, e.clientY]; if (left(p)) { setSel(p.slug); if (e.pointerType === "mouse") e.currentTarget.setPointerCapture(e.pointerId); } }}
            onPointerMove={(e) => { if (e.pointerType !== "mouse" || !start.current || !left(p)) return; if (drag || Math.hypot(e.clientX - start.current[0], e.clientY - start.current[1]) > 8) setDrag({ slug: p.slug, x: e.clientX, y: e.clientY }); }}
            onPointerUp={(e) => { start.current = null; if (!drag) return; setDrag(null); const s = document.elementsFromPoint(e.clientX, e.clientY).map((n) => (n as HTMLElement).dataset?.sign).find(Boolean) as Sign | undefined; if (s) place(p.slug, s); }}
            onPointerCancel={() => { start.current = null; setDrag(null); }}
            className={cn("flex min-h-12 items-center gap-2 rounded-full border py-1.5 pr-4 pl-1.5 text-[14px] transition disabled:opacity-30", sel === p.slug ? "border-[#E3C27E] bg-white/10" : "border-white/20 hover:border-[#C9A46A]")}
          >
            <span className="grid h-9 w-9 place-items-center rounded-full text-lg text-[#120C14]" style={{ background: `radial-gradient(circle at 35% 30%, #fff, ${p.colour} 55%)` }}>{p.glyph}{"\uFE0E"}</span>{p.name}
          </button>
        ))}
      </div>
      <div className="mt-5 [perspective:1100px]">
        <div className="mx-auto grid max-w-[760px] origin-bottom grid-cols-3 gap-2.5 [transform-style:preserve-3d] [transform:rotateX(26deg)] sm:grid-cols-4 md:gap-3">
          {SIGNS.map((s, i) => {
            const p = pawns.find((x) => x.slug === home[s]);
            return (
              <button
                key={s} type="button" data-sign={s} aria-label={p ? `${signs[s]}: ${p.name}` : signs[s]} onClick={() => (sel ? place(sel, s) : setSay(t.pick))}
                className={cn("relative flex h-[84px] flex-col items-center justify-center rounded-xl border text-[13px] transition-transform duration-500 md:h-[104px]", p ? "border-[#E3C27E]" : "border-white/15 hover:border-white/50", bad === s && "motion-safe:animate-[hovShake_.5s] border-[#E0613F]", i % 2 ? "bg-[#2E2748]" : "bg-[#1C1730]")}
                style={{ boxShadow: "0 8px 0 rgba(0,0,0,.45)", transform: p ? "translateZ(26px)" : undefined, background: p ? `linear-gradient(140deg, ${p.colour}66, #1C1730)` : undefined }}
              >
                {p ? <span className="grid h-10 w-10 place-items-center rounded-full text-xl text-[#120C14] shadow-[0_6px_14px_rgba(0,0,0,.5)]" style={{ background: `radial-gradient(circle at 35% 30%, #fff, ${p.colour} 55%)` }}>{p.glyph}{"\uFE0E"}</span> : <Icon name={ZODIAC_ICONS[s]} className="h-8 w-8 text-[#C9A46A]" />}
                <span className="pointer-events-none mt-1">{signs[s]}</span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <p aria-live="polite" className="min-h-[3em] flex-1 basis-64 text-[15px] leading-relaxed">{done ? t.done.replace("{n}", String(moves)) : say || (sel ? t.put : t.pick)}</p>
        <button type="button" onClick={reset} className="min-h-11 rounded-full border border-white/25 px-5 text-[14px] hover:border-[#C9A46A]">{t.again}</button>
      </div>
      {drag && <span aria-hidden className="pointer-events-none fixed z-50 h-10 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ left: drag.x, top: drag.y, background: `radial-gradient(circle at 35% 30%, #fff, ${pawns.find((p) => p.slug === drag.slug)!.colour} 55%)` }} />}
    </div>
  );
}
