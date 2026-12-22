"use client";
import { useState } from "react";

/** A block of text ready to be copied (press page). */
export function CopyText({ text, labels }: { text: string; labels: { copy: string; done: string } }) {
  const [ok, setOk] = useState(false);
  return (
    <div className="rounded-2xl border border-hairline p-5 md:p-7">
      <p className="text-[17px] leading-relaxed whitespace-pre-line">{text}</p>
      <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(text); setOk(true); window.setTimeout(() => setOk(false), 1800); } catch { /* not allowed */ } }} className="mt-5 min-h-12 rounded-full border border-ink px-6 text-[15px] hover:bg-ink hover:text-bg">{ok ? labels.done : labels.copy}</button>
    </div>
  );
}
