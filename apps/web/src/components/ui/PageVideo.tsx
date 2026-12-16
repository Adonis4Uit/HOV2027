"use client";
import { useEffect, useState } from "react";

/**
 * A soft video loop laid over a page header photo (chosen per page in Admin). It fades in once it can
 * play and is skipped for visitors who prefer reduced motion or save data.
 */
export function PageVideo({ src, focus, opacity = 0.6, className }: { src: string; focus?: string; opacity?: number; className?: string }) {
  const [ready, setReady] = useState(false);
  const [allowed, setAllowed] = useState(false);
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    setAllowed(!reduce && !saveData);
  }, []);
  if (!allowed) return null;
  return (
    <video
      src={src}
      autoPlay
      muted
      loop
      playsInline
      preload="metadata"
      aria-hidden
      onCanPlay={() => setTimeout(() => setReady(true), 300)}
      style={{ objectPosition: focus, opacity: ready ? opacity : 0 }}
      className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-[1800ms] ${className ?? ""}`}
    />
  );
}
