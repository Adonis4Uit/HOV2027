"use client";
import Image, { type StaticImageData } from "next/image";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { useEffect, useRef, useState } from "react";
import { Link, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { emblemSrc } from "./SignGlyph";
import { useSiteUi } from "./SiteUi";

/**
 * The twelve emblems turning round a centre image. Hovering (or focusing) a sign stops the wheel,
 * lights the emblem, floats its name above it and reveals the sign and its archetype in the centre.
 */
export function EmblemWheel({ names, archetypes, center, hint, hintTouch, openLabel }: { names: Record<string, string>; archetypes: Record<string, string>; center: StaticImageData | string; hint: string; hintTouch?: string; openLabel?: string }) {
  const [active, setActive] = useState<Sign | null>(null);
  const [leaving, setLeaving] = useState<Sign | null>(null);
  const [touch, setTouch] = useState(false);
  // The sign tapped once; a second tap on it opens it (focus from the tap must not count as the first tap).
  const armed = useRef<Sign | null>(null);
  const lastPointer = useRef("mouse");
  const router = useRouter();
  useEffect(() => setTouch(window.matchMedia("(hover: none)").matches), []);
  // Phones: the first tap lights the sign up (name, centre), the second opens it with a short exit.
  const go = (s: Sign) => {
    setLeaving(s);
    window.setTimeout(() => router.push(`/venus/${s}`), 320);
  };
  const { emblems } = useSiteUi();
  const em = (x: Sign) => emblems?.[x] || emblemSrc(x);
  const paused = active ? "paused" : "running";
  return (
    <div className="relative mx-auto mt-14 aspect-square w-full max-w-[680px]" onMouseLeave={() => setActive(null)}>
      {/* soft gold ring that brightens with a hover */}
      <div className={cn("absolute inset-[8%] rounded-full border transition-all duration-700", active ? "border-[#C9A46A]/50 shadow-[0_0_80px_-10px_rgba(201,164,106,0.45)]" : "border-[#C9A46A]/15")} />
      <div className="hov-spin-slow absolute inset-0" style={{ animationDuration: "160s", animationPlayState: paused }}>
        {SIGNS.map((s, k) => {
          const a = (k / 12) * 360;
          const on = active === s;
          return (
            <div key={s} className="absolute top-1/2 left-1/2 h-[18%] w-[18%]" style={{ transform: `translate(-50%, -50%) rotate(${a}deg) translateY(-205%) rotate(-${a}deg)`, zIndex: on ? 5 : 1 }}>
              <div className="hov-spin-rev h-full w-full" style={{ animationDuration: "160s", animationPlayState: paused }}>
                <Link
                  href={`/venus/${s}`}
                  aria-label={names[s]}
                  data-nopage=""
                  onMouseEnter={() => !touch && setActive(s)}
                  onFocus={() => setActive(s)}
                  onBlur={() => !touch && setActive(null)}
                  onPointerDown={(e) => (lastPointer.current = e.pointerType)}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                    e.preventDefault();
                    if ((touch || lastPointer.current !== "mouse") && armed.current !== s) { armed.current = s; return setActive(s); }
                    go(s);
                  }}
                  className={cn("group relative block h-full w-full transition-transform duration-300", leaving === s && "scale-125")}
                >
                  <span className={cn("absolute inset-0 rounded-full transition-all duration-500", on ? "bg-[radial-gradient(circle,rgba(201,164,106,0.55),transparent_68%)] blur-md" : "opacity-0")} />
                  <span className={cn("relative block h-full w-full transition-all duration-500 ease-[var(--hov-ease)]", on ? "scale-[1.32] drop-shadow-[0_0_24px_rgba(232,196,120,0.75)]" : active ? "scale-90 opacity-45 saturate-50" : "")}>
                    <Image src={em(s)} alt="" fill sizes="140px" className="object-contain" />
                  </span>
                  {/* floating name */}
                  <span className={cn("pointer-events-none absolute bottom-full left-1/2 mb-3 -translate-x-1/2 whitespace-nowrap transition-all duration-500 ease-[var(--hov-ease)]", on ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0")}>
                    <span className="block rounded-full border border-[#C9A46A]/60 bg-[#0C0B0D]/85 px-4 py-1.5 font-display text-lg italic text-[#F3E3BC] shadow-[0_10px_30px_-10px_rgba(201,164,106,0.6)] backdrop-blur">
                      {names[s]}
                    </span>
                    <span className="mx-auto block h-3 w-px bg-gradient-to-b from-[#C9A46A] to-transparent" />
                  </span>
                </Link>
              </div>
            </div>
          );
        })}
      </div>
      {/* centre: image at rest, the sign when one is chosen */}
      <div className="absolute inset-[30%] flex items-center justify-center rounded-full border border-[#C9A46A]/25">
        <div className={cn("relative h-[78%] w-[78%] overflow-hidden rounded-full transition-all duration-700", active && "scale-90 opacity-0")}>
          <Image src={center} alt="" fill sizes="220px" className="object-cover opacity-85" />
        </div>
        <div className={cn("pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center transition-all duration-700", active ? "opacity-100" : "opacity-0")}>
          {active && (
            <>
              <span key={active} className="hov-swap relative h-[34%] w-[34%]">
                <Image src={em(active)} alt="" fill sizes="120px" className="object-contain drop-shadow-[0_0_20px_rgba(232,196,120,0.6)]" />
              </span>
              <span key={`${active}-n`} className="hov-swap mt-2 font-display text-[clamp(1.6rem,3.4vw,2.6rem)] leading-none italic text-[#E7C98E]">{names[active]}</span>
              <span key={`${active}-a`} className="hov-swap mt-2 max-w-[80%] text-[10px] tracking-[0.24em] text-[#EDE6DA]/70 uppercase [animation-delay:120ms]">{archetypes[active]}</span>
              {touch && (
                <button type="button" onClick={() => go(active)} className="pointer-events-auto mt-3 inline-flex h-8 items-center gap-2 rounded-full bg-[#C9A46A] px-4 text-[10px] tracking-[0.22em] text-[#0C0B0D] uppercase">
                  {leaving ? <span className="h-3 w-3 animate-spin rounded-full border border-[#0C0B0D] border-t-transparent" /> : null}
                  {openLabel ?? "Open"} →
                </button>
              )}
            </>
          )}
        </div>
      </div>
      <p className={cn("pointer-events-none absolute inset-x-0 -bottom-8 text-center font-mono text-[10px] tracking-[0.24em] text-[#EDE6DA]/40 uppercase transition-opacity", active && "opacity-0")}>{touch && hintTouch ? hintTouch : hint}</p>
    </div>
  );
}
