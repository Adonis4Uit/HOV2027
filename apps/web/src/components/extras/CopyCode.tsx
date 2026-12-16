"use client";
import { useState } from "react";
import { Icon } from "@/components/icons/Icon";

/** A discount code you can copy with one tap. */
export function CopyCode({ code }: { code: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(code).catch(() => undefined);
        try { localStorage.setItem("hov.code", code); } catch { /* storage blocked */ }
        setOk(true);
        setTimeout(() => setOk(false), 1600);
      }}
      className="inline-flex h-12 items-center gap-3 rounded-full border-2 border-dashed border-gold px-6 font-mono text-lg tracking-[0.15em]"
    >
      {code} <Icon name={ok ? "check" : "plus"} className="h-4 w-4 text-gold" />
    </button>
  );
}
