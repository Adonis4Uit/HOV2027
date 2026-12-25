"use client";
/* eslint-disable @next/next/no-img-element */
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Sign } from "@hov/astro/zodiac";
import { Icon } from "@/components/icons/Icon";
import { useFeature, useSiteUi } from "@/components/ui/SiteUi";
import { harmony } from "@/components/venus/VenusCompat";
import { cn } from "@/lib/cn";
import { isSign, nextBirthday, type PassportCard } from "@/lib/passports";
import { PALETTES } from "@/lib/style";

const GLYPH: Record<string, string> = { aries: "♈", taurus: "♉", gemini: "♊", cancer: "♋", leo: "♌", virgo: "♍", libra: "♎", scorpio: "♏", sagittarius: "♐", capricorn: "♑", aquarius: "♒", pisces: "♓" };
const fontOf = () => {
  const probe = document.querySelector(".font-display");
  return { display: probe ? getComputedStyle(probe).fontFamily : "Georgia, serif", sans: getComputedStyle(document.body).fontFamily };
};

/** Every pair among the saved passports, from the most harmonious Venus pair to the most testing one. */
export function AffinityRank({ cards, signsIn }: { cards: PassportCard[]; signsIn: Record<string, string> }) {
  const t = useTranslations("PassportX");
  const tc = useTranslations("VenusCompat");
  const on = useFeature("affinityRank");
  const [all, setAll] = useState(false);
  const pairs = useMemo(() => {
    const v = cards.filter((c) => isSign(c.venus));
    const out: { a: PassportCard; b: PassportCard; score: number; kind: string }[] = [];
    for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) {
      const h = harmony(v[i]!.venus as Sign, v[j]!.venus as Sign);
      out.push({ a: v[i]!, b: v[j]!, ...h });
    }
    return out.sort((x, y) => y.score - x.score);
  }, [cards]);
  if (!on || pairs.length < 2) return null;
  const list = all ? pairs : pairs.slice(0, 6);
  return (
    <section className="rounded-2xl border border-hairline p-5 sm:p-8">
      <p className="text-[11px] tracking-[0.32em] text-gold uppercase">{t("rank.kicker")}</p>
      <h3 className="mt-2 font-display text-[clamp(1.6rem,3vw,2.2rem)] leading-[1.05]">{t("rank.title")}</h3>
      <p className="mt-2 max-w-xl text-sm text-muted">{t("rank.lead", { n: pairs.length })}</p>
      <ol className="mt-6 space-y-2">
        {list.map((p, i) => (
          <li key={`${p.a.id}-${p.b.id}`} className="grid grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-hairline p-3">
            <span className={cn("font-display text-2xl leading-none", i === 0 ? "text-gold" : "text-muted")}>{i + 1}</span>
            <span className="min-w-0">
              <span className="block truncate font-display text-lg leading-tight">{p.a.name} · {p.b.name}</span>
              <span className="block truncate text-[11px] text-muted">{signsIn[p.a.venus!]} + {signsIn[p.b.venus!]} · {tc(`kind.${p.kind}.label` as "kind.twin.label")}</span>
            </span>
            <span className="flex shrink-0 items-center gap-2">
              <span className="hidden h-1.5 w-16 overflow-hidden rounded-full bg-hairline sm:block"><span className="block h-full bg-gold" style={{ width: `${p.score}%` }} /></span>
              <span className="font-mono text-sm">{p.score}%</span>
            </span>
          </li>
        ))}
      </ol>
      {pairs.length > 6 && <button type="button" onClick={() => setAll(!all)} className="mt-4 inline-flex min-h-10 items-center rounded-full border border-hairline px-4 text-[11px] tracking-[0.16em] uppercase transition hover:border-gold">{all ? t("rank.less") : t("rank.all")}</button>}
    </section>
  );
}

type Pos = { sign: string; deg: string; decan: number } | null;
/** What the full (black) printed passport needs beyond the card: degrees, decans, element, place and labels. */
export type FullPassport = {
  place: string | null; element: string; elementKey: string; venus: Pos; sun: Pos; moon: Pos; asc: Pos;
  labels: Record<"passportTitle" | "holder" | "born" | "place" | "issued" | "venus" | "sun" | "moon" | "asc" | "element" | "timeUnknown" | "venusIn" | "decan" | "venusRole" | "sunRole" | "moonRole" | "ascRole" | "archetype" | "palette", string>;
};
const ascii = (x: string) => x.normalize("NFD").replace(/\p{M}/gu, "").replace(/ł/g, "l").replace(/Ł/g, "L").toUpperCase().replace(/[^A-Z0-9]+/g, "<");

