"use client";
// Idea V22 (approved 24/12/2026): three looks for each Venus, to leaf through at full screen. Every picture can be replaced in Admin › Images › Lookbook; until then the
// first two are the house pictures of the sign and the third is a real piece of the shop for that Venus.
import type { Sign } from "@hov/astro/zodiac";
import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { lightImg, lightUrl } from "@/lib/light-img";

export type Frame = { sign: Sign; src: string; title: string; text: string; piece?: { href: string; name: string } };
export type LookT = { close: string; prev: string; next: string; zoom: string; open: string; piece: string; all: string };

export function LookbookRoom({ frames, signs, t, base, only, app }: { frames: Frame[]; signs: Record<string, string>; t: LookT; base: string; /** On the page of one Venus: her three looks, no headings. */ only?: boolean; app?: boolean }) {
  const [at, setAt] = useState<number | null>(null), [big, setBig] = useState(false), dlg = useRef<HTMLDialogElement>(null), x0 = useRef<number | null>(null), back = useRef<HTMLElement | null>(null);
  const go = useCallback((d: number) => { setBig(false); setAt((i) => (i === null ? i : (i + d + frames.length) % frames.length)); }, [frames.length]);
  const open = (i: number, el: HTMLElement) => { back.current = el; setBig(false); setAt(i); };
  useEffect(() => {
    const d = dlg.current; if (!d) return;
    if (at !== null && !d.open) { d.showModal(); document.documentElement.style.overflow = "hidden"; }
    if (at === null && d.open) d.close();
  }, [at]);
  useEffect(() => { if (at === null) return; const k = (e: KeyboardEvent) => { if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); }; addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [at, go]);
  useEffect(() => () => { document.documentElement.style.overflow = ""; }, []);
  const bySign = [...new Set(frames.map((f) => f.sign))].map((s) => ({ s, l: frames.map((f, i) => ({ f, i })).filter((x) => x.f.sign === s) })), cur = at === null ? null : frames[at]!;
  const Pic = ({ f, i, main }: { f: Frame; i: number; main?: boolean }) => (
    <figure className={cn("min-w-0", main && "col-span-2 md:col-span-1 md:row-span-2")}>
      <button type="button" onClick={(e) => open(i, e.currentTarget)} aria-label={`${t.open}: ${signs[f.sign]}, ${f.title}`} className="group relative block w-full overflow-hidden rounded-[20px] bg-current/[0.05]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img {...lightImg(f.src, main ? 828 : 640)} alt="" loading="lazy" className={cn("w-full object-cover object-[50%_12%] transition-transform duration-700 group-hover:scale-[1.03]", main ? "aspect-[3/4]" : "aspect-[3/4] md:aspect-[4/3.62]")} />
      </button>
      <figcaption className="mt-3"><span className="block font-display text-[clamp(1.25rem,3.8vw,1.6rem)] leading-tight">{f.title}</span>{f.text && <span className="mt-1 block text-[15.5px] leading-relaxed opacity-80">{f.text}</span>}{f.piece && <Link href={f.piece.href} className="mt-1 inline-flex min-h-11 items-center text-[15.5px] text-gold underline underline-offset-[5px]">{[t.piece, f.piece.name].filter(Boolean).join(": ")}</Link>}</figcaption>
    </figure>
  );
  return (
    <div className={only ? "" : "space-y-16 md:space-y-28"}>
      {bySign.map(({ s, l }) => (
        <section key={s} id={only ? undefined : s} className="scroll-mt-32">
          {!only && <div className={cn("mb-6 flex items-end justify-between gap-6 border-t pt-5", app ? "border-white/15" : "border-hairline")}><h2 className="flex items-center gap-4 font-display text-[clamp(2.4rem,8vw,5rem)] leading-[0.9]"><SignGlyph sign={s} variant="line" className="h-[0.7em] w-[0.7em] shrink-0 text-gold" />{signs[s]}</h2><Link href={`${base}/${s}/looks`} className="inline-flex min-h-12 shrink-0 items-center gap-2.5 text-[16px] text-gold underline underline-offset-[6px]"><span className="max-sm:sr-only">{t.all}</span><Icon name="arrow" className="h-5 w-5" /></Link></div>}
          <div className="grid grid-cols-2 gap-x-4 gap-y-7 md:grid-cols-[minmax(0,1.32fr)_minmax(0,1fr)] md:gap-x-7">{l.map(({ f, i }, n) => <Pic key={i} f={f} i={i} main={n === 0} />)}</div>
        </section>
      ))}
      <dialog ref={dlg} aria-label={cur ? `${signs[cur.sign]}, ${cur.title}` : undefined} onClose={() => { document.documentElement.style.overflow = ""; setAt(null); back.current?.focus({ preventScroll: true }); }} className="m-0 h-dvh max-h-none w-screen max-w-none bg-[#0b060a] p-0 text-[#F3E9DD] backdrop:bg-black">
        {cur && at !== null && (
          <div className="flex h-full flex-col" onPointerDown={(e) => { x0.current = big ? null : e.clientX; }} onPointerUp={(e) => { if (x0.current !== null && Math.abs(e.clientX - x0.current) > 60) go(e.clientX < x0.current ? 1 : -1); x0.current = null; }}>
            <div ref={(el) => { if (el && big) el.scrollTo((el.scrollWidth - el.clientWidth) / 2, 0); }} className={cn("relative min-h-0 flex-1", big ? "overflow-auto" : "overflow-hidden")} data-lenis-prevent>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img key={cur.src} src={lightUrl(cur.src, big ? 1920 : 1080, 85)} alt={`${signs[cur.sign]}, ${cur.title}`} draggable={false} className={cn("select-none animate-[hov-app-in_.35s_ease-out]", big ? "h-auto w-[220vw] max-w-none sm:w-[130vw]" : "h-full w-full touch-pan-y object-contain")} />
            </div>
            <div className="flex items-end justify-between gap-5 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-8 sm:py-6"><div className="min-w-0"><p className="flex items-center gap-2.5 text-[15px] text-[#E8CB8F]"><SignGlyph sign={cur.sign} variant="line" className="h-4 w-4" />{signs[cur.sign]} · {at + 1}/{frames.length}</p><p className="mt-1 font-display text-2xl leading-tight">{cur.title}</p><p className="mt-1 line-clamp-2 text-[15.5px] leading-snug text-white/80">{cur.text}</p></div>
              <div className="grid shrink-0 grid-cols-2 gap-2 sm:grid-cols-4">{([[t.prev, "arrow", () => go(-1), "rotate-180"], [t.next, "arrow", () => go(1), ""], [t.zoom, big ? "close" : "plus", () => setBig((x) => !x), big ? "hidden" : ""], [t.close, "close", () => dlg.current?.close(), ""]] as const).map(([n, ic, f, c]) => <button key={n} type="button" aria-label={n} title={n} aria-pressed={n === t.zoom ? big : undefined} onClick={f} className={cn("grid h-12 w-12 place-items-center rounded-full border transition-colors hover:border-[#C9A46A]", n === t.zoom && big ? "border-[#C9A46A] bg-[#C9A46A] text-[#1A0A14]" : "border-white/25")}>{c === "hidden" ? <span aria-hidden className="text-2xl leading-none">–</span> : <Icon name={ic} className={cn("h-5 w-5", c)} />}</button>)}</div></div>
          </div>
        )}
      </dialog>
    </div>
  );
}
