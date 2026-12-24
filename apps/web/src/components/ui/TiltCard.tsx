"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { useFeature } from "./SiteUi";
import { Tilt } from "./Tilt";

/**
 * A card that leans in 3D when you tilt the phone or move the mouse (3D idea 35, the animated postcard): the card turns
 * a little, a sheet of light slides over it and a veil of small stars sits deeper and moves the other way.
 */
export function TiltCard({ children, className, stars = true, glare = true }: { children: ReactNode; className?: string; stars?: boolean; /** Off for cut-out pictures: the sheen would show as a square. */ glare?: boolean }) {
  const on = useFeature("tiltCards");
  if (!on) return <div className={cn("relative", className)}><div className="relative h-full w-full">{children}</div></div>;
  return (
    <div className={cn("relative [perspective:900px]", className)}>
      <Tilt />
      <div className="hov-tiltcard relative h-full w-full [transform-style:preserve-3d]">
        {children}
        {stars && <span aria-hidden className="hov-tiltstars pointer-events-none absolute inset-0" />}
        {glare && <span aria-hidden className="hov-tiltglare pointer-events-none absolute inset-0 rounded-[inherit]" />}
      </div>
    </div>
  );
}
