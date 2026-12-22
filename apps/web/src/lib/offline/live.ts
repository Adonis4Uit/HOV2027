"use client";
import { useEffect, useRef, useState } from "react";

type Sky = typeof import("@/lib/sky");
const OLD = 2 * 3_600_000;
/**
 * The sky of a page that may have been kept for days: when what the server wrote is more than two hours old, it is
 * calculated again on the phone (the same formulas, no network needed).
 */
export function useLiveSky<T>(server: T, at: string | undefined, calc: (sky: Sky, now: Date) => T): T {
  const [v, setV] = useState<T | null>(null);
  const f = useRef(calc);
  f.current = calc;
  useEffect(() => {
    let live = true;
    let made = at ? Date.parse(at) : Date.now();
    const go = () => {
      if (Date.now() - made < OLD) return;
      made = Date.now();
      void import("@/lib/sky").then((m) => { if (live) setV(f.current(m, new Date())); }).catch(() => undefined);
    };
    go();
    // An app left open overnight.
    const back = () => { if (document.visibilityState === "visible") go(); };
    document.addEventListener("visibilitychange", back);
    return () => { live = false; document.removeEventListener("visibilitychange", back); };
  }, [at]);
  return v ?? server;
}
