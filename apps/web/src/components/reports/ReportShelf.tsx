"use client";
// New idea 64 (22/12, made again in the evening): the member's reports as gilded books on a shelf. A tap takes one off the shelf and
// brings it in front of everything, whole and lit; a tap on the book, or on «Open», opens it.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";

export type ShelfBook = { id: string; title: string; when: string };
const LEATHER = [["#5a1c33", "#93385a", "#33101d"], ["#1b3160", "#365a9c", "#0f1c38"], ["#214a38", "#41805f", "#12291f"], ["#472c62", "#7a51a3", "#291838"], ["#6b3e18", "#ab7437", "#40240d"], ["#2b2a37", "#57546c", "#17161e"]] as const;
const GOLD = "linear-gradient(90deg,#8a6128,#fff0c2 50%,#8a6128)";
const seed = (s: string) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };

/** Measures of the book in front (px): width of the cover, height, thickness; and how it stands. */
const WIDE = 176, TALL = 246, DEEP = 34, FRONT = "translate3d(0px, 0px, 0) scale(1, 1) rotateY(24deg) scaleX(1)";
const size = (id: string) => { const h = seed(id); return { w: 62 + (h % 3) * 5, h: 236 + ((h >> 3) % 5) * 9 }; };

/** The spine, the same on the shelf and on the book in front, so nobody sees the change from one to the other. */
function Spine({ id, title }: { id: string; title: string }) {
  const [a, c, e] = LEATHER[seed(id) % LEATHER.length]!;
  return (
    <span className="absolute inset-0 overflow-hidden rounded-t-[7px] rounded-b-[2px]" style={{ background: `linear-gradient(90deg, ${e}, ${a} 14%, ${c} 42%, ${a} 80%, ${e})`, boxShadow: "inset 0 7px 8px -5px rgba(255,230,190,.4)" }}>
      <span aria-hidden className="absolute inset-x-0 top-3 h-[4px]" style={{ background: GOLD }} /><span aria-hidden className="absolute inset-x-0 top-[21px] h-px bg-[#d9b15f]" />
      <span aria-hidden className="absolute inset-x-0 bottom-[38px] h-px bg-[#d9b15f]" /><span aria-hidden className="absolute inset-x-0 bottom-8 h-[4px]" style={{ background: GOLD }} />
      <span className="absolute inset-x-1 top-7 bottom-11 flex items-center justify-center overflow-hidden"><span className="line-clamp-2 max-h-full rotate-180 text-center font-display text-[17px] leading-[1.15] font-medium text-[#FFEFC6] [text-shadow:0_1px_2px_rgba(0,0,0,.7)] [writing-mode:vertical-rl]">{title}</span></span>
      <span aria-hidden className="absolute inset-x-0 bottom-2 text-center text-[13px] text-[#F3DFA9]">♀&#xFE0E;</span>
    </span>
  );
}

