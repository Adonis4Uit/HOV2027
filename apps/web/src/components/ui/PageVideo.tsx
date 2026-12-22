"use client";
import { useState } from "react";
import { useCalmVideo } from "./useCalmVideo";

/**
 * A soft video loop laid over a page header photo (chosen per page in Admin). It fades in once it can
 * play and is skipped for visitors who prefer reduced motion or save data.
 */
export function PageVideo({ src, focus, opacity = 0.6, className }: { src: string; focus?: string; opacity?: number; className?: string }) {
  const [ready, setReady] = useState(false);
  const { on, ref } = useCalmVideo();
  if (!on) return null;
  return (
    <video
      ref={ref}
      src={src}
      autoPlay
      muted
      loop
      playsInline
      preload="metadata"
      aria-hidden
      onCanPlay={() => setTimeout(() => setReady(true), 300)}
      style={{ objectPosition: focus, opacity: ready ? opacity : 0 }}
      // Phone: a tall cover (hero + lists) used to blow the video up so much that only a thin slice showed, which read as a
      // vertical stripe. There it covers the first screen only and fades out below.
      className={`pointer-events-none absolute inset-x-0 top-0 h-full w-full object-cover transition-opacity duration-[1800ms] max-md:h-[min(100%,100svh)] max-md:[mask-image:linear-gradient(to_bottom,#000_65%,transparent)] ${className ?? ""}`}
    />
  );
}
