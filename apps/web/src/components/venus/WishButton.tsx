"use client";
import { useState } from "react";
import { GOLD_BTN } from "@/components/cycles/kit";
import { Icon } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";

/** Sends the wishes with the phone's share sheet, or copies them. */
export function WishButton({ text, label, done }: { text: string; label: string; done: string }) {
  const [ok, setOk] = useState(false);
  const send = async () => {
    const url = location.origin + location.pathname;
    try { if (navigator.share && matchMedia("(pointer: coarse)").matches) return void (await navigator.share({ text, url })); await navigator.clipboard.writeText(`${text} ${url}`); setOk(true); window.setTimeout(() => setOk(false), 2200); } catch { /* closed by the visitor */ }
  };
  return <button type="button" onClick={send} className={cn(GOLD_BTN, "mt-7")}><Icon name={ok ? "check" : "heart"} className="h-4.5 w-4.5" /><span aria-live="polite">{ok ? done : label}</span></button>;
}
