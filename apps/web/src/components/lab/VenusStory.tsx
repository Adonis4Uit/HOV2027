"use client";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { ELEMENT_OF } from "@hov/astro/zodiac";
import { decanOf, SCENT } from "@/lib/lab";
import { PALETTES } from "@/lib/style";
import { useLabChart } from "./useLabChart";

const GLYPH: Record<string, string> = { aries: "♈", taurus: "♉", gemini: "♊", cancer: "♋", leo: "♌", virgo: "♍", libra: "♎", scorpio: "♏", sagittarius: "♐", capricorn: "♑", aquarius: "♒", pisces: "♓" };
const BG: Record<string, [string, string]> = { fire: ["#3A0D12", "#0E0608"], earth: ["#1F2416", "#0A0B07"], air: ["#1B2330", "#07090D"], water: ["#0F1D33", "#05070C"] };

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number) {
  const out: string[] = [];
  let line = "";
  for (const w of text.split(/\s+/)) {
    const next = line ? `${line} ${w}` : w;
    if (ctx.measureText(next).width > max && line) { out.push(line); line = w; } else line = next;
  }
  if (line) out.push(line);
  return out;
}

/**
 * "My Venus DNA": a vertical 1080×1920 card for Instagram and TikTok stories, drawn in the browser from the Venus
 * sign (archetype, essence, colours, fabrics, perfume notes). Nothing is uploaded: the picture is saved or shared.
 */