/** Opens a printable A4 page of a passport (print or save as PDF from the browser): the full black one, or the simple one. */
export function PrintPassport({ card, signs, signsIn, emblem, archetype, essence, full, className }: { card: PassportCard; signs?: Record<string, string>; signsIn: Record<string, string>; emblem?: string; archetype?: string; essence?: string; full?: FullPassport | null; className?: string }) {
  const t = useTranslations("PassportX");
  const on = useFeature("passportPdf");
  const fullOn = useFeature("passportFull");
  const media = useSiteUi().media;
  const [ask, setAsk] = useState(false);
  if (!on) return null;
  // Both exist: ask which one (the advanced black one first). Only the simple one: print it straight away.
  const go = () => (fullOn && full ? setAsk(true) : run("simple"));
  const run = (kind: "simple" | "full", print = true) => {
    setAsk(false);
    const { display, sans } = fontOf();
    const w = window.open("", "_blank");
    if (!w) return;
    if (kind === "full" && full) { const h = fullHtml(card, full, signs ?? signsIn, signsIn, archetype, essence, emblem, media?.[`passport.${full.elementKey}`], display, sans); w.document.write(print ? h : h.replace(/<script>window\.onload[^<]*<\/script>/, "")); w.document.close(); return; }
    w.document.write(simpleHtml(card, signsIn, emblem, archetype, essence, display, sans, (k, v) => t(k as "print.title", v as { name: string }), print));
    w.document.close();
  };
  return (
    <>
      <button type="button" onClick={go} className={cn("inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-[11px] tracking-[0.16em] uppercase transition", className)}>
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden><path d="M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z" /></svg>
        {t("print.button")}
      </button>
      {ask && <PassportChoice title={t("print.chooseTitle")} name={card.name} onClose={() => setAsk(false)} onPick={(k) => run(k)} />}
    </>
  );
}

