"use client";
import { useEffect } from "react";
import { track } from "@/lib/track";

/**
 * Home A/B test: counts one view per session for the version shown, and the clicks that matter
 * (a piece, the shop, a reading, the calculator) so Admin › Extras can compare A and B.
 */
export function AbBeacon({ v }: { v: "a" | "b" }) {
  useEffect(() => {
    try {
      if (sessionStorage.getItem("hov.ab.seen") !== v) { sessionStorage.setItem("hov.ab.seen", v); track(`ab:${v}:view`); }
    } catch { track(`ab:${v}:view`); }
    const click = (e: MouseEvent) => {
      const a = (e.target as HTMLElement | null)?.closest?.("a");
      const href = a?.getAttribute("href") ?? "";
      const kind = /\/shop\/[^/?#]+/.test(href) ? "piece" : /\/shop(\/|$|\?)/.test(href) ? "shop" : /\/readings/.test(href) ? "reading" : /\/calculator|\/venus/.test(href) ? "venus" : "";
      if (kind) track(`ab:${v}:${kind}`);
    };
    document.addEventListener("click", click, true);
    return () => document.removeEventListener("click", click, true);
  }, [v]);
  return null;
}
