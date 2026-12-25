"use client";
import { useEffect, useRef } from "react";
import { usePathname } from "@/i18n/navigation";
import { useFeature } from "@/components/ui/SiteUi";
import { useConsent } from "@/lib/consent";
import { noteSource } from "@/lib/source";
import { supabaseBrowser } from "@/lib/supabase/client";

/**
 * Counts page views for the house's own statistics: no identifier, nothing about the person, and only after
 * the visitor said yes to «Statistics» in the cookie banner (Polish law counts even first-party analytics).
 * The server keeps only daily totals per page, source, device and language (see track_hit).
 */
export function Tracker({ locale }: { locale: string }) {
  const path = usePathname();
  const last = useRef("");
  const ok = useConsent("analytics"), from = useFeature("saleSource");
  useEffect(() => {
    if (!ok) return;
    if (navigator.webdriver || /bot|crawl|spider|preview|lighthouse/i.test(navigator.userAgent)) return;
    if (navigator.doNotTrack === "1") return;
    const full = `/${locale}${path === "/" ? "" : path}`;
    if (last.current === full) return;
    const first = !last.current;
    if (first && from) noteSource(full);
    let isNew = false;
    try {
      const day = new Date().toISOString().slice(0, 10);
      if (sessionStorage.getItem("hov.seen") !== day && localStorage.getItem("hov.seen") !== day) {
        isNew = true;
        localStorage.setItem("hov.seen", day);
      }
      sessionStorage.setItem("hov.seen", day);
    } catch {}
    const standalone = matchMedia("(display-mode: standalone)").matches;
    const w = Math.min(screen.width, screen.height);
    const dev = standalone ? "app" : w < 600 ? "phone" : w < 1024 && navigator.maxTouchPoints > 0 ? "tablet" : "desktop";
    const ref = first ? document.referrer : "";
    const t = setTimeout(() => {
      last.current = full;
      // A Supabase query is lazy: it is sent only when awaited or then-ed.
      supabaseBrowser().rpc("track_hit", { p_path: full, p_ref: ref, p_dev: dev, p_lang: locale, p_new: isNew }).then(() => {}, () => {});
    }, 1200);
    return () => clearTimeout(t);
  }, [path, locale, ok, from]);
  return null;
}