/** The simple passport: white A4, born / Venus / Sun / Moon / Rising, the Venus colours and the archetype. */
function simpleHtml(card: PassportCard, signsIn: Record<string, string>, emblem: string | undefined, archetype: string | undefined, essence: string | undefined, display: string, sans: string, t: (k: string, v?: Record<string, string>) => string, print: boolean) {
    const v = isSign(card.venus) ? card.venus : null;
    const pal = v ? PALETTES[v] : [];
    const row = (k: string, val: string | null) => (val ? `<tr><th>${k}</th><td>${val}</td></tr>` : "");
    const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
    const born = new Date(`${card.date}T12:00:00Z`).toLocaleDateString(document.documentElement.lang || undefined, { day: "numeric", month: "long", year: "numeric" });
    return `<!doctype html><html lang="${document.documentElement.lang}"><head><meta charset="utf-8"><title>${esc(t("print.title", { name: card.name }))}</title>
<style>@page{size:A4;margin:14mm}*{box-sizing:border-box}body{margin:0;font-family:${sans};color:#141113;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.p{border:1.5px solid #8A6A33;padding:14mm;min-height:265mm;position:relative}.p:after{content:"";position:absolute;inset:4mm;border:.5px solid #C9A46A}
.k{font-size:10px;letter-spacing:.32em;text-transform:uppercase;color:#8A6A33}h1{font-family:${display};font-weight:400;font-size:44px;margin:10px 0 4px}
.v{font-family:${display};font-style:italic;font-size:26px;color:#7A2E52;margin:0}.top{display:flex;justify-content:space-between;gap:20px;align-items:flex-start}
.em{width:150px;height:150px;border-radius:50%;object-fit:cover;border:1px solid #C9A46A}.g{font-size:64px;color:#8A6A33;line-height:1}
table{border-collapse:collapse;margin-top:24px;width:100%}th{font-weight:400;font-size:10px;letter-spacing:.2em;text-transform:uppercase;color:#8A6A33;text-align:left;width:38%;padding:9px 0;border-bottom:.5px solid #ddd}td{padding:9px 0;border-bottom:.5px solid #ddd;font-size:15px}
.sw{display:flex;gap:10px;margin-top:22px}.sw span{width:42px;height:42px;border-radius:50%;border:1px solid #ccc}.ar{font-family:${display};font-size:24px;margin:26px 0 6px}.es{font-size:14px;line-height:1.6;color:#444;max-width:150mm}
.f{position:absolute;bottom:12mm;left:14mm;right:14mm;display:flex;justify-content:space-between;font-size:9px;letter-spacing:.3em;text-transform:uppercase;color:#8A6A33}</style></head><body>
<div class="p"><div class="top"><div><p class="k">${esc(t("print.kicker"))}</p><h1>${esc(card.name)}</h1>${v ? `<p class="v">${esc(t("print.venus", { sign: signsIn[v] ?? v }))}</p>` : ""}</div>
${emblem ? `<img class="em" src="${new URL(emblem, location.href).href}" alt="">` : `<div class="g">${v ? GLYPH[v] : "♀"}&#xFE0E;</div>`}</div>
<table>${row(t("print.born"), born + (card.time ? ` · ${card.time.slice(0, 5)}` : ""))}${row(t("print.venusRow"), v ? signsIn[v] ?? v : null)}${row(t("print.sun"), card.sun ? signsIn[card.sun] ?? card.sun : null)}${row(t("print.moon"), card.moon ? signsIn[card.moon] ?? card.moon : null)}${row(t("print.asc"), card.asc ? signsIn[card.asc] ?? card.asc : null)}</table>
${pal.length ? `<p class="k" style="margin-top:26px">${esc(t("print.palette"))}</p><div class="sw">${pal.map((h) => `<span style="background:${h}"></span>`).join("")}</div>` : ""}
${archetype ? `<p class="ar">${esc(archetype)}</p>` : ""}${essence ? `<p class="es">${esc(essence)}</p>` : ""}
<div class="f"><span>House of Venus</span><span>houseofvenus.pl</span></div></div>
${print ? `<script>window.onload=function(){setTimeout(function(){window.print()},400)}</script>` : ""}</body></html>`;
}

/** «Open passport»: asks advanced (the page as today) or simple (the white A4 page, opened without printing). */
export function OpenPassport({ href, card, signsIn, emblem, archetype, essence, className, children }: { href: string; card: PassportCard; signsIn: Record<string, string>; emblem?: string; archetype?: string; essence?: string; className?: string; children: React.ReactNode }) {
  const t = useTranslations("PassportX");
  const askOn = useFeature("passportAsk");
  const [ask, setAsk] = useState(false);
  const [simple, setSimple] = useState(false);
  if (!askOn) return <a href={href} className={className}>{children}</a>;
  return (
    <>
      <a href={href} data-nopage="" className={className} onClick={(e) => { e.preventDefault(); setAsk(true); }}>{children}</a>
      {ask && <PassportChoice title={t("print.openTitle")} name={card.name} onClose={() => setAsk(false)} onPick={(k) => { setAsk(false); if (k === "full") window.location.href = href; else setSimple(true); }} />}
      {simple && <SimpleOpen card={card} signsIn={signsIn} emblem={emblem} archetype={archetype} essence={essence} done={() => setSimple(false)} />}
    </>
  );
}

/** Opens the simple passport (white A4) in a new tab without the print dialog. */
function SimpleOpen(p: { card: PassportCard; signsIn: Record<string, string>; emblem?: string; archetype?: string; essence?: string; done: () => void }) {
  const t = useTranslations("PassportX");
  useEffect(() => {
    const w = window.open("", "_blank");
    if (w) {
      const { display, sans } = fontOf();
      w.document.write(simpleHtml(p.card, p.signsIn, p.emblem, p.archetype, p.essence, display, sans, (k, v) => t(k as "print.title", v as { name: string }), false));
      w.document.close();
    }
    p.done();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

/** Which passport: two drawn previews (black advanced, white simple), each a button. */
function PassportChoice({ title, name, onPick, onClose }: { title: string; name: string; onPick: (k: "full" | "simple") => void; onClose: () => void }) {
  const t = useTranslations("PassportX");
  const tile = (k: "full" | "simple") => {
    const dark = k === "full";
    return (
      <button type="button" onClick={() => onPick(k)} className="group flex min-w-0 flex-1 flex-col items-stretch gap-2 rounded-2xl border border-hairline p-3 text-left transition hover:border-gold">
        <span aria-hidden className={cn("relative block aspect-[210/297] w-full overflow-hidden rounded-md border p-[9%]", dark ? "border-[#C9A46A]/50 bg-[#0C0B0D]" : "border-[#8A6A33]/60 bg-white")}>
          <span className={cn("absolute inset-[4%] rounded-sm border", dark ? "border-[#C9A46A]/30" : "border-[#C9A46A]/50")} />
          <span className={cn("block text-[6px] tracking-[0.25em] uppercase", dark ? "text-[#C9A46A]" : "text-[#8A6A33]")}>{dark ? "Venus · passport" : "Venus passport"}</span>
          <span className={cn("mt-1 block truncate font-display text-[13px] leading-tight", dark ? "text-[#EDE6DA]" : "text-[#141113]")}>{name}</span>
          <span className={cn("absolute top-[9%] right-[9%] h-[22%] w-[30%] rounded-full border", dark ? "border-[#C9A46A]/60 bg-[#C9A46A]/15" : "border-[#C9A46A] bg-[#F4ECDD]")} />
          <span className="mt-[28%] block space-y-[5%]">
            {Array.from({ length: dark ? 7 : 5 }).map((_, i) => <span key={i} className={cn("block h-[3px] rounded-full", dark ? "bg-[#EDE6DA]/25" : "bg-black/15")} style={{ width: `${88 - (i % 3) * 14}%` }} />)}
          </span>
          {dark && <span className="absolute right-[9%] bottom-[8%] left-[9%] block space-y-[3px]"><span className="block h-[3px] bg-[#C9A46A]/40" /><span className="block h-[3px] bg-[#C9A46A]/40" /></span>}
          {!dark && <span className="absolute bottom-[14%] left-[9%] flex gap-[4px]">{["#1F2A44", "#3A3A3A", "#6B5A45"].map((c) => <span key={c} className="h-[10px] w-[10px] rounded-full" style={{ background: c }} />)}</span>}
        </span>
        <span className="text-[11px] tracking-[0.2em] uppercase">{t(dark ? "print.full" : "print.simple")}{dark && <span className="ml-1.5 text-gold">· {t("print.default")}</span>}</span>
        <span className="text-xs leading-snug text-muted">{t(dark ? "print.fullD" : "print.simpleD")}</span>
      </button>
    );
  };
  return (
    <div role="dialog" aria-modal className="fixed inset-0 z-[90] flex items-end justify-center bg-black/70 p-3 backdrop-blur-sm sm:items-center" onClick={onClose}>
      <div className="max-h-[94svh] w-full max-w-md overflow-y-auto rounded-2xl border border-hairline bg-bg p-5 text-ink shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <p className="font-display text-2xl leading-tight">{title}</p>
          <button type="button" onClick={onClose} aria-label="×" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-hairline"><Icon name="close" className="h-4 w-4" /></button>
        </div>
        <div className="mt-4 flex gap-3">{tile("full")}{tile("simple")}</div>
      </div>
    </div>
  );
}

/** A 7-second birthday video made in the browser (canvas + MediaRecorder): stars, their Venus sign, their name. */
export function BirthdayVideoButton({ card, signsIn, archetype }: { card: PassportCard; signsIn: Record<string, string>; archetype?: string }) {
  const t = useTranslations("PassportX");
  const on = useFeature("birthdayVideo");
  const [open, setOpen] = useState(false);
  if (!on || !card.date) return null;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-hairline px-3.5 text-[11px] tracking-[0.14em] uppercase transition hover:border-gold hover:text-gold">
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden><rect x="3" y="6" width="13" height="12" rx="2" /><path d="M16 10l5-3v10l-5-3" /></svg>
        {t("video.button")}
      </button>
      {open && <BirthdayVideo card={card} signsIn={signsIn} archetype={archetype} onClose={() => setOpen(false)} />}
    </>
  );
}

function BirthdayVideo({ card, signsIn, archetype, onClose }: { card: PassportCard; signsIn: Record<string, string>; archetype?: string; onClose: () => void }) {
  const t = useTranslations("PassportX");
  const cv = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState<"rec" | "ready" | "none">("rec");
  const [url, setUrl] = useState("");
  const [ext, setExt] = useState("webm");
  const { turns } = nextBirthday(card.date);
  useEffect(() => {
    const c = cv.current;
    if (!c) return;
    const W = 720, H = 1280, DUR = 7000;
    c.width = W; c.height = H;
    const x = c.getContext("2d")!;
    const { display, sans } = fontOf();
    const v = isSign(card.venus) ? card.venus : null;
    const pal = v ? PALETTES[v] : ["#0C0B0D", "#7A2E52", "#C9A46A"];
    const stars = Array.from({ length: 140 }, () => ({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 1.8 + 0.3, p: Math.random() * 6 }));
    const dust = Array.from({ length: 90 }, () => ({ x: Math.random() * W, y: -Math.random() * H, s: 60 + Math.random() * 120, r: Math.random() * 3 + 1, c: Math.random() < 0.5 ? "#C9A46A" : pal[1]! }));
    const ease = (k: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, k)), 3);
    const draw = (ms: number) => {
      const s = ms / 1000;
      const g = x.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, "#07060A"); g.addColorStop(0.55, "#140C16"); g.addColorStop(1, "#07060A");
      x.fillStyle = g; x.fillRect(0, 0, W, H);
      const halo = x.createRadialGradient(W / 2, 470, 10, W / 2, 470, 420);
      halo.addColorStop(0, `${pal[1]}aa`); halo.addColorStop(1, "rgba(0,0,0,0)");
      x.globalAlpha = ease(s / 1.2); x.fillStyle = halo; x.fillRect(0, 0, W, H); x.globalAlpha = 1;
      for (const st of stars) { x.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(s * 1.6 + st.p)); x.fillStyle = "#EDE6DA"; x.beginPath(); x.arc(st.x, st.y, st.r, 0, 7); x.fill(); }
      x.globalAlpha = 1;
      if (s > 3) for (const d of dust) { const y = (d.y + (s - 3) * d.s) % (H + 40); x.fillStyle = d.c; x.globalAlpha = 0.8; x.beginPath(); x.arc(d.x + Math.sin(s * 2 + d.r) * 14, y, d.r, 0, 7); x.fill(); }
      x.globalAlpha = 1;
      x.textAlign = "center";
      // Sign glyph in a gold ring.
      const k1 = ease((s - 0.4) / 1.1);
      x.save(); x.translate(W / 2, 470); x.scale(0.6 + 0.4 * k1, 0.6 + 0.4 * k1); x.globalAlpha = k1;
      x.strokeStyle = "#C9A46A"; x.lineWidth = 2; x.beginPath(); x.arc(0, 0, 150, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k1); x.stroke();
      x.fillStyle = "#C9A46A"; x.font = `400 150px ${display}`; x.fillText(`${v ? GLYPH[v] : "♀"}︎`, 0, 52);
      x.restore();
      x.globalAlpha = 1;
      const k2 = ease((s - 1.6) / 1);
      x.globalAlpha = k2; x.fillStyle = "#C9A46A"; x.font = `500 20px ${sans}`; x.letterSpacing = "8px";
      x.fillText(t("video.kicker").toUpperCase(), W / 2, 150); x.letterSpacing = "0px";
      x.fillStyle = "#EDE6DA"; x.font = `400 92px ${display}`;
      const name = card.name.slice(0, Math.ceil(card.name.length * ease((s - 1.8) / 1.2)));
      x.fillText(name, W / 2, 760, W - 80);
      const k3 = ease((s - 3) / 0.8);
      x.globalAlpha = k3; x.font = `italic 400 54px ${display}`; x.fillStyle = "#E8B7C8";
      x.fillText(t("video.happy", { n: turns }), W / 2, 850, W - 80);
      const k4 = ease((s - 4) / 0.8);
      x.globalAlpha = k4; x.fillStyle = "#C9A46A"; x.font = `italic 400 40px ${display}`;
      if (v) x.fillText(t("video.venus", { sign: signsIn[v] ?? v }), W / 2, 940, W - 80);
      if (archetype) { x.fillStyle = "#EDE6DA"; x.globalAlpha = k4 * 0.75; x.font = `400 26px ${sans}`; x.fillText(archetype, W / 2, 990, W - 120); }
      x.globalAlpha = k4;
      pal.forEach((h, i) => { x.fillStyle = h; x.strokeStyle = "#C9A46A"; x.beginPath(); x.arc(W / 2 + (i - 1) * 70, 1070, 22, 0, 7); x.fill(); x.stroke(); });
      const k5 = ease((s - 5.4) / 0.8);
      x.globalAlpha = k5; x.fillStyle = "#C9A46A"; x.font = `500 18px ${sans}`; x.letterSpacing = "7px";
      x.fillText("HOUSE OF VENUS", W / 2, H - 90); x.letterSpacing = "0px";
      x.globalAlpha = 1;
    };
    const Rec = (window as Window & { MediaRecorder?: typeof MediaRecorder }).MediaRecorder;
    if (!Rec || !c.captureStream) { setState("none"); draw(6500); return; }
    const type = ["video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm"].find((m) => Rec.isTypeSupported?.(m)) ?? "video/webm";
    setExt(type.startsWith("video/mp4") ? "mp4" : "webm");
    const rec = new Rec(c.captureStream(30), { mimeType: type, videoBitsPerSecond: 3_500_000 });
    const parts: Blob[] = [];
    rec.ondataavailable = (e) => e.data.size && parts.push(e.data);
    rec.onstop = () => { setUrl(URL.createObjectURL(new Blob(parts, { type: type.split(";")[0] }))); setState("ready"); };
    let raf = 0, t0 = 0, stop = false;
    const loop = (now: number) => {
      if (!t0) t0 = now;
      const ms = now - t0;
      draw(Math.min(ms, DUR));
      if (ms < DUR + 300 && !stop) raf = requestAnimationFrame(loop);
      else if (rec.state === "recording") rec.stop();
    };
    rec.start();
    raf = requestAnimationFrame(loop);
    return () => { stop = true; cancelAnimationFrame(raf); if (rec.state === "recording") rec.stop(); };
  }, [card, signsIn, archetype, t, turns]);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  const share = async () => {
    if (!url) return;
    const blob = await (await fetch(url)).blob();
    const file = new File([blob], `venus-birthday-${card.name}.${ext}`, { type: blob.type });
    const nav = navigator as Navigator & { canShare?: (d: unknown) => boolean };
    try {
      if (nav.share && nav.canShare?.({ files: [file] })) await nav.share({ files: [file], text: t("video.happy", { n: turns }) });
      else { const a = document.createElement("a"); a.href = url; a.download = file.name; a.click(); }
    } catch { /* cancelled */ }
  };
  return (
    <div role="dialog" aria-modal className="fixed inset-0 z-[90] flex items-end justify-center bg-black/75 p-3 backdrop-blur-sm sm:items-center" onClick={onClose}>
      <div className="max-h-[94svh] w-full max-w-md overflow-y-auto rounded-2xl border border-hairline bg-bg p-5 text-ink shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0"><p className="text-[11px] tracking-[0.24em] text-gold uppercase">{t("video.kicker")}</p><h3 className="mt-1 truncate font-display text-2xl">{card.name}</h3></div>
          <button type="button" onClick={onClose} aria-label="×" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-hairline"><Icon name="close" className="h-4 w-4" /></button>
        </div>
        <div className="mx-auto mt-4 aspect-[9/16] w-full max-w-[280px] overflow-hidden rounded-xl border border-hairline bg-black">
          {state === "ready" && url ? <video src={url} controls autoPlay loop playsInline className="h-full w-full" /> : <canvas ref={cv} className="h-full w-full" />}
        </div>
        <p className="mt-3 text-center text-xs text-muted">{state === "rec" ? t("video.recording") : state === "none" ? t("video.unsupported") : t("video.ready")}</p>
        {state === "ready" && <button type="button" onClick={() => void share()} className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 bg-ink px-5 text-center text-[11px] tracking-[0.2em] text-bg uppercase transition-colors hover:bg-plum">{t("video.share")}</button>}
      </div>
    </div>
  );
}

/** The full printed passport: black, the element's background, every position with degree and decan, the MRZ lines. */
function fullHtml(card: PassportCard, f: FullPassport, signs: Record<string, string>, signsIn: Record<string, string>, archetype: string | undefined, essence: string | undefined, emblem: string | undefined, bg: string | undefined, display: string, sans: string) {
  const esc = (x: string) => x.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
  const L = f.labels;
  const lang = document.documentElement.lang || undefined;
  const born = new Date(`${card.date}T12:00:00Z`).toLocaleDateString(lang, { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });
  const issued = new Date().toLocaleDateString(lang, { day: "2-digit", month: "short", year: "numeric" });
  const pos = (p: Pos) => (p ? `${esc(signs[p.sign] ?? p.sign)} ${esc(p.deg)}` : "—");
  const v = f.venus?.sign ?? card.venus ?? "";
  const [a, b] = L.venusIn.split("{sign}");
  const pal = isSign(v) ? PALETTES[v] : [];
  const pad = (x: string) => (x + "<".repeat(44)).slice(0, 44);
  const l1 = pad(`P<HOV${ascii(card.name)}<<VENUS<${v.toUpperCase()}<${f.venus ? f.venus.deg.split("°")[0]!.padStart(2, "0") : "XX"}`);
  const l2 = pad(`${card.date.replaceAll("-", "")}<SUN${(f.sun?.sign ?? "xxx").slice(0, 3).toUpperCase()}<MOON${(f.moon?.sign ?? "xxx").slice(0, 3).toUpperCase()}<ASC${(f.asc?.sign ?? "xxx").slice(0, 3).toUpperCase()}<${f.elementKey.toUpperCase()}`);
  const abs = (u?: string) => (u ? new URL(u, location.href).href : "");
  const cell = (k: string, val: string) => `<div><dt>${esc(k)}</dt><dd>${val}</dd></div>`;
  const big = (k: string, role: string, p: Pos, gold = false) => `<div class="b"><p class="bk">${esc(k)}</p><p class="br">${esc(role)}</p><p class="bs${gold ? " g" : ""}">${p ? esc(signs[p.sign] ?? p.sign) : "—"}</p>${p ? `<p class="bd">${esc(p.deg)}<br>${esc(L.decan.replace("{n}", String(p.decan)))}</p>` : ""}</div>`;
  return `<!doctype html><html lang="${lang ?? "en"}"><head><meta charset="utf-8"><title>${esc(L.passportTitle)} · ${esc(card.name)}</title>
<style>@page{size:A4;margin:0}*{box-sizing:border-box}html,body{margin:0;background:#0C0B0D;-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font-family:${sans};color:#EDE6DA}.pg{width:210mm;height:297mm;padding:10mm 12mm;display:flex;flex-direction:column;gap:5mm;overflow:hidden}
.card{position:relative;overflow:hidden;border:1px solid rgba(201,164,106,.4);padding:11mm 11mm 9mm;background:#0C0B0D}
.card .bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.7}.card .sh{position:absolute;inset:0;background:linear-gradient(90deg,#0C0B0D 0%,rgba(12,11,13,.82) 45%,rgba(12,11,13,.25) 100%)}
.card .fr{position:absolute;inset:3mm;border:1px solid rgba(201,164,106,.25)}.in{position:relative}
.top{display:flex;justify-content:space-between;align-items:flex-start}.logo{font-family:${display};line-height:.9}.logo small{display:block;font-size:13px;letter-spacing:.12em}.logo span{font-size:38px;letter-spacing:.02em}
.mono{font-family:ui-monospace,Menlo,monospace}.k{font-size:9px;letter-spacing:.32em;text-transform:uppercase;color:#C9A46A;margin:8px 0 0}.em{width:28mm;height:28mm;border-radius:50%;object-fit:cover;border:1px solid rgba(201,164,106,.6)}
.hl{margin-top:9mm;font-size:9px;letter-spacing:.3em;text-transform:uppercase;color:rgba(237,230,218,.5)}.nm{font-family:${display};font-style:italic;font-size:26px;margin:3px 0 0}
h1{font-family:${display};font-weight:400;font-size:50px;line-height:.95;margin:6mm 0 0;letter-spacing:-.01em}h1 em{color:#C9A46A}
dl{display:grid;grid-template-columns:1fr 1fr 1fr;gap:5mm 6mm;margin:8mm 0 0;padding-top:6mm;border-top:1px solid rgba(237,230,218,.15)}dt{font-family:ui-monospace,monospace;font-size:8px;letter-spacing:.28em;text-transform:uppercase;color:rgba(237,230,218,.5)}dd{margin:3px 0 0;font-family:ui-monospace,monospace;font-size:13px}
.mrz{margin-top:8mm;font-family:ui-monospace,monospace;font-size:10.5px;letter-spacing:.2em;color:rgba(237,230,218,.5);white-space:nowrap;overflow:hidden}.mrz p{margin:0;line-height:1.7}
.grid{display:grid;grid-template-columns:1fr 1fr;border-top:1px solid rgba(237,230,218,.15)}.b{padding:4.5mm 0;border-bottom:1px solid rgba(237,230,218,.15)}.b:nth-child(odd){padding-right:6mm}
.bk{margin:0;font-family:ui-monospace,monospace;font-size:9px;letter-spacing:.3em;text-transform:uppercase;color:rgba(237,230,218,.55)}.br{margin:2px 0 0;font-size:12px;color:rgba(237,230,218,.6)}
.bs{margin:2mm 0 0;font-family:${display};font-size:30px;line-height:1}.bs.g{color:#C9A46A;font-style:italic}.bd{margin:2mm 0 0;font-family:ui-monospace,monospace;font-size:13px;line-height:1.5;color:rgba(237,230,218,.85)}
.ar{display:flex;gap:6mm;align-items:center;justify-content:space-between}.ar h2{font-family:${display};font-weight:400;font-size:26px;margin:2px 0 0}.ar p.es{margin:2mm 0 0;font-size:12.5px;line-height:1.6;color:rgba(237,230,218,.75);max-width:120mm}
.sw{display:flex;gap:3mm}.sw span{width:11mm;height:11mm;border-radius:50%;border:1px solid rgba(237,230,218,.25)}
.ft{margin-top:auto;display:flex;justify-content:space-between;font-size:8.5px;letter-spacing:.3em;text-transform:uppercase;color:#C9A46A;border-top:1px solid rgba(201,164,106,.3);padding-top:3mm}</style></head><body><div class="pg">
<section class="card">${bg ? `<img class="bg" src="${abs(bg)}" alt="">` : ""}<div class="sh"></div><div class="fr"></div><div class="in">
<div class="top"><div class="logo"><small>HOUSE OF</small><span>VENUS</span><p class="k mono">${esc(L.passportTitle)}</p></div>${emblem ? `<img class="em" src="${abs(emblem)}" alt="">` : ""}</div>
<p class="hl">${esc(L.holder)}</p><p class="nm">${esc(card.name)}</p>
<h1>${esc(a ?? "")}<em>${esc(signsIn[v] ?? v)}</em>${esc(b ?? "")}</h1>
<dl>${cell(L.born, `${esc(born)}${card.time ? ` · ${esc(String(card.time).slice(0, 5))}` : ` · ${esc(L.timeUnknown)}`}`)}${cell(L.place, esc(f.place ?? "—"))}${cell(L.venus, pos(f.venus))}${cell(L.sun, pos(f.sun))}${cell(L.moon, pos(f.moon))}${cell(L.asc, pos(f.asc))}${cell(L.element, esc(f.element))}${cell(L.issued, esc(issued))}</dl>
<div class="mrz"><p>${esc(l1)}</p><p>${esc(l2)}</p></div></div></section>
<section class="grid">${big(L.venus, L.venusRole, f.venus, true)}${big(L.sun, L.sunRole, f.sun)}${big(L.moon, L.moonRole, f.moon)}${big(L.asc, L.ascRole, f.asc)}</section>
${archetype || pal.length ? `<section class="ar"><div>${archetype ? `<p class="k mono" style="margin:0">${esc(L.archetype)}</p><h2>${esc(archetype)}</h2>` : ""}${essence ? `<p class="es">${esc(essence)}</p>` : ""}</div>${pal.length ? `<div><p class="k mono" style="margin:0 0 2mm">${esc(L.palette)}</p><div class="sw">${pal.map((h) => `<span style="background:${h}"></span>`).join("")}</div></div>` : ""}</section>` : ""}
<div class="ft"><span>House of Venus</span><span>houseofvenus.pl</span></div></div>
<script>window.onload=function(){setTimeout(function(){window.print()},700)}</script></body></html>`;
}