export function VenusStory({ signs }: { signs: Record<string, string> }) {
  const t = useTranslations("Lab");
  const ts = useTranslations("Style"), lang = useLocale();
  const { pts, ready } = useLabChart();
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const blob = useRef<Blob | null>(null), turn = useRef(0);
  const sign = pts.venus;

  const draw = async () => {
    // Two drawings may be on their way (the sign changed while the first was being made): only the last one is shown.
    const me = ++turn.current;
    setBusy(true);
    try {
      const probe = document.querySelector(".font-display");
      const display = probe ? getComputedStyle(probe).fontFamily : "Georgia, serif";
      const sans = getComputedStyle(document.body).fontFamily;
      await document.fonts?.ready;
      const W = 1080, H = 1920;
      const c = document.createElement("canvas");
      c.width = W;
      c.height = H;
      const x = c.getContext("2d")!;
      const [b1, b2] = BG[ELEMENT_OF[sign]]!;
      const g = x.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, b1);
      g.addColorStop(1, b2);
      x.fillStyle = g;
      x.fillRect(0, 0, W, H);
      const pal = PALETTES[sign];
      pal.forEach((col, i) => {
        const r = x.createRadialGradient(W * (0.15 + i * 0.35), H * (0.2 + i * 0.3), 0, W * (0.15 + i * 0.35), H * (0.2 + i * 0.3), 620);
        r.addColorStop(0, `${col}66`);
        r.addColorStop(1, `${col}00`);
        x.fillStyle = r;
        x.fillRect(0, 0, W, H);
      });
      const GOLD = "#D9B877", INK = "#F3ECE0";
      x.strokeStyle = `${GOLD}66`;
      x.lineWidth = 2;
      x.strokeRect(48, 48, W - 96, H - 96);
      x.fillStyle = `${GOLD}22`;
      x.font = `900px ${display}`;
      x.textAlign = "center";
      x.fillText(`${GLYPH[sign]}︎`, W / 2, 980);
      x.fillStyle = GOLD;
      x.font = `500 26px ${sans}`;
      x.letterSpacing = "12px";
      x.fillText("MY VENUS DNA", W / 2, 190);
      x.letterSpacing = "0px";
      x.fillStyle = INK;
      x.font = `400 150px ${display}`;
      x.fillText(signs[sign] ?? sign, W / 2, 400);
      x.font = `italic 400 58px ${display}`;
      x.fillStyle = GOLD;
      x.fillText(ts(`${sign}.archetype`), W / 2, 490);
      if (name.trim()) {
        x.font = `400 30px ${sans}`;
        x.fillStyle = `${INK}BB`;
        x.fillText(name.trim() + (pts.degree !== null ? ` · ${Math.floor(pts.degree)}° · ${t("decans.n", { n: decanOf(pts.degree) + 1 })}` : ""), W / 2, 560);
      }
      x.fillStyle = INK;
      x.font = `400 44px ${display}`;
      const essence = wrap(x, ts(`${sign}.essence`), W - 240).slice(0, 5);
      // The three rows are measured first and everything stands above the address: long words (Italian, Polish) never run over it.
      x.font = `400 38px ${display}`;
      const rows = ([[t("story.fabrics"), ts(`${sign}.fabrics`)], [t("story.signature"), ts(`${sign}.signature`)], [t("story.scent"), SCENT[sign].map((n) => t(`notes.${n}`)).join(" · ")]] as [string, string][])
        .map(([k, v]) => ({ k, lines: wrap(x, v, W - 220).slice(0, 2) }));
      const tall = rows.reduce((n, r) => n + 80 + r.lines.length * 46, 0) - 72;
      let y = Math.min(1400, H - 188 - tall);
      const dots = y - 180;
      x.font = `400 44px ${display}`;
      const first = Math.min(760, dots - 130 - (essence.length - 1) * 62);
      essence.forEach((l, i) => x.fillText(l, W / 2, first + i * 62));
      pal.forEach((col, i) => {
        x.beginPath();
        x.arc(W / 2 + (i - 1) * 170, dots, 66, 0, Math.PI * 2);
        x.fillStyle = col;
        x.fill();
        x.strokeStyle = `${INK}55`;
        x.stroke();
      });
      for (const { k, lines } of rows) {
        x.font = `500 22px ${sans}`;
        x.letterSpacing = "8px";
        x.fillStyle = GOLD;
        x.fillText(k.toUpperCase(), W / 2, y);
        x.letterSpacing = "0px";
        x.font = `400 38px ${display}`;
        x.fillStyle = INK;
        lines.forEach((l, i) => x.fillText(l, W / 2, y + 54 + i * 46));
        y += 80 + lines.length * 46;
      }
      x.font = `500 22px ${sans}`;
      x.letterSpacing = "9px";
      x.fillStyle = GOLD;
      x.fillText("HOUSEOFVENUS.PL", W / 2, H - 110);
      x.letterSpacing = "0px";
      const b = await new Promise<Blob | null>((r) => c.toBlob(r, "image/png"));
      if (!b || me !== turn.current) return;
      blob.current = b;
      setUrl((old) => { if (old) URL.revokeObjectURL(old); return URL.createObjectURL(b); });
    } finally {
      if (me === turn.current) setBusy(false);
    }
  };
  // Not before we know whose Venus it is: a member must never see the card of the example.
  useEffect(() => { if (ready) void draw(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [sign, ready, lang]);
  useEffect(() => () => { turn.current += 1; }, []);
  const save = async () => {
    if (!blob.current) return;
    const file = new File([blob.current], `venus-dna-${sign}.png`, { type: "image/png" });
    const nav = navigator as Navigator & { canShare?: (d: { files: File[] }) => boolean };
    if (matchMedia("(pointer: coarse)").matches && nav.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: "My Venus DNA" }).catch(() => {});
    else {
      const a = document.createElement("a");
      a.href = url;
      a.download = file.name;
      a.click();
    }
  };
  return (
    <section id="story" className="grid items-center gap-10 lg:grid-cols-[minmax(0,300px)_1fr]">
      <div className="relative mx-auto aspect-[9/16] w-full max-w-[300px] overflow-hidden rounded-[28px] border border-hairline bg-[#0C0B0D] shadow-[0_40px_80px_-40px_rgba(0,0,0,.6)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {!url && <span aria-hidden className="absolute inset-0 animate-pulse bg-white/5" />}
        {url && <img src={url} alt="My Venus DNA" className="h-full w-full object-cover" />}
      </div>
      <div>
        <p className="text-[11px] tracking-[0.24em] text-gold uppercase">{t("story.kicker")}</p>
        <h2 className="mt-3 font-display text-[clamp(2rem,4.4vw,3.4rem)] leading-[0.98]">{t("story.title")}</h2>
        <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-muted">{t("story.lead")}</p>
        <label className="mt-6 block max-w-sm">
          <span className="text-[11px] tracking-[0.18em] text-muted uppercase">{t("story.name")}</span>
          <input value={name} maxLength={28} onChange={(e) => setName(e.target.value)} onBlur={() => void draw()} className="mt-1 h-11 w-full border border-hairline bg-transparent px-3 text-sm" />
        </label>
        <div className="mt-5 flex flex-wrap gap-2">
          <button type="button" disabled={busy || !url} onClick={save} className="inline-flex h-12 items-center bg-ink px-6 text-[11px] tracking-[0.2em] text-bg uppercase transition hover:bg-plum disabled:opacity-50">{t("story.save")}</button>
          <button type="button" disabled={busy} onClick={() => void draw()} className="inline-flex h-12 items-center border border-ink px-6 text-[11px] tracking-[0.2em] uppercase">{t("story.redo")}</button>
        </div>
      </div>
    </section>
  );
}
