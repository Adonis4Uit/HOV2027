"use client";
import type { Sign } from "@hov/astro/zodiac";
import { ELEMENT_OF } from "@hov/astro/zodiac";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { useOracle } from "@/components/matrix/OracleProvider";
import { useFeature } from "@/components/ui/SiteUi";
import { dayCard } from "@/lib/day-card";
import { useLiveSky } from "@/lib/offline/live";
import { cn } from "@/lib/cn";
import { personalCycles } from "@/lib/numerology";
import { pickLang } from "@/lib/tarot";
import { track } from "@/lib/track";
import { useMyChart } from "../useMyChart";

const GLYPH: Record<Sign, string> = { aries: "♈", taurus: "♉", gemini: "♊", cancer: "♋", leo: "♌", virgo: "♍", libra: "♎", scorpio: "♏", sagittarius: "♐", capricorn: "♑", aquarius: "♒", pisces: "♓" };
const PAL: Record<string, [string, string, string]> = {
  fire: ["#1c0a10", "#7a1f2b", "#f0a15e"],
  earth: ["#10140d", "#3f5e4a", "#d8b45a"],
  air: ["#0c1330", "#2f4b7c", "#bcd3f0"],
  water: ["#0a1020", "#2b2a5a", "#8fc3d6"],
};
type Tpl = "venus" | "card" | "number" | "sky" | "quote";
const TPLS: Tpl[] = ["venus", "card", "number", "sky", "quote"];
const imgSrc = (x: unknown) => (typeof x === "string" ? x : (x as { src?: string } | null)?.src ?? "");
const rnd = (seed: string) => { let h = 2166136261; for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; };

function fontOf(cls: string) {
  const el = document.createElement("span");
  el.className = cls;
  document.body.appendChild(el);
  const f = getComputedStyle(el).fontFamily;
  el.remove();
  return f || "Georgia, serif";
}
function wrap(g: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, lh: number, maxLines = 6) {
  const words = text.split(/\s+/);
  let line = "", n = 0;
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (g.measureText(next).width > max && line) { g.fillText(line, x, y + n * lh); line = w; n++; if (n >= maxLines) return; } else line = next;
  }
  if (line) g.fillText(line, x, y + n * lh);
}
function sky(g: CanvasRenderingContext2D, W: number, H: number, el: string, seed: string) {
  const [a, b, c] = PAL[el] ?? PAL.water!;
  const grd = g.createLinearGradient(0, 0, W * 0.4, H);
  grd.addColorStop(0, a); grd.addColorStop(0.6, b); grd.addColorStop(1, a);
  g.fillStyle = grd; g.fillRect(0, 0, W, H);
  const glow = g.createRadialGradient(W * 0.5, H * 0.38, 0, W * 0.5, H * 0.38, W * 0.75);
  glow.addColorStop(0, `${c}55`); glow.addColorStop(1, "transparent");
  g.fillStyle = glow; g.fillRect(0, 0, W, H);
  const r = rnd(seed);
  for (let i = 0; i < 220; i++) { g.globalAlpha = 0.25 + r() * 0.7; g.fillStyle = r() > 0.85 ? c : "#fff"; g.beginPath(); g.arc(r() * W, r() * H, r() * 2.4 + 0.4, 0, Math.PI * 2); g.fill(); }
  g.globalAlpha = 1;
  return c;
}
function moon(g: CanvasRenderingContext2D, x: number, y: number, R: number, step: number, color: string) {
  g.save();
  g.fillStyle = "rgba(255,255,255,.12)"; g.beginPath(); g.arc(x, y, R, 0, Math.PI * 2); g.fill();
  const f = (step % 8) / 8; // 0 new · .5 full
  if (f > 0) {
    const waxing = f < 0.5, kx = R * Math.cos(2 * Math.PI * f);
    g.beginPath();
    g.arc(x, y, R, -Math.PI / 2, Math.PI / 2, !waxing);
    g.ellipse(x, y, Math.max(0.01, Math.abs(kx)), R, 0, Math.PI / 2, -Math.PI / 2, waxing ? kx > 0 : kx < 0);
    g.fillStyle = color; g.fill();
  }
  g.restore();
}

