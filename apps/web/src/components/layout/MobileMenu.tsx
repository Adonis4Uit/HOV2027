"use client";
import { useState } from "react";
import { Link } from "@/i18n/navigation";

export function MobileMenu({ items, label }: { items: { href: string; label: string }[]; label: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={label}
        className="flex h-8 w-8 flex-col items-center justify-center gap-[5px] lg:hidden"
      >
        <span className={`h-px w-5 bg-ink transition-transform duration-500 ${open ? "translate-y-[3px] rotate-45" : ""}`} />
        <span className={`h-px w-5 bg-ink transition-transform duration-500 ${open ? "-translate-y-[3px] -rotate-45" : ""}`} />
      </button>
      <div
        className={`fixed inset-x-0 top-[var(--hov-header-h)] bottom-0 z-40 bg-bg transition-[opacity,visibility] duration-500 lg:hidden ${
          open ? "visible opacity-100" : "invisible opacity-0"
        }`}
      >
        <nav className="flex flex-col px-6 pt-8">
          {items.map((it) => (
            <Link
              key={it.href}
              href={it.href}
              onClick={() => setOpen(false)}
              className="border-b border-hairline py-5 font-display text-3xl"
            >
              {it.label}
            </Link>
          ))}
        </nav>
      </div>
    </>
  );
}
