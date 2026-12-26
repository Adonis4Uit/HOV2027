"use client";
// The door of «Correct on the page» (F12): nothing for visitors; for an administrator who switched it on, the tools are loaded. Kept only while the window is open.
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { shellOf } from "@/lib/shells";

const LiveEditor = dynamic(() => import("./LiveEditor").then((m) => m.LiveEditor), { ssr: false });
export const EDIT_KEY = "hov.edit";
/** Switches it on in this window (the button of the account menu, the dashboard). */
export function startEditing() { try { sessionStorage.setItem(EDIT_KEY, "1"); } catch { /* storage blocked */ } window.dispatchEvent(new Event("hov:edit")); }
export function EditHere() {
  const path = usePathname(), [on, setOn] = useState(false), here = ["site", "app"].includes(shellOf(path));
  useEffect(() => {
    const read = () => { try { const q = new URLSearchParams(location.search); if (q.get("correct") === "1") { sessionStorage.setItem(EDIT_KEY, "1"); q.delete("correct"); history.replaceState(history.state, "", location.pathname + (q.size ? `?${q}` : "") + location.hash); } setOn(sessionStorage.getItem(EDIT_KEY) === "1"); } catch { /* storage blocked */ } };
    read(); window.addEventListener("hov:edit", read); return () => window.removeEventListener("hov:edit", read);
  }, [path]);
  return on && here ? <LiveEditor onClose={() => { try { sessionStorage.removeItem(EDIT_KEY); } catch { /* storage blocked */ } setOn(false); }} /> : null;
}