/** Studio: 9:16 cards for Instagram Stories and the phone wallpaper of the day, made on the phone, nothing uploaded. */
type Day = { venus: Sign; sun: Sign; moonSign: Sign; moonStep: number; today: string };
export function Studio({ at, ...made }: Day & { at?: string }) {
  const { venus, sun, moonSign, moonStep, today } = useLiveSky<Day>(made, at, (m, now) => { const s = m.skyNow(now), of = (b: string) => s.planets.find((p) => p.body === b)!.sign; return { venus: of("Venus"), sun: of("Sun"), moonSign: of("Moon"), moonStep: s.moon.step, today: new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Warsaw" }).format(now) }; });
  const t = useTranslations("Extras.studio");
  const tS = useTranslations("SignsIn");
  const loc = useLocale();
  const lang = pickLang(loc);
  const storyOn = useFeature("storyCards");
  const wallOn = useFeature("wallpaper");
  const { arcanum } = useOracle();
  const { chart, birth } = useMyChart();
  const [tab, setTab] = useState<"story" | "wall">(storyOn ? "story" : "wall");
  const [tpl, setTpl] = useState<Tpl>("venus");
  const [quote, setQuote] = useState("");
  const [qText, setQText] = useState("");
  useEffect(() => { const id = setTimeout(() => setQText(quote), 450); return () => clearTimeout(id); }, [quote]);
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const myVenus = (chart?.venus?.sign as Sign | undefined) ?? null;
  const card = arcanum(dayCard(today, birth.date || "guest"));
  const cyc = birth.date ? personalCycles(birth.date) : null;

  useEffect(() => {
    let off = false;
    const draw = async () => {
      setBusy(true);
      await document.fonts?.ready;
      const display = fontOf("font-display"), body = fontOf("font-sans");
      const story = tab === "story";
      const W = story ? 1080 : 1170, H = story ? 1920 : 2532;
      const c = canvas.current ?? document.createElement("canvas");
      canvas.current = c; c.width = W; c.height = H;
      const g = c.getContext("2d")!;
      const sign: Sign = story && tpl === "venus" && myVenus ? myVenus : venus;
      const accent = sky(g, W, H, ELEMENT_OF[sign], `${today}|${tab}|${tpl}`);
      g.textAlign = "center"; g.fillStyle = accent;
      g.font = `600 ${W * 0.026}px ${body}`;
      g.fillText("H O U S E   O F   V E N U S", W / 2, H * 0.07);
      const dateTxt = new Intl.DateTimeFormat(loc, { day: "numeric", month: "long", year: "numeric" }).format(new Date(`${today}T12:00:00`));
      if (!story) {
        g.fillStyle = "#fff"; g.globalAlpha = 0.92; g.font = `${W * 0.5}px ${display}`;
        g.fillText(`${GLYPH[venus]}︎`, W / 2, H * 0.52); g.globalAlpha = 1;
        g.font = `italic ${W * 0.06}px ${display}`; g.fillText(t("venusIn", { sign: tS(venus) }), W / 2, H * 0.62);
        g.font = `${W * 0.032}px ${body}`; g.fillStyle = accent; g.fillText(dateTxt.toUpperCase(), W / 2, H * 0.66);
        moon(g, W / 2, H * 0.78, W * 0.05, moonStep, "#f5efe6");
        g.font = `${W * 0.028}px ${body}`; g.fillStyle = "#f5efe6"; g.fillText(t(`moon.${moonStep}`, { sign: tS(moonSign) }), W / 2, H * 0.84);
      } else if (tpl === "card") {
        const im = await new Promise<HTMLImageElement | null>((res) => { const x = new Image(); x.crossOrigin = "anonymous"; x.onload = () => res(x); x.onerror = () => res(null); x.src = imgSrc(card.image); });
        g.font = `${W * 0.034}px ${body}`; g.fillText(t("cardOfDay").toUpperCase(), W / 2, H * 0.15);
        const cw = W * 0.56, ch = cw * 1.5, cx = (W - cw) / 2, cy = H * 0.2;
        g.save(); g.beginPath(); g.roundRect(cx, cy, cw, ch, 28); g.clip(); if (im) g.drawImage(im, cx, cy, cw, ch); else { g.fillStyle = "#222"; g.fillRect(cx, cy, cw, ch); } g.restore();
        g.strokeStyle = accent; g.lineWidth = 4; g.beginPath(); g.roundRect(cx, cy, cw, ch, 28); g.stroke();
        g.fillStyle = "#fff"; const line = `${card.numeral} · ${card.full[lang]}`; g.font = `italic ${W * 0.07}px ${display}`; const wide = g.measureText(line).width; if (wide > W * 0.88) g.font = `italic ${(W * 0.07 * W * 0.88) / wide}px ${display}`; g.fillText(line, W / 2, cy + ch + H * 0.07);
        g.fillStyle = accent; g.font = `${W * 0.032}px ${body}`; g.fillText(card.keywords[lang].join(" · ").toUpperCase(), W / 2, cy + ch + H * 0.11);
      } else if (tpl === "number") {
        g.font = `${W * 0.034}px ${body}`; g.fillText(t("myDay").toUpperCase(), W / 2, H * 0.24);
        g.fillStyle = "#fff"; g.font = `${W * 0.42}px ${display}`; g.fillText(String(cyc?.day ?? "?"), W / 2, H * 0.5);
        g.font = `italic ${W * 0.05}px ${display}`; g.fillText(t("yearN", { n: cyc?.year ?? "?" }), W / 2, H * 0.6);
        g.fillStyle = accent; g.font = `${W * 0.032}px ${body}`; g.fillText(t("monthN", { n: cyc?.month ?? "?" }).toUpperCase(), W / 2, H * 0.65);
      } else if (tpl === "sky") {
        g.font = `${W * 0.034}px ${body}`; g.fillText(t("skyToday").toUpperCase(), W / 2, H * 0.2);
        const rows: [string, string][] = [["☉︎", t("sunIn", { sign: tS(sun) })], ["♀︎", t("venusIn", { sign: tS(venus) })], ["☽︎", t(`moon.${moonStep}`, { sign: tS(moonSign) })]];
        rows.forEach(([gl, txt], i) => {
          const y = H * (0.36 + i * 0.17);
          g.fillStyle = accent; g.font = `${W * 0.12}px ${display}`; g.fillText(gl, W / 2, y);
          g.fillStyle = "#fff"; g.font = `italic ${W * 0.055}px ${display}`; wrap(g, txt, W / 2, y + H * 0.06, W * 0.8, W * 0.065, 2);
        });
      } else if (tpl === "quote") {
        g.fillStyle = "#fff"; g.font = `italic ${W * 0.075}px ${display}`;
        wrap(g, `“${(qText.trim() || t("quoteDefault")).slice(0, 220)}”`, W / 2, H * 0.36, W * 0.8, W * 0.095, 8);
      } else {
        const s = myVenus ?? venus;
        g.font = `${W * 0.034}px ${body}`; g.fillText((myVenus ? t("myVenus") : t("venusToday")).toUpperCase(), W / 2, H * 0.2);
        g.fillStyle = "#fff"; g.font = `${W * 0.5}px ${display}`; g.fillText(`${GLYPH[s]}︎`, W / 2, H * 0.5);
        g.font = `italic ${W * 0.075}px ${display}`; g.fillText(t("venusIn", { sign: tS(s) }), W / 2, H * 0.6);
        g.fillStyle = "#f5efe6"; g.font = `${W * 0.04}px ${display}`; wrap(g, t(`el.${ELEMENT_OF[s]}`), W / 2, H * 0.67, W * 0.78, W * 0.055, 4);
      }
      if (story) { g.fillStyle = "rgba(245,239,230,.75)"; g.font = `${W * 0.028}px ${body}`; g.fillText(`${dateTxt} · houseofvenus.pl`, W / 2, H * 0.94); }
      if (!off) { setUrl(c.toDataURL("image/png")); setBusy(false); }
    };
    void draw();
    return () => { off = true; };
  }, [tab, tpl, qText, venus, sun, moonSign, moonStep, today, myVenus, card.n, cyc?.day, cyc?.month, cyc?.year, lang, loc]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!storyOn && !wallOn) return <p className="text-center text-sm opacity-70">{t("off")}</p>;
  const file = () => `house-of-venus-${tab === "wall" ? "wallpaper" : tpl}-${today}.png`;
  const save = () => { const a = document.createElement("a"); a.href = url; a.download = file(); a.click(); track(tab === "wall" ? "wallpaper" : "storyCards"); };
  const share = async () => {
    try {
      const blob = await (await fetch(url)).blob();
      const f = new File([blob], file(), { type: "image/png" });
      if (navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f] }); track(tab === "wall" ? "wallpaper" : "storyCards"); return; }
    } catch { /* cancelled or not supported */ }
    save();
  };
  const pill = (on: boolean) => cn("inline-flex min-h-10 items-center justify-center rounded-full border px-4 text-center text-[11px] leading-snug", on ? "border-[color:var(--app-gold)] bg-[color:var(--app-gold)]/15" : "border-white/15");
  return (
    <div className="space-y-5">
      {storyOn && wallOn && (
        <div role="tablist" className="grid grid-cols-2 gap-2">
          <button type="button" role="tab" aria-selected={tab === "story"} onClick={() => setTab("story")} className={pill(tab === "story")}>{t("tabStory")}</button>
          <button type="button" role="tab" aria-selected={tab === "wall"} onClick={() => setTab("wall")} className={pill(tab === "wall")}>{t("tabWall")}</button>
        </div>
      )}
      {tab === "story" && (
        <div className="flex flex-wrap justify-center gap-2">
          {TPLS.map((k) => <button key={k} type="button" onClick={() => setTpl(k)} className={pill(tpl === k)}>{t(`tpl.${k}`)}</button>)}
        </div>
      )}
      {tab === "story" && tpl === "quote" && <textarea value={quote} onChange={(e) => setQuote(e.target.value)} maxLength={220} rows={3} placeholder={t("quotePh")} className="w-full rounded-2xl border border-white/15 bg-transparent p-3 text-sm outline-none focus:border-[color:var(--app-gold)]" />}
      {tab === "story" && tpl === "number" && !birth.date && <p className="text-center text-xs opacity-70">{t("needBirth")}</p>}
      {tab === "story" && tpl === "venus" && !myVenus && <p className="text-center text-xs opacity-70">{t("noVenus")}</p>}
      <div className={cn("mx-auto overflow-hidden rounded-3xl border border-white/10 shadow-2xl", tab === "wall" ? "w-[62%] max-w-[260px]" : "w-[70%] max-w-[300px]")}>
        {url ? <img src={url} alt={tab === "wall" ? t("tabWall") : t(`tpl.${tpl}`)} className={cn("block w-full transition-opacity", busy && "opacity-60")} /> : <div className="aspect-[9/16] animate-pulse bg-white/10" />}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" disabled={!url} onClick={() => void share()} className="inline-flex min-h-11 items-center justify-center rounded-full bg-[color:var(--app-gold)] px-4 text-center text-[11px] leading-snug tracking-[0.13em] text-[color:var(--app-bg)] uppercase disabled:opacity-50">{t("share")}</button>
        <button type="button" disabled={!url} onClick={save} className="inline-flex min-h-11 items-center justify-center rounded-full border border-white/20 px-4 text-center text-[11px] leading-snug tracking-[0.13em] uppercase disabled:opacity-50">{t("download")}</button>
      </div>
      {tab === "wall" && <p className="text-center text-xs leading-relaxed opacity-60">{t("wallNote")}</p>}
    </div>
  );
}