export function ReportShelf({ books, labels: t }: { books: ShelfBook[]; labels: { title: string; hint: string; open: string; back: string } }) {
  const [sel, setSel] = useState<string | null>(null);
  const [up, setUp] = useState(false);
  const row = useRef<HTMLUListElement>(null), book = useRef<HTMLAnchorElement>(null), busy = useRef(false);
  const cur = books.find((b) => b.id === sel) ?? null;
  /** The place of a book on the shelf, seen from the big book: how far it is and how much bigger its spine is. */
  const slot = () => {
    const el = book.current, li = row.current?.querySelector<HTMLElement>(`[data-b="${sel}"]`), box = el?.parentElement;
    if (!el || !li || !box) return null;
    const a = li.getBoundingClientRect(), b = box.getBoundingClientRect();
    return { x: a.left + a.width / 2 - b.left - el.offsetLeft - el.offsetWidth / 2, y: a.top + a.height / 2 - b.top - el.offsetTop - el.offsetHeight / 2, sx: a.width / DEEP, sy: a.height / TALL };
  };
  type Slot = NonNullable<ReturnType<typeof slot>>;
  // In its place only the spine is seen, exactly as the others; just above it is a whole book, still turned sideways.
  const inside = (s: Slot) => `translate3d(${s.x}px, ${s.y}px, 0) scale(${s.sx}, ${s.sy}) rotateY(90deg) scaleX(.02)`;
  const above = (s: Slot) => `translate3d(${s.x}px, ${s.y - 58}px, -${WIDE / 2}px) scale(${s.sx}, ${s.sy}) rotateY(90deg) scaleX(1)`;
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  useLayoutEffect(() => {
    if (!sel) return;
    busy.current = false;
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setUp(true)));
    const s = slot();
    if (s && !calm()) book.current?.animate([{ transform: inside(s), easing: "cubic-bezier(.4,0,.5,1)" }, { transform: above(s), offset: 0.32, easing: "cubic-bezier(.3,.2,.2,1)" }, { transform: FRONT }], { duration: 1150 });
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sel]);
  // Back to the shelf: it turns its spine to us while it flies above its place, then it slides down between the others.
  const put = () => {
    if (busy.current) return;
    busy.current = true; setUp(false);
    const s = slot(), a = s && !calm() ? book.current?.animate([{ transform: FRONT, easing: "cubic-bezier(.45,0,.3,1)" }, { transform: above(s), offset: 0.64, easing: "cubic-bezier(.4,0,.35,1)" }, { transform: inside(s) }], { duration: 1250, fill: "forwards" }) : null;
    if (a) a.onfinish = () => setSel(null); else setSel(null);
  };
  useEffect(() => { if (!sel) return; const f = (e: KeyboardEvent) => { if (e.key === "Escape") put(); }; addEventListener("keydown", f); return () => removeEventListener("keydown", f); }); // always the latest «put»
  const [d, l, k] = LEATHER[cur ? seed(cur.id) % LEATHER.length : 0]!;
  return (
    <section className="relative mb-8 overflow-hidden rounded-[22px] bg-[radial-gradient(70%_70%_at_50%_30%,#4a2d2a,#1b1016_80%)] text-[#F3E8D6]">
      <div className="px-5 pt-6 md:px-8"><h2 className="font-display text-2xl">{t.title}</h2><p className="mt-1 text-[15px] text-white/70">{t.hint}</p></div>
      <div data-hscroll className="hov-noscrollbar overflow-x-auto">
        <div className="w-max min-w-full">
          <ul ref={row} className="flex items-end gap-[3px] px-6 pt-10 md:px-10">
            {books.map((b) => {
              const m = size(b.id), gone = b.id === sel;
              return (
                <li key={b.id} data-b={b.id} className="shrink-0" style={{ width: m.w, height: m.h }}>
                  <button type="button" aria-pressed={gone} onClick={() => setSel(b.id)} className={cn("relative block h-full w-full rounded-t-[7px] rounded-b-[2px] shadow-[3px_0_6px_rgba(0,0,0,.55)] transition-[transform,filter] duration-300 hover:-translate-y-2 hover:brightness-125 motion-reduce:transition-none", gone && "opacity-0")}><Spine id={b.id} title={b.title} /></button>
                </li>
              );
            })}
          </ul>
          <div aria-hidden className="h-5 bg-[linear-gradient(#a8744a,#6b4327_30%,#2c1a0e)] shadow-[0_-6px_14px_rgba(0,0,0,.5)]" />
        </div>
      </div>
      <div className="h-8 bg-[linear-gradient(rgba(0,0,0,.45),transparent)]" />
      {cur && (
        <div className="absolute inset-0 z-20 grid place-items-center">
          <button type="button" aria-label={t.back} onClick={put} className={cn("absolute inset-0 bg-[radial-gradient(60%_60%_at_50%_45%,rgba(90,55,30,.72),rgba(12,6,10,.93))] transition-opacity duration-500", up ? "opacity-100" : "opacity-0")} />
          <div className="pointer-events-none relative flex flex-col items-center [perspective:1100px]">
            <span aria-hidden className={cn("absolute top-1/2 left-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 bg-[radial-gradient(closest-side,rgba(255,205,120,.55),transparent)] transition-opacity duration-700", up ? "opacity-100" : "opacity-0")} />
            <Link ref={book} href={`/account/reports/${cur.id}`} aria-label={`${t.open}: ${cur.title}`} className="pointer-events-auto relative block h-[246px] w-[176px] [transform-style:preserve-3d]" style={{ transform: FRONT }}>
              {/* Pages, spine and cover of the book */}
              <span aria-hidden className="absolute inset-y-[5px] right-0 left-0 bg-[#efe2c6] [transform:translateZ(-17px)]" />
              <span aria-hidden className="absolute inset-x-0 top-[5px] h-[34px] origin-top bg-[repeating-linear-gradient(#fff6df_0_1px,#d8c49c_1px_3px)] [transform:translateZ(17px)_rotateX(-90deg)]" />
              <span aria-hidden className="absolute top-0 left-0 block origin-top-left" style={{ width: size(cur.id).w, height: size(cur.id).h, transform: `translateZ(-${DEEP / 2}px) rotateY(-90deg) scale(${DEEP / size(cur.id).w}, ${TALL / size(cur.id).h})` }}><Spine id={cur.id} title={cur.title} /></span>
              <span className="absolute inset-0 flex flex-col items-center justify-between rounded-r-[5px] px-4 py-5 text-center shadow-[inset_0_0_30px_rgba(0,0,0,.35),0_24px_50px_rgba(0,0,0,.6)] [transform:translateZ(17px)]" style={{ background: `linear-gradient(115deg, ${k}, ${d} 9%, ${l} 48%, ${d})` }}>
                <span aria-hidden className="absolute inset-2 rounded-[3px] border-2 border-[#E9C987]" /><span aria-hidden className="absolute inset-[13px] rounded-[2px] border border-[#E9C987]/60" />
                <span aria-hidden className="text-[11px] tracking-[0.2em] text-[#FFE9B8]">House of Venus</span>
                <span className="line-clamp-5 font-display text-[19px] leading-[1.15] text-[#FFF3D4] [text-shadow:0_1px_3px_rgba(0,0,0,.6)]">{cur.title}</span>
                <span aria-hidden className="grid h-9 w-9 place-items-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#FFF3CF,#E0B565_55%,#8F6428)] text-[18px] leading-none text-[#3a1a22]">♀&#xFE0E;</span>
              </span>
            </Link>
            <div aria-live="polite" className={cn("pointer-events-auto relative mt-5 flex items-center gap-2 transition-opacity duration-500", up ? "opacity-100" : "opacity-0")}>
              <Link href={`/account/reports/${cur.id}`} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[linear-gradient(#FFEFC4,#E8BE6C_55%,#C08F3E)] px-7 font-display text-[18px] text-[#2A140B] shadow-[0_0_26px_4px_rgba(255,200,105,.45)] active:scale-95">{t.open}<span aria-hidden>→</span></Link>
              <button type="button" onClick={put} className="min-h-12 rounded-full border border-white/40 bg-black/35 px-5 text-[15px]">{t.back}</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
