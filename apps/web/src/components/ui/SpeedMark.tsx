"use client";
// H59 (switch «speedWatch», only with the consent to statistics): how long this page took to open, measured by the browser itself. Only the address of the page and a few numbers leave: no name, no device id, nothing kept here.
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { useFeature } from "@/components/ui/SiteUi";
import { hasConsent } from "@/lib/consent";
import { supabaseBrowser } from "@/lib/supabase/client";

type Lcp = PerformanceEntry & { element?: Element; url?: string };
type Shift = PerformanceEntry & { value: number; hadRecentInput: boolean };
/** Only the first page of a visit is measured: the ones after it do not load from zero. */
let done = false;
/** Pieces and articles are kept under their own address; private rooms are never named. */
const pathOf = (p: string) => p.replace(/^\/(pl|en|it)(?=\/|$)/, "").replace(/\/[0-9a-f-]{20,}(?=\/|$)/gi, "/…") || "/";
export function SpeedMark() {
  const on = useFeature("speedWatch"), path = usePathname();
  useEffect(() => {
    if (!on || done || typeof PerformanceObserver === "undefined") return; done = true;
    const here = pathOf(path); if (/^\/(admin|desk|account|login|join|checkout)/.test(here) || document.visibilityState === "hidden") return;
    let lcp = 0, what = "other", cls = 0, inp = 0; const eyes: PerformanceObserver[] = [];
    const see = (type: string, f: (l: PerformanceEntry[]) => void, more: object = {}) => { try { const o = new PerformanceObserver((l) => f(l.getEntries())); o.observe({ type, buffered: true, ...more } as PerformanceObserverInit); eyes.push(o); } catch { /* this browser does not measure it */ } };
    see("largest-contentful-paint", (l) => { const e = l.at(-1) as Lcp | undefined; if (e) { lcp = e.startTime; const t = e.element?.tagName; what = t === "VIDEO" ? "video" : t === "IMG" || t === "image" || e.url ? "image" : "text"; } });
    see("layout-shift", (l) => { for (const e of l as Shift[]) if (!e.hadRecentInput) cls += e.value; });
    see("event", (l) => { for (const e of l) inp = Math.max(inp, e.duration); }, { durationThreshold: 40 });
    const send = () => {
      if (!lcp || document.visibilityState !== "hidden" || !hasConsent("analytics")) return; removeEventListener("visibilitychange", send, true); for (const o of eyes) o.disconnect();
      const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined, kb = (performance.getEntriesByType("resource") as PerformanceResourceTiming[]).reduce((n, r) => n + (r.transferSize || 0), nav?.transferSize ?? 0) / 1024;
      void supabaseBrowser().rpc("speed_mark" as never, { p: { path: here, dev: matchMedia("(pointer: coarse) and (max-width: 900px)").matches ? "phone" : "desktop", lcp: Math.round(lcp), ttfb: Math.round(nav?.responseStart ?? 0), inp: Math.round(inp), cls: Number(cls.toFixed(3)), kb: Math.round(kb), what } } as never).then(() => undefined, () => undefined);
    };
    addEventListener("visibilitychange", send, true);
    return () => { /* the numbers belong to the first page: they are sent when the tab is left, wherever she is by then */ };
  }, [on, path]);
  return null;
}
