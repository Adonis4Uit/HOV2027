"use client";

import { useEffect, useState, type ReactNode } from "react";

/**
 * The report's little theatre (3D idea 40): the first time a ready report is opened on this device, two velvet curtains
 * open in 3D and show the cover. Shown once per report (localStorage hov_curtain_<id>); never with «reduce motion».
 */
export function Curtain({ id, on = true, children }: { id: string; on?: boolean; children: ReactNode }) {
  const [phase, setPhase] = useState<"none" | "shut" | "open">("none");
  useEffect(() => {
    if (!on || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const k = `hov_curtain_${id}`;
    try { if (localStorage.getItem(k)) return; localStorage.setItem(k, "1"); } catch { return; }
    setPhase("shut");
    const a = window.setTimeout(() => setPhase("open"), 450);
    const b = window.setTimeout(() => setPhase("none"), 2600);
    return () => { window.clearTimeout(a); window.clearTimeout(b); };
  }, [id, on]);
  return (
    <div className="relative">
      {children}
      {phase !== "none" && (
        <div aria-hidden className="pointer-events-none absolute -inset-2 z-10 overflow-hidden rounded-2xl [perspective:1200px]">
          <span className={`hov-sipario hov-sipario-l ${phase === "open" ? "is-open" : ""}`} />
          <span className={`hov-sipario hov-sipario-r ${phase === "open" ? "is-open" : ""}`} />
          <span className={`hov-sipario-top ${phase === "open" ? "is-open" : ""}`} />
        </div>
      )}
    </div>
  );
}
