"use client";
import { Price } from "@/components/shop/Price";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon, type IconName } from "@/components/icons/Icon";
import { useFeature, useSiteUi } from "@/components/ui/SiteUi";
import { useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { finder, findWords, flatText } from "@/lib/find";
import { isSentence, readSentence } from "@/lib/sentence";
import { supabaseBrowser } from "@/lib/supabase/client";

type Item = { type: "piece" | "sign" | "article" | "page"; title: string; sub: string; href: string; image?: string; text?: string; price?: string; pln?: number; eur?: number; colours?: string[]; keys: string };
const RECENT = "hov.search.recent";
const ICON: Record<Item["type"], IconName> = { piece: "shop", sign: "venus", article: "journal", page: "star" };

export const openSearch = () => window.dispatchEvent(new Event("hov:search"));

/** The magnifier in the header. */
export function SearchButton({ className }: { className?: string }) {
  const t = useTranslations("Search");
  return (
    <button type="button" data-tour="search" onClick={openSearch} aria-label={t("open")} className={cn("flex h-9 w-8 items-center justify-center rounded-full transition-colors hover:text-gold sm:w-9", className)}>
      <Icon name="search" className="h-[18px] w-[18px]" />
    </button>
  );
}

/**
 * Search the whole house (pieces, Venus signs, Journal, tools) from anywhere: the magnifier, ⌘K / Ctrl K or "/".
 * The list is fetched once and filtered in the browser while you type; arrows and Enter work.
 */
export function SearchPalette() {
  const t = useTranslations("Search");
  const locale = useLocale();
  const router = useRouter();
  const { media } = useSiteUi();
  const rich = useFeature("searchPreview");
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [items, setItems] = useState<Item[] | null>(null);
  const [active, setActive] = useState(0);
  const [recent, setRecent] = useState<string[]>([]);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const show = () => setOpen(true);
    const key = (e: KeyboardEvent) => {
      const typing = /input|textarea|select/i.test((e.target as HTMLElement)?.tagName ?? "") || (e.target as HTMLElement)?.isContentEditable;
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("hov:search", show);
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("hov:search", show);
      window.removeEventListener("keydown", key);
    };
  }, []);
  useEffect(() => {
    if (!open) return;
    try {
      setRecent(JSON.parse(localStorage.getItem(RECENT) ?? "[]"));
    } catch { /* storage blocked */ }
    if (!items) fetch(`/api/search-index?locale=${locale}`).then((r) => r.json()).then((j) => setItems(j.items ?? [])).catch(() => setItems([]));
    const o = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    setTimeout(() => input.current?.focus(), 50);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => {
      document.body.style.overflow = o;
      window.removeEventListener("keydown", esc);
    };
  }, [open, items, locale]);

  const talk = useFeature("sentenceSearch"), ts = useTranslations("Sentence"), sentence = useMemo(() => talk && isSentence(q, readSentence(q).parts), [q, talk]);
  const found = useMemo(() => {
    if (!items) return [];
    const hit = finder(q);
    if (!hit) return items.filter((i) => i.type === "page").slice(0, 8);
    const first = findWords(q);
    return items
      .map((i) => {
        if (!hit(`${i.title} ${i.sub} ${i.keys}`)) return null;
        // First the titles that hold what was typed, word for word; then those with the same root; then the rest.
        const title = flatText(i.title), w = first[0]!;
        const score = (title.startsWith(` ${w}`) ? 3 : 0) + (title.includes(w) ? 2 : 0) + (hit(i.title) ? 1 : 0) + (i.type === "piece" ? 1 : 0);
        return { i, score };
      })
      .filter((x): x is { i: Item; score: number } => !!x)
      .sort((a, b) => b.score - a.score)
      .slice(0, 24)
      .map((x) => x.i);
  }, [items, q]);
  // The order of the arrows is the order on the screen: by group.
  const results = useMemo(() => (["piece", "sign", "article", "page"] as const).flatMap((g) => found.filter((r) => r.type === g)), [found]);
  useEffect(() => setActive(0), [q]);
  // Words with no result: one line in the statistics of the day (no personal data), when the visitor stops typing.
  const asked = useRef(new Set<string>()), none = !!items?.length && q.trim().length > 2 && !results.length && !sentence;
  useEffect(() => {
    const w = q.trim().toLowerCase();
    if (!none || asked.current.has(w)) return;
    const id = setTimeout(() => { asked.current.add(w); supabaseBrowser().rpc("track_miss" as never, { p_q: w } as never).then(() => {}, () => {}); }, 1800);
    return () => clearTimeout(id);
  }, [q, none]);

  const go = (it: Item) => {
    if (q.trim()) {
      const next = [q.trim(), ...recent.filter((r) => r !== q.trim())].slice(0, 6);
      try {
        localStorage.setItem(RECENT, JSON.stringify(next));
      } catch { /* storage blocked */ }
      supabaseBrowser().rpc("track_search", { p_q: q.trim() }).then(() => {}, () => {});
    }
    setOpen(false);
    setQ("");
    router.push(it.href);
  };
  if (!open || typeof document === "undefined") return null;
  const groups = (["piece", "sign", "article", "page"] as const).map((g) => ({ g, list: results.filter((r) => r.type === g) })).filter((x) => x.list.length);
  let idx = -1;
  const seen = rich ? groups.flatMap((x) => x.list)[active] : undefined;
  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-start justify-center px-3 pt-[8vh] md:pt-[12vh]" role="dialog" aria-modal="true" aria-label={t("open")}>
      <button type="button" aria-label={t("close")} onClick={() => setOpen(false)} className="absolute inset-0 animate-[hov-fade-in_.25s_both] bg-black/50 backdrop-blur-sm" />
      <div className={`relative w-full ${rich ? "max-w-2xl lg:max-w-5xl" : "max-w-2xl"} animate-[hov-pop_.35s_ease-out] overflow-hidden rounded-3xl border border-hairline bg-bg shadow-[0_40px_120px_-30px_rgba(0,0,0,.6)]`}>
        <div className="flex items-center gap-3 border-b border-hairline px-5">
          <Icon name="search" className="h-5 w-5 text-gold" />
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") (e.preventDefault(), setActive((a) => Math.min(results.length - 1, a + 1)));
              if (e.key === "ArrowUp") (e.preventDefault(), setActive((a) => Math.max(0, a - 1)));
              if (e.key === "Enter" && results[active]) go(results[active]!);
              else if (e.key === "Enter" && sentence) { setOpen(false); const s = q.trim(); setQ(""); router.push(`/shop?q=${encodeURIComponent(s)}`); }
            }}
            placeholder={t("ph")}
            className="h-16 w-full bg-transparent font-display text-xl focus:outline-none"
          />
          <kbd className="hidden rounded border border-hairline px-1.5 py-0.5 font-mono text-[11px] text-muted md:block">Esc</kbd>
        </div>
        <div className={rich ? "lg:grid lg:grid-cols-[minmax(0,1fr)_380px]" : undefined}>
        <div className={cn("overflow-y-auto p-3", rich ? "max-h-[72vh] lg:h-[62vh]" : "max-h-[60vh]")}>
          {!items ? (
            <p className="p-6 text-center text-sm text-muted">…</p>
          ) : !q.trim() && recent.length ? (
            <div className="px-2 pb-3">
              <p className="px-1 pt-2 text-[11px] tracking-[0.19em] text-muted uppercase">{t("recent")}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {recent.map((r) => <button key={r} type="button" onClick={() => setQ(r)} className="rounded-full border border-hairline px-3 py-1.5 text-xs hover:border-gold">{r}</button>)}
              </div>
            </div>
          ) : null}
          {sentence && (
            <button type="button" onClick={() => { setOpen(false); const s = q.trim(); setQ(""); router.push(`/shop?q=${encodeURIComponent(s)}`); }} className="mb-2 flex min-h-16 w-full items-center gap-4 rounded-2xl border border-gold/60 px-4 py-3 text-left transition-colors hover:bg-gold/[0.08]">
              <Icon name="shop" className="h-6 w-6 shrink-0 text-gold" /><span className="min-w-0 flex-1 text-[16.5px] leading-snug">{ts("inShop", { q: q.trim() })}</span><Icon name="arrow" className="h-4 w-4 shrink-0" />
            </button>)}
          {items && q.trim() && !results.length && !sentence && (
            <div className="flex flex-col items-center gap-4 p-8 text-center">
              {media?.["decor.search"] && <span className="relative h-28 w-28 overflow-hidden rounded-full"><Image src={media["decor.search"]!} alt="" fill sizes="112px" className="object-cover" /></span>}
              <p className="font-display text-2xl">{t("none")}</p>
              <p className="text-sm text-muted">{t("noneLead")}</p>
            </div>
          )}
          {groups.map(({ g, list }) => (
            <div key={g} className="mb-2">
              <p className="px-3 pt-2 pb-1 text-[11px] tracking-[0.19em] text-muted uppercase">{t(`g.${g}` as "g.piece")}</p>
              {list.map((it) => {
                idx += 1;
                const me = idx;
                return (
                  <button key={it.href} type="button" onMouseEnter={() => setActive(me)} onFocus={() => setActive(me)} onClick={() => go(it)} className={cn("flex w-full items-center gap-4 rounded-2xl px-3 text-left transition-colors", rich ? "py-2" : "py-2.5", active === me ? "bg-surface" : "")}>
                    <span className={cn("relative flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-surface text-gold", rich ? (g === "piece" ? "h-[88px] w-[66px]" : "h-[60px] w-[60px]") : "h-11 w-11")}>
                      {it.image ? <Image unoptimized={it.image.startsWith("/files/")} src={it.image} alt="" fill sizes="88px" className="object-cover object-top" /> : <Icon name={ICON[it.type]} className="h-5 w-5" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={cn("block text-[15px] leading-snug", !rich && "truncate")}>{it.title}</span>
                      <span className={cn("block text-[13px] leading-snug text-muted", rich ? "line-clamp-2" : "truncate")}>{it.sub}</span>
                      {rich && it.colours && <span aria-hidden className="mt-1.5 flex gap-1">{it.colours.map((c) => <span key={c} className="h-3 w-3 rounded-full ring-1 ring-black/10 dark:ring-white/20" style={{ background: c }} />)}</span>}
                    </span>
                    {rich && it.price ? <span className="shrink-0 text-[15px]">{it.pln && it.eur ? <Price pln={it.pln} eur={it.eur} /> : it.price}</span> : active === me && <span aria-hidden className="text-gold">↵</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
          {/* On computers: what is behind the chosen result, before opening it. */}
          {rich && (
            <aside aria-label={t("preview")} className="hidden h-[62vh] flex-col overflow-hidden border-l border-hairline lg:flex">
              {seen && (
                <div key={seen.href} className="flex min-h-0 flex-1 animate-[hov-fade-in_.3s_both] flex-col">
                  <span className="relative block min-h-0 flex-1 bg-surface">
                    {seen.image ? <Image unoptimized={seen.image.startsWith("/files/")} src={seen.image} alt="" fill sizes="380px" className="object-cover object-top" /> : <span className="absolute inset-0 grid place-items-center text-gold"><Icon name={ICON[seen.type]} className="h-14 w-14" /></span>}
                  </span>
                  <span className="block p-5">
                    <span className="flex items-baseline justify-between gap-3"><span className="font-display text-2xl leading-tight">{seen.title}</span>{seen.price && <span className="shrink-0 text-lg">{seen.pln && seen.eur ? <Price pln={seen.pln} eur={seen.eur} /> : seen.price}</span>}</span>
                    {seen.sub && seen.sub !== seen.text && <span className="mt-1 block text-sm text-muted">{seen.sub}</span>}
                    {seen.text && <span className="mt-3 line-clamp-4 text-sm leading-relaxed">{seen.text}</span>}
                    {seen.colours && <span aria-hidden className="mt-3 flex gap-1.5">{seen.colours.map((c) => <span key={c} className="h-6 w-6 rounded-full ring-1 ring-black/10 dark:ring-white/20" style={{ background: c }} />)}</span>}
                    <button type="button" onClick={() => go(seen)} className="mt-4 inline-flex min-h-11 items-center rounded-full bg-ink px-6 text-sm text-bg hover:bg-plum">{t("openIt")}</button>
                  </span>
                </div>
              )}
            </aside>
          )}
        </div>
        <p className="hidden border-t border-hairline px-5 py-2.5 text-[11px] text-muted md:block">{t("tip")}</p>
      </div>
    </div>,
    document.body,
  );
}

/** A wide search field that opens the palette (404, empty results). */
export function SearchField({ className, label }: { className?: string; label?: string }) {
  const t = useTranslations("Search");
  return (
    <button type="button" onClick={openSearch} className={cn("group flex h-14 w-full items-center gap-3 rounded-full border px-5 text-left transition-colors", className)}>
      <Icon name="search" className="h-5 w-5 shrink-0 opacity-70 transition-transform group-hover:scale-110" />
      <span className="flex-1 truncate text-[15px] opacity-70">{label ?? t("ph")}</span>
      <kbd className="hidden rounded border border-current px-1.5 font-mono text-[11px] opacity-50 md:inline">⌘K</kbd>
    </button>
  );
}
