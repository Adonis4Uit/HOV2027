"use client";
// Idea V18: the outfit machine. Three real cylinders in CSS 3D with the capsule of a Venus (or the member's own wardrobe): lever, button, finger, arrows; one piece can be held.
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useMyChart } from "@/components/hovapp/useMyChart";
import { Icon } from "@/components/icons/Icon";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { CLOSET_TYPES, type ClosetItem, FABRIC_GROUPS } from "@/lib/closet";
import { garmentOf, maskOf } from "@/lib/garments";
import { capsuleReels, closetReels, type Ink, isDark, lookPicture, moodOf, type Piece } from "@/lib/look-machine";
import { supabaseBrowser } from "@/lib/supabase/client";
import { swatchStyle } from "@/lib/venus-traits";

const KEY = "hov.looks.v1", MAX = 12;
type Saved = { s: Sign; own?: boolean; p: string[] };
const readSaved = (): Saved[] => { try { const x = JSON.parse(localStorage.getItem(KEY) ?? "[]") as Saved[]; return Array.isArray(x) ? x.filter((y) => Array.isArray(y.p) && y.p.length === 3) : []; } catch { return []; } };
const calm = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const mod = (n: number, m: number) => ((n % m) + m) % m;
const TYPES = new Set<string>(Object.values(CLOSET_TYPES).flat()), FABRICS = new Set<string>([...Object.values(FABRIC_GROUPS).flat(), "other"]);

