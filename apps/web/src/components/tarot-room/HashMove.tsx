"use client";
import { useEffect } from "react";
import { useRouter } from "@/i18n/navigation";

/** Chapters that moved to another page (25/12): old links with # still land in the right place. */
export function HashMove({ to }: { to: Record<string, string> }) {
  const router = useRouter();
  useEffect(() => { const f = () => { const p = to[window.location.hash.slice(1)]; if (p) router.replace(p); }; f(); window.addEventListener("hashchange", f); return () => window.removeEventListener("hashchange", f); }, [to, router]);
  return null;
}
