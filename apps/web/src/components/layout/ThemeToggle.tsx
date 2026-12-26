"use client";
import { useTheme } from "next-themes";
import { setMyTheme } from "@/lib/actions/account";
import { useEffect, useState } from "react";

export function ThemeToggle({ labels, className = "h-8 w-8 text-ink" }: { labels: { light: string; dark: string }; className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const dark = mounted && resolvedTheme === "dark";
  return (
    <button
      type="button"
      onClick={() => { const n = dark ? "light" : "dark"; setTheme(n); void setMyTheme(n).catch(() => {}); }}
      aria-label={dark ? labels.light : labels.dark}
      className={`flex items-center justify-center transition-opacity hover:opacity-60 ${className}`}
    >
      {/* Crescent / full disc: a quiet astronomical glyph, not an icon set. */}
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
        <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1" />
        <path d="M8 1.5a6.5 6.5 0 0 1 0 13Z" fill="currentColor" />
      </svg>
    </button>
  );
}
