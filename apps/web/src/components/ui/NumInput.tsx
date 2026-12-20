"use client";
import { useState, type ComponentPropsWithoutRef } from "react";

/**
 * A number field that can be emptied while typing. A plain controlled <input value={n}> turns an emptied
 * field back into "0" at once (Number("") is 0), so "0" could never be deleted. Here the text you type is kept
 * as is until you leave the field; the value given to the page is the same as before.
 */
export function NumInput({ value, onChange, onBlur, onFocus, ...rest }: ComponentPropsWithoutRef<"input">) {
  const [draft, setDraft] = useState<string | null>(null);
  if (value === undefined) return <input {...rest} onChange={onChange} onBlur={onBlur} onFocus={(e) => { const el = e.currentTarget; requestAnimationFrame(() => { try { el.select(); } catch { /* not selectable */ } }); onFocus?.(e); }} />;
  const shown = draft ?? (value === null ? "" : String(value));
  return (
    <input
      {...rest}
      value={shown}
      onFocus={(e) => {
        setDraft(String(value ?? ""));
        // Everything is selected: what you type replaces the old number (no «0» left in front).
        const el = e.currentTarget;
        requestAnimationFrame(() => { try { el.select(); } catch { /* not selectable */ } });
        onFocus?.(e);
      }}
      onChange={(e) => {
        setDraft(e.target.value);
        onChange?.(e);
      }}
      onBlur={(e) => {
        setDraft(null);
        onBlur?.(e);
      }}
    />
  );
}
