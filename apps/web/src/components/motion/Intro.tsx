"use client";
import { useEffect, useState } from "react";
import { Mark } from "@/components/brand/Logo";

/** First visit of a session: the mini logo rises on Nocturne, then the curtain lifts (about 2 s). */
export function Intro() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    try {
      if (sessionStorage.getItem("hov-intro")) return;
      sessionStorage.setItem("hov-intro", "1");
    } catch {
      return;
    }
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setShow(true);
    const t = setTimeout(() => setShow(false), 2400);
    return () => clearTimeout(t);
  }, []);
  if (!show) return null;
  return (
    <div className="hov-intro" aria-hidden>
      <Mark className="hov-intro__mark h-28 w-28 text-[#C9A46A]" />
    </div>
  );
}