/** A garment drawn by us and filled with the real fabric of the sign; a piece of the wardrobe shows its own photo. */
export function Garment({ p, className }: { p: Piece; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  if (p.thumb) return <img src={p.thumb} alt="" draggable={false} className={cn("rounded-[14%] object-cover", className)} />;
  const d = garmentOf(p.type, p.kind), m = maskOf(d);
  return <span aria-hidden className={cn("relative block", className)}><span className="absolute inset-0" style={{ ...swatchStyle(p.ink), maskImage: m, WebkitMaskImage: m, maskSize: "100% 100%", WebkitMaskSize: "100% 100%" }} /><svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full overflow-visible" fill="none" strokeLinecap="round" strokeLinejoin="round"><path d={d.b} stroke="rgba(20,10,16,.32)" strokeWidth=".7" /><path d={d.l} stroke={isDark(p.ink.hex) ? "rgba(255,255,255,.6)" : "rgba(20,10,16,.5)"} strokeWidth="1.2" /></svg></span>;
}

/** One cylinder. `to` is the step it must reach (it only grows or shrinks; the piece in front is step mod number of pieces). */
function Reel({ list, to, ms, onStop, onNudge, label, up, down }: { list: Piece[]; to: number; ms: number; onStop: () => void; onNudge: (to: number) => void; label: string; up: string; down: string }) {
  const box = useRef<HTMLDivElement>(null), drum = useRef<HTMLDivElement>(null), pos = useRef(to), raf = useRef(0), drag = useRef<{ y: number; p: number; id: number } | null>(null), end = useRef(onStop);
  const L = list.length, N = L * Math.ceil(9 / L), step = 360 / N, R = 50 / Math.tan(Math.PI / N);
  useEffect(() => { end.current = onStop; });
  const paint = useCallback(() => { if (drum.current) drum.current.style.transform = `translateZ(${-R}cqw) rotateX(${-pos.current * step}deg)`; }, [R, step]);
  useEffect(() => { pos.current = Math.round(pos.current); paint(); }, [paint]);
  useEffect(() => {
    cancelAnimationFrame(raf.current);
    const from = pos.current, dist = to - from;
    if (Math.abs(dist) < 0.001) return;
    if (!ms || calm()) { pos.current = to; paint(); end.current(); return; }
    const t0 = performance.now(), back = Math.abs(dist) > 3 ? 0.22 : 0.08;
    const tick = (now: number) => {
      // Fast at first, slow at the end, then a small swing as the wheel settles.
      const x = Math.min(1, (now - t0) / ms), e = 1 - (1 - x) ** 3.2, swing = x > 0.72 ? Math.sin(((x - 0.72) / 0.28) * Math.PI) * back * Math.sign(dist) : 0;
      pos.current = from + dist * e + swing; paint();
      if (x < 1) raf.current = requestAnimationFrame(tick); else { pos.current = to; paint(); end.current(); }
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [to, ms, paint]);
  const h = () => box.current?.clientWidth ?? 100;
  const drop = (e: React.PointerEvent) => { const d = drag.current; if (!d || d.id !== e.pointerId) return; drag.current = null; const moved = Math.abs(e.clientY - d.y) > 6; onNudge(moved ? Math.round(pos.current) : Math.round(d.p)); };
  return (
    <div role="group" aria-label={label} className="relative">
      <div ref={box} className="relative aspect-[10/17] cursor-grab touch-pan-x overflow-hidden rounded-[16px] bg-[#F4ECDF] shadow-[inset_0_0_0_1px_rgba(201,164,106,.7)] select-none [container-type:inline-size] active:cursor-grabbing sm:rounded-[22px]"
        style={{ perspective: "900px" }}
        onPointerDown={(e) => { cancelAnimationFrame(raf.current); drag.current = { y: e.clientY, p: pos.current, id: e.pointerId }; e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerMove={(e) => { const d = drag.current; if (!d || d.id !== e.pointerId) return; pos.current = d.p + (e.clientY - d.y) / h(); paint(); }}
        onPointerUp={drop} onPointerCancel={drop}>
        <div ref={drum} className="absolute inset-x-0 top-1/2 h-0 [transform-style:preserve-3d] [will-change:transform]">
          {Array.from({ length: N }, (_, k) => <div key={k} className="absolute inset-x-0 grid place-items-center border-y border-[#C9A46A]/25 bg-[#F4ECDF] [backface-visibility:hidden]" style={{ height: "100cqw", top: "-50cqw", transform: `rotateX(${k * step}deg) translateZ(${R}cqw)` }}><Garment p={list[k % L]!} className="h-[82%] w-[82%]" /></div>)}
        </div>
        {/* The round of the wheel: shadow above and below, light in the middle; two gold lines mark the piece that counts. */}
        <span aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(38,12,30,.82)_0%,rgba(38,12,30,.3)_17%,transparent_31%,transparent_69%,rgba(38,12,30,.3)_83%,rgba(38,12,30,.82)_100%)]" />
        <span aria-hidden className="pointer-events-none absolute inset-x-0 top-1/2 h-[100cqw] -translate-y-1/2 border-y border-[#C9A46A]" />
      </div>
      <button type="button" aria-label={up} onClick={() => onNudge(Math.round(to) + 1)} className="absolute inset-x-0 top-0 grid h-11 place-items-center text-[#F0DDB4]"><Icon name="arrow" className="h-5 w-5 -rotate-90" /></button>
      <button type="button" aria-label={down} onClick={() => onNudge(Math.round(to) - 1)} className="absolute inset-x-0 bottom-0 grid h-11 place-items-center text-[#F0DDB4]"><Icon name="arrow" className="h-5 w-5 rotate-90" /></button>
    </div>
  );
}

const DARK = "bg-[radial-gradient(120%_90%_at_85%_0%,#3a1230_0%,#160d14_60%)] text-[#F3E9DD]";
export function LookMachine({ colours, signs, signsIn, shop, app }: { colours: Record<Sign, Ink[]>; signs: Record<string, string>; signsIn: Record<string, string>; shop: boolean; app?: boolean }) {
  const t = useTranslations("LookMachine"), tc = useTranslations("Closet"), { user } = useAuth(), { chart } = useMyChart();
  const [sign, setSign] = useState<Sign>("libra"), [chosen, setChosen] = useState(false), [own, setOwn] = useState(false), [items, setItems] = useState<ClosetItem[] | null>(null);
  const [to, setTo] = useState([0, 0, 0]), [ms, setMs] = useState([0, 0, 0]), [hold, setHold] = useState([false, false, false]), [run, setRun] = useState([false, false, false]), [pull, setPull] = useState(false), [spun, setSpun] = useState(false);
  const [saved, setSaved] = useState<Saved[]>([]), [busy, setBusy] = useState(false), [canShare, setCanShare] = useState(false), head = useRef<HTMLHeadingElement>(null);

  useEffect(() => { setSaved(readSaved()); setCanShare(!!navigator.canShare && navigator.canShare({ files: [new File(["x"], "x.png", { type: "image/png" })] })); const q = new URLSearchParams(location.search).get("sign") as Sign | null; if (q && SIGNS.includes(q)) { setSign(q); setChosen(true); } }, []);
  useEffect(() => { if (!chosen && chart?.venus.sign) setSign(chart.venus.sign as Sign); }, [chart, chosen]);
  useEffect(() => { if (!user) { setItems(null); setOwn(false); return; } void supabaseBrowser().from("closet_items" as never).select("id,name,kind,type,colors,fabric,thumb").then(({ data }) => setItems((data as unknown as ClosetItem[] | null) ?? [])); }, [user]);

  const mine = useMemo(() => closetReels(items ?? []), [items]), ready = mine.every((r) => r.length > 0), reels = useMemo(() => (own && ready ? mine : capsuleReels(sign, colours[sign])), [own, ready, mine, sign, colours]);
  const at = reels.map((r, i) => mod(Math.round(to[i]!), r.length)), look = reels.map((r, i) => r[at[i]!]!) as [Piece, Piece, Piece], total = reels.reduce((a, r) => a * r.length, 1), number = at[0]! + at[1]! * reels[0]!.length + at[2]! * reels[0]!.length * reels[1]!.length + 1, moving = run.some(Boolean);
  const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1), first = (x: string) => x.split(",")[0]!;
  const nameOf = (p: Piece) => p.name || (p.type ? (TYPES.has(p.type) ? cap(first(tc(`types.${p.type}` as "types.shirt"))) : cap(p.type)) : tc(`kinds.${p.kind}`));
  const infoOf = (p: Piece) => [p.ink.name, p.fabric ? (FABRICS.has(p.fabric) ? first(tc(`fabrics.${p.fabric}` as "fabrics.silk")).toLowerCase() : p.fabric) : ""].filter(Boolean).join(", ");
  const mood = moodOf(look.map((p) => p.ink.hex)), dress = look[1].kind === "dress", note = dress ? (look[0].kind === "outer" ? "dressOuter" : "dressTop") : look[0].kind === "outer" ? "outer" : null;
  const isSaved = saved.some((x) => x.s === sign && !!x.own === own && x.p.join() === look.map((p) => p.id).join());

  const spin = () => {
    if (moving) return;
    const free = hold.every(Boolean) ? [false, false, false] : hold; if (hold.every(Boolean)) setHold(free);
    // Each wheel lands on a piece chosen by chance, never the one it already shows when there is another.
    const next = to.map((v, i) => { if (free[i]) return v; const L = reels[i]!.length, now = mod(v, L), d = L > 1 ? 1 + Math.floor(Math.random() * (L - 1)) : 0; return v + L * Math.ceil((11 + i * 7) / L) + mod(now + d, L) - now; });
    setSpun(true); setPull(true); setTimeout(() => setPull(false), 420);
    setRun(free.map((h) => !h)); setMs([1500, 2150, 2850]); setTo(next);
  };
  const stop = (i: number) => { setRun((r) => { if (!r[i]) return r; const n = [...r]; n[i] = false; return n; }); if (run[i]) try { navigator.vibrate?.(10); } catch { /* not there */ } };
  const nudge = (i: number, v: number) => { setRun((r) => r.map((x, j) => (j === i ? false : x))); setMs((m) => m.map((x, j) => (j === i ? 340 : x))); setTo((a) => a.map((x, j) => (j === i ? (v === x ? v + 1e-6 : v) : x))); };
  const pick = (s: Sign) => { setChosen(true); setOwn(false); setSign(s); setHold([false, false, false]); setRun([false, false, false]); setMs([0, 0, 0]); setTo([0, 0, 0]); setSpun(false); };
  const store = (n: Saved[]) => { setSaved(n); try { localStorage.setItem(KEY, JSON.stringify(n)); } catch { /* storage blocked */ } };
  const keep = () => store(isSaved ? saved.filter((x) => !(x.s === sign && !!x.own === own && x.p.join() === look.map((p) => p.id).join())) : [{ s: sign, ...(own ? { own: true } : {}), p: look.map((p) => p.id) }, ...saved].slice(0, MAX));
  const piecesOf = (x: Saved) => { const r = x.own ? mine : capsuleReels(x.s, colours[x.s]); const p = x.p.map((id, i) => r[i]?.find((y) => y.id === id)); return p.every(Boolean) ? (p as Piece[]) : null; };
  const wear = (x: Saved) => { const r = x.own ? mine : capsuleReels(x.s, colours[x.s]); setChosen(true); setSign(x.s); setOwn(!!x.own); setHold([false, false, false]); setMs([0, 0, 0]); setSpun(true); setTo(x.p.map((id, i) => Math.max(0, r[i]!.findIndex((y) => y.id === id)))); head.current?.scrollIntoView({ behavior: calm() ? "auto" : "smooth", block: "start" }); };
  const picture = async (share: boolean) => {
    setBusy(true);
    try {
      const c = await lookPicture({ pieces: look, names: look.map((p) => [nameOf(p), infoOf(p) || tc(`kinds.${p.kind}`)]), title: t(`mood.${mood}.t`), sign: own ? t("mine") : t("venusIn", { sign: signsIn[sign]! }), glyph: own ? "♀" : `${String.fromCodePoint(0x2648 + SIGNS.indexOf(sign))}\uFE0E`, font: getComputedStyle(head.current!).fontFamily });
      const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/png")); if (!blob) return;
      const file = new File([blob], `house-of-venus-look-${own ? "mine" : sign}-${number}.png`, { type: "image/png" });
      if (share) await navigator.share({ files: [file], title: t("title") }); else { const a = document.createElement("a"), u = URL.createObjectURL(blob); a.href = u; a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); }
    } catch { /* closed by the visitor */ } finally { setBusy(false); }
  };

  const line = app ? "border-white/15" : "border-hairline", names = [t("reel.0"), t("reel.1"), t("reel.2")], quiet = "inline-flex min-h-12 items-center gap-2.5 text-[16px] underline decoration-gold/60 underline-offset-[6px] hover:text-gold";
  return (
    <div>
      <div className={cn("rounded-[26px] p-3.5 pt-6 sm:p-8 lg:p-12", DARK)}>
        <h1 ref={head} className="scroll-mt-28 px-2 font-display text-[clamp(2.7rem,9vw,5.2rem)] leading-[0.93] sm:px-0">{t("title")}</h1>
        <p className="mt-4 max-w-xl px-2 text-[17.5px] leading-relaxed text-white/80 sm:px-0">{t("lead")}</p>

        <div role="group" aria-label={t("pick")} className="mt-7 grid grid-cols-6 gap-1.5 sm:gap-2 md:grid-cols-12">{SIGNS.map((s) => <button key={s} type="button" aria-pressed={!own && s === sign} aria-label={signs[s]} title={signs[s]} onClick={() => pick(s)} className={cn("grid min-h-12 place-items-center rounded-2xl border transition-colors", !own && s === sign ? "border-[#C9A46A] bg-[#C9A46A]/20" : "border-white/20 hover:border-[#C9A46A]")}><SignGlyph sign={s} variant="line" className="h-6 w-6 text-[#D9B36A]" /></button>)}</div>
        <div className="mt-4 flex min-h-12 flex-wrap items-center justify-between gap-x-6 gap-y-1 px-2 sm:px-0"><p className="font-display text-[clamp(1.5rem,5vw,2.1rem)] leading-tight text-[#E8CB8F]">{own ? t("mine") : t("venusIn", { sign: signsIn[sign]! })}</p>{user && items && (ready ? <button type="button" onClick={() => { setOwn((x) => !x); setHold([false, false, false]); setMs([0, 0, 0]); setTo([0, 0, 0]); setSpun(false); }} className="min-h-12 text-[16px] underline decoration-[#C9A46A] underline-offset-[6px]">{own ? t("toCapsule") : t("toMine")}</button> : <Link href={app ? "/hovapp/closet" : "/account/closet"} className="inline-flex min-h-12 items-center text-[16px] leading-snug underline decoration-[#C9A46A] underline-offset-[6px]">{t("needMore")}</Link>)}</div>

        <div className="mt-5 grid gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-14">
          <div>
            <div className="relative sm:pr-20">
              <div className="grid grid-cols-3 gap-2 sm:gap-4">{reels.map((r, i) => (
                <div key={`${own ? "own" : sign}-${i}`} className="min-w-0">
                  <p className="mb-2 truncate text-center text-[15px] text-white/75">{names[i]}</p>
                  <Reel list={r} to={to[i]!} ms={ms[i]!} onStop={() => stop(i)} onNudge={(v) => nudge(i, v)} label={names[i]!} up={t("next", { x: names[i]! })} down={t("prev", { x: names[i]! })} />
                  <button type="button" aria-pressed={hold[i]} onClick={() => setHold((h) => h.map((x, j) => (j === i ? !x : x)))} className={cn("mt-2.5 inline-flex min-h-12 w-full items-center justify-center gap-1.5 rounded-full border px-1 text-[15px] leading-none transition-colors sm:text-[16px]", hold[i] ? "border-[#C9A46A] bg-[#C9A46A] text-[#1A0A14]" : "border-white/25 hover:border-[#C9A46A]")}><Icon name="lock" className="h-4 w-4 shrink-0" />{hold[i] ? t("held") : t("hold")}</button>
                </div>
              ))}</div>
              {/* The lever: the same as the button, for who has room for it. */}
              <button type="button" tabIndex={-1} aria-hidden onClick={spin} className="absolute top-8 right-0 hidden h-[62%] w-14 sm:block"><span className="absolute top-1/2 left-1/2 h-20 w-7 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[linear-gradient(90deg,#8a6a36,#F0DDB4_45%,#8a6a36)]" /><span className="absolute inset-x-0 top-0 h-1/2 origin-bottom transition-transform duration-300 ease-out motion-reduce:transition-none" style={{ transform: pull ? "scaleY(-0.8)" : "none" }}><span className="absolute inset-y-4 left-1/2 w-2.5 -translate-x-1/2 rounded-full bg-[linear-gradient(90deg,#9b7a42,#F6E7C4_45%,#9b7a42)]" /><span className="absolute top-0 left-1/2 h-12 w-12 -translate-x-1/2 rounded-full bg-[radial-gradient(circle_at_32%_28%,#FF9DB6,#B01E4E_48%,#4E0B22)] shadow-[0_8px_18px_rgba(0,0,0,.45)]" /></span></button>
            </div>
            <button type="button" onClick={spin} disabled={moving} className="mt-4 inline-flex min-h-16 w-full items-center justify-center rounded-full bg-[#C9A46A] px-6 font-display text-[1.7rem] leading-none text-[#1A0A14] transition-[background-color,transform] hover:bg-[#d8b67e] active:scale-[0.985] disabled:opacity-60">{moving ? t("spinning") : spun ? t("again") : t("spin")}</button>
          </div>

          <div aria-live="polite" aria-busy={moving} className="relative flex min-w-0 flex-col px-2 pb-3 sm:px-0">
            {mood === "trio" && spun && !moving && !calm() && <span aria-hidden className="pointer-events-none absolute top-10 left-1/3">{Array.from({ length: 14 }, (_, i) => <span key={`${number}-${i}`} className="hov-lm-spark absolute h-2 w-2 rounded-full bg-[#F0DDB4]" style={{ "--a": `${i * 25.7}deg`, "--d": `${70 + (i % 4) * 34}px` } as React.CSSProperties} />)}</span>}
            <p className="text-[15px] text-white/65 tabular-nums">{t("count", { n: number, all: total })}</p>
            <h2 className={cn("mt-1 font-display text-[clamp(2rem,6.4vw,3rem)] leading-[1] transition-opacity duration-300", moving && "opacity-30")}>{t(`mood.${mood}.t`)}</h2>
            <p className={cn("mt-3 text-[17px] leading-relaxed text-white/80 transition-opacity duration-300", moving && "opacity-30")}>{t(`mood.${mood}.x`)}</p>
            <ul className={cn("mt-5 transition-opacity duration-300", moving && "opacity-30")}>{look.map((p, i) => <li key={i} className="grid grid-cols-[3.5rem_minmax(0,1fr)] items-center gap-4 border-t border-white/15 py-3"><span className="h-14 w-14 rounded-full border border-white/25" style={p.thumb ? { backgroundImage: `url("${p.thumb}")`, backgroundSize: "cover", backgroundPosition: "center" } : swatchStyle(p.ink)} /><span className="min-w-0"><span className="block font-display text-[23px] leading-tight">{nameOf(p)}</span><span className="mt-0.5 block text-[15.5px] leading-snug text-white/70">{[tc(`kinds.${p.kind}`), infoOf(p)].filter(Boolean).join(" · ")}</span></span></li>)}</ul>
            {note && <p className={cn("border-t border-white/15 pt-4 font-display text-[21px] leading-snug text-[#E8CB8F] italic transition-opacity duration-300", moving && "opacity-30")}>{t(`note.${note}`)}</p>}
            <div className="mt-6 grid grid-cols-2 gap-2.5"><button type="button" aria-pressed={isSaved} disabled={moving} onClick={keep} className={cn("inline-flex min-h-13 items-center justify-center gap-2 rounded-full border px-3 text-[16px] transition-colors disabled:opacity-50", isSaved ? "border-[#C9A46A] bg-[#C9A46A] text-[#1A0A14]" : "border-white/30 hover:border-[#C9A46A]")}><Icon name={isSaved ? "check" : "heart"} className="h-5 w-5 shrink-0" />{isSaved ? t("saved") : t("save")}</button><button type="button" disabled={busy || moving} onClick={() => void picture(canShare)} className="inline-flex min-h-13 items-center justify-center gap-2 rounded-full border border-white/30 px-3 text-[16px] transition-colors hover:border-[#C9A46A] disabled:opacity-50"><Icon name={canShare ? "external" : "camera"} className="h-5 w-5 shrink-0" />{canShare ? t("share") : t("picture")}</button></div>
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-x-9 gap-y-1">{shop && !own && <Link href={`/shop?venus=${sign}`} className={quiet}>{t("shop")}<Icon name="arrow" className="h-4 w-4 text-gold" /></Link>}<Link href={`${app ? "/hovapp" : ""}/venus/${sign}/looks#capsule`} className={quiet}>{t("capsule", { sign: signsIn[sign]! })}<Icon name="arrow" className="h-4 w-4 text-gold" /></Link></div>

      {saved.some(piecesOf) && <section className="mt-14 md:mt-20"><h2 className="font-display text-[clamp(2rem,5.6vw,3.2rem)] leading-[1]">{t("savedT")}</h2><p className="mt-3 text-[17px] opacity-75">{t("savedX")}</p>
        <ul className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 lg:gap-5">{saved.map((x, i) => { const ps = piecesOf(x); return ps ? (
          <li key={`${x.s}-${x.p.join()}`} className="relative"><button type="button" onClick={() => wear(x)} className={cn("block w-full rounded-[22px] border p-4 pt-12 text-left transition-colors hover:border-gold", line)}><span className="grid grid-cols-2 items-center gap-x-2">{ps.map((p, j) => <Garment key={j} p={p} className={cn("aspect-square w-full", j === 2 && "col-span-2 mx-auto !w-1/2")} />)}</span><span className="mt-4 block font-display text-[20px] leading-tight">{x.own ? t("mine") : signs[x.s]}</span><span className="mt-1 block text-[14.5px] leading-snug opacity-70">{ps.map(nameOf).join(", ")}</span></button>{!x.own && <SignGlyph sign={x.s} variant="line" className="pointer-events-none absolute top-4 left-4 h-5 w-5 text-gold" />}<button type="button" aria-label={t("remove")} title={t("remove")} onClick={() => store(saved.filter((_, j) => j !== i))} className="absolute top-0.5 right-0.5 grid h-11 w-11 place-items-center opacity-65 hover:opacity-100"><Icon name="close" className="h-4 w-4" /></button></li>
        ) : null; })}</ul></section>}
    </div>
  );
}
