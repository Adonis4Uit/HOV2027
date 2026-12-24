"use client";
import { useEffect } from "react";
import { usePathname } from "@/i18n/navigation";
import { useConsent } from "@/lib/consent";
import { touchVisit } from "@/lib/visit";

/** Remembers, in this browser and only with the yes to the preferences, when the last visit ended («What has changed» in the Home). */
export function VisitKeeper() {
  const path = usePathname(), ok = useConsent("preferences");
  useEffect(() => { if (ok) touchVisit(); }, [path, ok]);
  return null;
}
