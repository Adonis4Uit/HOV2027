"use client";
import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { say, type ZineIssue, type ZinePage } from "@/lib/zine";

type Labels = { listen: string; stop: string; prev: string; next: string; page: string; of: string; pages: string; print: string; share: string; copied: string; full: string; exit: string; spread: string; single: string; hint: string; issue: string };

const TONE: Record<ZinePage["tone"], string> = {
  ivory: "bg-[#F4EEE3] text-[#1A1410]",
  noir: "bg-[#0E0B0C] text-[#F1E9DC]",
  plum: "bg-[#3A1029] text-[#F6E7EE]",
  gold: "bg-[#C9A46A] text-[#1A1410]",
  accent: "text-[#F6EFE6]",
};
const lines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);
const split = (line: string) => {
  const m = line.split(/\s+[—–-]\s+/);
  return m.length > 1 ? [m[0]!, m.slice(1).join(" — ")] : [line, ""];
};
const SIGNS = ["aries", "taurus", "gemini", "cancer", "leo", "virgo", "libra", "scorpio", "sagittarius", "capricorn", "aquarius", "pisces"] as const;

/** One page of the zine, drawn on its own paper (also used by the dashboard preview). */
export function ZinePageView({ page, issue, locale, index, total }: { page: ZinePage; issue: ZineIssue; locale: string; index: number; total: number }) {
  const T = (v: ZinePage["title"]) => say(v, locale);
  const title = T(page.title), text = T(page.text), note = T(page.note), items = lines(T(page.items));
  const tone = TONE[page.tone];
  const style = page.tone === "accent" ? { background: issue.accent } : undefined;
  const folio = (
    <div className="pointer-events-none absolute inset-x-5 bottom-3 flex items-center justify-between text-[11px] tracking-[0.17em] uppercase opacity-55">
      <span>House of Venus · N° {issue.no}</span>
      <span>{index + 1} / {total}</span>
    </div>
  );
  const cta = page.link ? (
    <Link href={page.link} className="mt-5 inline-flex items-center gap-2 border-b border-current pb-0.5 text-[11px] tracking-[0.22em] uppercase opacity-90 hover:opacity-100">
      {T(page.linkLabel) || page.link} →
    </Link>
  ) : null;
  const body = (t: string) => t.split(/\n{2,}/).map((para, i) => <p key={i} className={cn("leading-relaxed", i > 0 && "mt-3")}>{para}</p>);

  let inner: React.ReactNode;
  switch (page.kind) {
    case "cover":
      inner = (
        <>
          {page.image && <Image src={page.image} alt="" fill sizes="(min-width:1024px) 40vw, 92vw" className="object-cover" priority />}
          <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/5 to-black/70" />
          <div className="relative flex h-full flex-col p-6 text-white md:p-8">
            <p className="text-center font-display text-[clamp(28px,7vw,60px)] leading-none tracking-[0.06em]">HOUSE OF VENUS</p>
            <p className="mt-2 text-center text-[11px] tracking-[0.32em] uppercase opacity-85">{note || `Zine · N° ${issue.no}`}</p>
            <div className="mt-auto">
              <p className="font-display text-[clamp(30px,6vw,52px)] leading-[1.02] italic">{title || say(issue.title, locale)}</p>
              {items.length > 0 && (
                <ul className="mt-4 space-y-1.5 text-[13px]">
                  {items.map((x, i) => <li key={i} className="flex gap-2"><span className="text-[#E3C48E]">✦</span>{x}</li>)}
                </ul>
              )}
            </div>
          </div>
        </>
      );
      break;
    case "picture":
      inner = (
        <>
          {page.image && <Image src={page.image} alt={note} fill sizes="(min-width:1024px) 40vw, 92vw" className="object-cover" />}
          {(note || title) && (
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent p-6 pb-10 text-white">
              {title && <p className="font-display text-2xl italic">{title}</p>}
              {note && <p className="mt-1 text-[11px] tracking-[0.2em] uppercase opacity-80">{note}</p>}
            </div>
          )}
        </>
      );
      break;
    case "quote":
      inner = (
        <div className="flex h-full flex-col items-center justify-center p-8 text-center md:p-12">
          <span className="font-display text-7xl leading-none opacity-40">“</span>
          <p className="font-display text-[clamp(22px,3.4vw,36px)] leading-snug italic">{title}</p>
          {note && <p className="mt-6 text-[11px] tracking-[0.28em] uppercase opacity-70">— {note}</p>}
          {text && <div className="mt-6 max-w-sm text-sm opacity-80">{body(text)}</div>}
          {cta}
        </div>
      );
      break;
    case "feature":
    case "look":
      inner = (
        <div className="flex h-full flex-col">
          {page.image && (
            <div className={cn("relative w-full shrink-0 overflow-hidden", page.kind === "look" ? "h-[62%]" : "h-[46%]")}>
              <Image src={page.image} alt="" fill sizes="(min-width:1024px) 40vw, 92vw" className="object-cover" />
              {page.kind === "look" && <span className="absolute top-4 left-4 rounded-full bg-black/55 px-3 py-1 text-[11px] tracking-[0.19em] text-white uppercase backdrop-blur">{note || "Look"}</span>}
            </div>
          )}
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden p-6 pb-10 md:p-8 md:pb-10">
            {page.kind !== "look" && note && <p className="text-[11px] tracking-[0.24em] uppercase opacity-60">{note}</p>}
            <h3 className="mt-1 font-display text-[clamp(22px,2.8vw,32px)] leading-tight">{title}</h3>
            <div className="mt-3 min-h-0 overflow-y-auto text-[14px] opacity-85">{body(text)}</div>
            {cta}
          </div>
        </div>
      );
      break;
    case "list":
      inner = (
        <div className="flex h-full flex-col overflow-hidden p-6 pb-10 md:p-9">
          {note && <p className="text-[11px] tracking-[0.24em] uppercase opacity-60">{note}</p>}
          <h3 className="mt-1 font-display text-[clamp(24px,3vw,34px)] leading-tight">{title}</h3>
          {page.image && <div className="relative mt-4 h-28 w-full shrink-0 overflow-hidden rounded-xl"><Image src={page.image} alt="" fill sizes="40vw" className="object-cover" /></div>}
          <ol className="mt-5 min-h-0 space-y-3 overflow-y-auto">
            {items.map((x, i) => {
              const [a, b] = split(x);
              return (
                <li key={i} className="flex gap-4">
                  <span className="font-display text-3xl leading-none" style={{ color: page.tone === "ivory" ? issue.accent : undefined }}>{i + 1}</span>
                  <span className="text-[14px] leading-snug"><b className="font-medium">{a}</b>{b && <span className="opacity-75"> — {b}</span>}</span>
                </li>
              );
            })}
          </ol>
          {cta}
        </div>
      );
      break;
    case "signs":
      inner = (
        <div className="flex h-full flex-col overflow-hidden p-6 pb-10 md:p-8">
          {note && <p className="text-[11px] tracking-[0.24em] uppercase opacity-60">{note}</p>}
          <h3 className="mt-1 font-display text-[clamp(22px,2.8vw,32px)] leading-tight">{title}</h3>
          <ul className="mt-4 grid min-h-0 flex-1 grid-cols-1 gap-x-5 gap-y-2 overflow-y-auto sm:grid-cols-2">
            {items.slice(0, 12).map((x, i) => {
              const [a, b] = split(x);
              return (
                <li key={i} className="flex gap-2.5 border-b border-current/10 pb-1.5 text-[12.5px] leading-snug">
                  <span className="mt-0.5 shrink-0" style={{ color: page.tone === "ivory" || page.tone === "gold" ? issue.accent : undefined }}><SignGlyph sign={SIGNS[i]!} className="h-4 w-4" /></span>
                  <span><b className="font-medium">{a}</b>{b && <span className="block opacity-75">{b}</span>}</span>
                </li>
              );
            })}
          </ul>
          {cta}
        </div>
      );
      break;
    case "letter":
      inner = (
        <div className="flex h-full flex-col overflow-hidden p-7 pb-10 md:p-10">
          {note && <p className="text-[11px] tracking-[0.24em] uppercase opacity-60">{note}</p>}
          <h3 className="mt-1 font-display text-[clamp(26px,3.2vw,38px)] leading-tight italic">{title}</h3>
          <div className="mt-5 min-h-0 overflow-y-auto font-display text-[16px] leading-relaxed first-letter:float-left first-letter:mr-2 first-letter:font-display first-letter:text-6xl first-letter:leading-[0.8]">{body(text)}</div>
          {items[0] && <p className="mt-auto pt-6 text-right font-display text-xl italic opacity-80">— {items[0]}</p>}
          {cta}
        </div>
      );
      break;
    case "back":
      inner = (
        <div className="relative flex h-full flex-col items-center justify-center p-8 text-center">
          {page.image && <Image src={page.image} alt="" fill sizes="40vw" className="object-cover opacity-30" />}
          <div className="relative">
            <p className="font-display text-5xl leading-none">♀</p>
            <h3 className="mt-5 font-display text-[clamp(24px,3vw,34px)] italic">{title}</h3>
            {text && <div className="mx-auto mt-4 max-w-xs text-sm opacity-80">{body(text)}</div>}
            {cta}
          </div>
        </div>
      );
      break;
  }
  return (
    <div className={cn("relative h-full w-full overflow-hidden", tone)} style={style}>
      {inner}
      {page.kind !== "cover" && page.kind !== "picture" && folio}
    </div>
  );
}

