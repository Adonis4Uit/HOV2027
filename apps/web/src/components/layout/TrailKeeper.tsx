"use client";
import { useEffect } from "react";
import { usePathname } from "@/i18n/navigation";
import { useConsent } from "@/lib/consent";
import { touchTrail } from "@/lib/trail";

/** Remembers the last pages for «Continue on the computer» (C30): this browser only, with the yes to the preferences. */
export function TrailKeeper() {
  const path = usePathname(), ok = useConsent("preferences");
  useEffect(() => { if (!ok) return; const id = window.setTimeout(() => touchTrail(path, document.title), 1500); return () => window.clearTimeout(id); }, [path, ok]);
  return null;
}
