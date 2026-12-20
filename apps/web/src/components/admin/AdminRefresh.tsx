"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** After a setting is saved (lib/save-setting.ts), refresh the server data of the page softly. */
export function AdminRefresh() {
  const router = useRouter();
  useEffect(() => {
    let t = 0;
    const on = () => { window.clearTimeout(t); t = window.setTimeout(() => router.refresh(), 300); };
    window.addEventListener("hov:refresh", on);
    return () => { window.removeEventListener("hov:refresh", on); window.clearTimeout(t); };
  }, [router]);
  return null;
}