/** The reader: one page on phones, spreads on wide screens; swipe, arrows, keys, page strip, print and share. */
export function ZineReader({ issue, locale, labels }: { issue: ZineIssue; locale: string; labels: Labels }) {
  const pages = useMemo(() => issue.pages.filter((p) => p.on), [issue.pages]);
  const [wide, setWide] = useState(false);
  const [spreadOn, setSpreadOn] = useState(true);
  const [at, setAt] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const [full, setFull] = useState(false);
  const [flash, setFlash] = useState("");
  const [talk, setTalk] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const touch = useRef<number | null>(null);
  const spread = wide && spreadOn;

  useEffect(() => {
    const m = window.matchMedia("(min-width: 1024px)");
    const f = () => setWide(m.matches);
    f();
    m.addEventListener("change", f);
    const h = Number(new URLSearchParams(window.location.hash.slice(1)).get("p"));
    if (h > 0) setAt(Math.min(pages.length - 1, h - 1));
    return () => m.removeEventListener("change", f);
  }, [pages.length]);

  // On spreads the cover stands alone, then pages go in pairs (2-3, 4-5…).
  const view = useMemo(() => {
    if (!spread) return [at];
    if (at === 0) return [0];
    const left = at % 2 === 1 ? at : at - 1;
    return [left, left + 1].filter((i) => i < pages.length);
  }, [at, spread, pages.length]);
  const go = useCallback((d: 1 | -1) => {
    setDir(d);
    setAt((a) => {
      let n = a;
      if (spread) n = d > 0 ? (a === 0 ? 1 : (a % 2 === 1 ? a : a - 1) + 2) : a <= 2 ? 0 : (a % 2 === 1 ? a : a - 1) - 2;
      else n = a + d;
      n = Math.max(0, Math.min(pages.length - 1, n));
      if (typeof window !== "undefined") history.replaceState(null, "", `#p=${n + 1}`);
      return n;
    });
  }, [spread, pages.length]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === "Escape" && full) setFull(false);
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [go, full]);
  useEffect(() => {
    document.documentElement.style.overflow = full ? "hidden" : "";
    return () => { document.documentElement.style.overflow = ""; };
  }, [full]);

  const speak = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const syn = window.speechSynthesis;
    if (talk) { syn.cancel(); setTalk(false); return; }
    const txt = view.map((i) => { const pg = pages[i]!; return [say(pg.note, locale), say(pg.title, locale), say(pg.text, locale), say(pg.items, locale).replace(/\s+[—–-]\s+/g, ", ")].filter(Boolean).join(". "); }).join(". ");
    if (!txt.trim()) return;
    const u = new SpeechSynthesisUtterance(txt);
    u.lang = locale === "pl" ? "pl-PL" : locale === "it" ? "it-IT" : "en-GB";
    u.rate = 0.96;
    u.onend = () => setTalk(false);
    syn.cancel();
    syn.speak(u);
    setTalk(true);
  };
  useEffect(() => () => { if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel(); }, []);
  useEffect(() => { if (talk && typeof window !== "undefined") { window.speechSynthesis.cancel(); setTalk(false); } }, [at]); // eslint-disable-line react-hooks/exhaustive-deps
  const share = async () => {
    const url = `${window.location.origin}${window.location.pathname}#p=${at + 1}`;
    try {
      if (navigator.share) await navigator.share({ title: say(issue.title, locale), url });
      else { await navigator.clipboard.writeText(url); setFlash(labels.copied); setTimeout(() => setFlash(""), 1800); }
    } catch { /* closed */ }
  };
  const last = view[view.length - 1]!;
  const btn = "inline-flex h-10 items-center gap-2 rounded-full border border-hairline px-4 text-[11px] tracking-[0.2em] uppercase transition hover:border-gold";

  return (
    <div className={cn(full && "fixed inset-0 z-[80] flex flex-col bg-[#0B0809] p-3 text-[#F1E9DC] md:p-6")}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <p className="text-[11px] tracking-[0.24em] text-muted uppercase">
          {labels.page} {view.map((i) => i + 1).join("–")} {labels.of} {pages.length}
        </p>
        <div className="flex flex-wrap gap-2">
          {wide && <button type="button" onClick={() => setSpreadOn((s) => !s)} className={btn}>{spreadOn ? labels.single : labels.spread}</button>}
          <button type="button" onClick={speak} className={btn} aria-pressed={talk}>{talk ? "■ " + labels.stop : "♪ " + labels.listen}</button>
          <button type="button" onClick={share} className={btn}><Icon name="social" className="h-4 w-4" />{flash || labels.share}</button>
          <button type="button" onClick={() => window.print()} className={btn}><Icon name="journal" className="h-4 w-4" />{labels.print}</button>
          <button type="button" onClick={() => setFull((f) => !f)} className={btn}><Icon name="eye" className="h-4 w-4" />{full ? labels.exit : labels.full}</button>
        </div>
      </div>

      <div
        ref={box}
        className={cn("relative mx-auto flex w-full items-center justify-center print:hidden", full ? "min-h-0 flex-1" : "")}
        onTouchStart={(e) => { touch.current = e.touches[0]!.clientX; }}
        onTouchEnd={(e) => {
          const s = touch.current;
          touch.current = null;
          if (s === null) return;
          const dx = e.changedTouches[0]!.clientX - s;
          if (Math.abs(dx) > 45) go(dx < 0 ? 1 : -1);
        }}
      >
        <button type="button" aria-label={labels.prev} onClick={() => go(-1)} disabled={at === 0} className="absolute left-0 z-10 hidden h-12 w-12 -translate-x-1/2 items-center justify-center rounded-full border border-hairline bg-bg/90 text-ink shadow disabled:opacity-30 md:flex">‹</button>
        <div
          className={cn("grid gap-0 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.55)]", view.length === 2 ? "grid-cols-2" : "grid-cols-1")}
          style={{ width: view.length === 2 ? "min(100%, calc((100svh - 320px) * 1.5))" : spread ? "min(50%, calc((100svh - 320px) * 0.75))" : (full ? "min(100%, calc((100svh - 170px) * 0.75))" : "min(100%, calc((100svh - 240px) * 0.75))"), perspective: 1800 }}
        >
          {view.map((i, k) => (
            <div
              key={`${i}-${at}`}
              className={cn("relative aspect-[3/4] overflow-hidden", view.length === 2 && (k === 0 ? "rounded-l-md" : "rounded-r-md"), view.length === 1 && "rounded-md", "hov-zine-turn")}
              style={{ ["--d" as string]: dir, transformOrigin: view.length === 2 ? (k === 0 ? "right center" : "left center") : dir > 0 ? "left center" : "right center", animationDelay: `${k * 70}ms` }}
              onClick={(e) => {
                const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
                if ((e.target as HTMLElement).closest("a,button")) return;
                go(e.clientX - r.left > r.width / 2 ? 1 : -1);
              }}
            >
              <ZinePageView page={pages[i]!} issue={issue} locale={locale} index={i} total={pages.length} />
              {view.length === 2 && <span className={cn("pointer-events-none absolute inset-y-0 w-8", k === 0 ? "right-0 bg-gradient-to-l from-black/25 to-transparent" : "left-0 bg-gradient-to-r from-black/25 to-transparent")} />}
            </div>
          ))}
        </div>
        <button type="button" aria-label={labels.next} onClick={() => go(1)} disabled={last >= pages.length - 1} className="absolute right-0 z-10 hidden h-12 w-12 translate-x-1/2 items-center justify-center rounded-full border border-hairline bg-bg/90 text-ink shadow disabled:opacity-30 md:flex">›</button>
      </div>
      <p className="mt-3 text-center text-[11px] text-muted md:hidden print:hidden">{labels.hint}</p>

      <div className="mx-auto mt-5 flex max-w-full gap-2 overflow-x-auto pb-2 print:hidden" aria-label={labels.pages}>
        {pages.map((pg, i) => (
          <button
            key={pg.id}
            type="button"
            onClick={() => { setDir(i > at ? 1 : -1); setAt(i); history.replaceState(null, "", `#p=${i + 1}`); }}
            className={cn("relative h-16 w-12 shrink-0 overflow-hidden rounded-sm border transition", view.includes(i) ? "border-gold ring-1 ring-gold" : "border-hairline opacity-70 hover:opacity-100")}
            aria-label={`${labels.page} ${i + 1}`}
          >
            <div className="pointer-events-none h-[400%] w-[400%] origin-top-left scale-25"><ZinePageView page={pg} issue={issue} locale={locale} index={i} total={pages.length} /></div>
          </button>
        ))}
      </div>

      {/* Print: every page, one per sheet. */}
      <div className="hidden print:block">
        {pages.map((pg, i) => (
          <div key={pg.id} className="mx-auto aspect-[3/4] w-[16cm] break-after-page">
            <ZinePageView page={pg} issue={issue} locale={locale} index={i} total={pages.length} />
          </div>
        ))}
      </div>
    </div>
  );
}
