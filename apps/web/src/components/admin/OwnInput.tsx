"use client";
import { useState } from "react";
import { cn } from "@/lib/cn";
import { inputClass, textareaClass } from "./ui";

/**
 * A text that can be changed over the original (owner's rule, 25/12/2026): the present words are already in the field, ready to be
 * corrected. What is kept stays "" while the field says the original; a field left empty goes back to it.
 */
export function OwnInput({ value, base = "", onChange, long, rows = 3, maxLength, label, className, onFocus }: { value?: string; base?: string; onChange: (v: string) => void; long?: boolean; rows?: number; maxLength?: number; label?: string; className?: string; onFocus?: () => void }) {
  const [clear, setClear] = useState(false), own = !!value && value !== base;
  const p = {
    value: value || (clear ? "" : base), maxLength, "aria-label": label, onFocus,
    onChange: (e: { target: { value: string } }) => { const x = e.target.value; setClear(!x); onChange(x === base ? "" : x); },
    onBlur: (e: { target: { value: string } }) => { setClear(false); if (value && !e.target.value.trim()) onChange(""); },
    className: cn(long ? textareaClass : inputClass, className, own && "!border-[#C6A15B]"),
  };
  return long ? <textarea rows={rows} {...p} /> : <input {...p} />;
}
