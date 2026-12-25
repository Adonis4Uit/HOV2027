"use client";
import { useLocale } from "next-intl";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/cn";

export interface CityOption {
  id: number;
  name: string;
  country: string;
  region: string;
  timeZone: string;
}

/** Birth-city combobox: suggestions appear while typing, keyboard and touch friendly. */
export function CityField({
  label,
  hint,
  placeholder,
  emptyText,
  value,
  onChange,
  invalid,
  tone = "dark",
  onText,
}: {
  label: React.ReactNode;
  hint: string;
  placeholder: string;
  emptyText: string;
  value: CityOption | null;
  onChange: (c: CityOption | null) => void;
  invalid?: boolean;
  /** "light" for pale backgrounds (account, register); "dark" for the calculator. */
  tone?: "dark" | "light";
  /** The raw text typed, so a place that is not in the list can still be kept by name. */
  onText?: (q: string) => void;
}) {
  const L = tone === "light";
  const locale = useLocale();
  const id = useId();
  const [query, setQuery] = useState(value ? value.name : "");
  const [options, setOptions] = useState<CityOption[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [loading, setLoading] = useState(false);
  const abort = useRef<AbortController | null>(null);

  const regionName = useMemo(() => {
    try {
      const dn = new Intl.DisplayNames([locale], { type: "region" });
      return (cc: string) => dn.of(cc) ?? cc;
    } catch {
      return (cc: string) => cc;
    }
  }, [locale]);

  useEffect(() => {
    if (value) setQuery(value.name);
  }, [value]);

  useEffect(() => {
    if (value && query === value.name) return;
    const q = query.trim();
    if (q.length < 2) {
      setOptions([]);
      return;
    }
    const t = setTimeout(async () => {
      abort.current?.abort();
      const ctl = new AbortController();
      abort.current = ctl;
      setLoading(true);
      try {
        const res = await fetch(`/api/cities?q=${encodeURIComponent(q)}`, { signal: ctl.signal });
        const data = (await res.json()) as { cities: CityOption[] };
        setOptions(data.cities);
        setActive(0);
        setOpen(true);
      } catch {
        /* aborted or offline: keep the last list */
      } finally {
        setLoading(false);
      }
    }, 140);
    return () => clearTimeout(t);
  }, [query, value]);

  function pick(c: CityOption) {
    onChange(c);
    setQuery(c.name);
    setOpen(false);
  }

  function onKey(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!open || options.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => (a + 1) % options.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => (a - 1 + options.length) % options.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      pick(options[active]!);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  const listId = `${id}-list`;
  const showEmpty = open && !loading && query.trim().length >= 2 && options.length === 0 && !value;

  return (
    <div className="relative">
      <label htmlFor={id} className={cn("block text-[11px] tracking-[0.28em] uppercase", L ? "text-muted" : "text-[#EDE6DA]/60")}>
        {label}
      </label>
      <div
        className={cn(
          "mt-3 flex items-center border-b transition-colors focus-within:border-[#C9A46A]",
          invalid ? "border-[#E08A7A]" : L ? "border-hairline" : "border-[#EDE6DA]/40",
        )}
      >
        <input
          id={id}
          role="combobox"
          aria-expanded={open && options.length > 0}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && options[active] ? `${listId}-${options[active]!.id}` : undefined}
          autoComplete="off"
          spellCheck={false}
          value={query}
          placeholder={placeholder}
          onChange={(e) => {
            setQuery(e.target.value);
            onText?.(e.target.value);
            if (value) onChange(null);
          }}
          onFocus={() => options.length > 0 && setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={onKey}
          className={cn("h-12 w-full bg-transparent text-base focus:outline-none", L ? "text-ink placeholder:text-muted/60" : "text-[#EDE6DA] placeholder:text-[#EDE6DA]/60")}
        />
        {loading && <span className="h-3 w-3 animate-spin rounded-full border border-[#C9A46A] border-t-transparent" aria-hidden />}
        {value && !loading && (
          <span title={value.timeZone} className="flex animate-[hov-pop_.4s_ease-out] items-center gap-1.5 text-[11px] whitespace-nowrap text-[#C9A46A]">
            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden><path d="M3 8.5l3 3 7-7" /></svg>
            {regionName(value.country)}
          </span>
        )}
      </div>
      <p className={cn("mt-2 text-xs", L ? "text-muted" : "text-[#EDE6DA]/45")}>{hint}</p>

      {open && options.length > 0 && (
        <ul
          id={listId}
          role="listbox"
          data-lenis-prevent
          className="absolute inset-x-0 top-[76px] z-30 max-h-80 overflow-y-auto border border-[#EDE6DA]/15 bg-[#17151A] shadow-[0_30px_60px_-20px_rgba(0,0,0,.8)]"
        >
          {options.map((c, i) => (
            <li
              key={c.id}
              id={`${listId}-${c.id}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => {
                e.preventDefault();
                pick(c);
              }}
              onMouseEnter={() => setActive(i)}
              className={cn(
                "flex cursor-pointer items-baseline justify-between gap-4 border-b border-[#EDE6DA]/8 px-4 py-3 last:border-0",
                i === active && "bg-[#EDE6DA]/[0.06]",
              )}
            >
              <span className="min-w-0">
                <span className="font-display text-lg text-[#EDE6DA]">{c.name}</span>
                <span className="ml-2 truncate text-xs text-[#EDE6DA]/50">
                  {[c.region, regionName(c.country)].filter(Boolean).join(", ")}
                </span>
              </span>
              <span className="shrink-0 font-mono text-[11px] text-[#EDE6DA]/40">{c.country}</span>
            </li>
          ))}
        </ul>
      )}
      {showEmpty && <p className={cn("mt-2 text-xs", L ? "text-muted" : "text-[#E08A7A]")}>{emptyText}</p>}
    </div>
  );
}
