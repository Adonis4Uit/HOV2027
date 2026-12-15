"use client";
import { useState } from "react";

const GLYPH: Record<string, string> = { aries: "♈", taurus: "♉", gemini: "♊", cancer: "♋", leo: "♌", virgo: "♍", libra: "♎", scorpio: "♏", sagittarius: "♐", capricorn: "♑", aquarius: "♒", pisces: "♓" };

export type PassportImageData = {
  kicker: string; title: string; venusTitle: string; venusSign: string; name: string; born: string;
  rows: [string, string][]; quote: string; file: string; label: string; done: string;
};

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number) {
  const out: string[] = [];
  let line = "";
  for (const w of text.split(/\s+/)) {
    const next = line ? `${line} ${w}` : w;
    if (ctx.measureText(next).width > max && line) {
      out.push(line);
      line = w;
    } else line = next;
  }
  if (line) out.push(line);
  return out;
}

/** The Venus passport as a 1080×1350 picture, made in the browser: saved, or shared on phones. */
export function PassportImage({ data, className }: { data: PassportImageData; className?: string }) {
  const [busy, setBusy] = useState(false);
  const [ok, setOk] = useState(false);
  const make = async () => {
    setBusy(true);
    try {
      const probe = document.querySelector(".font-display");
      const display = probe ? getComputedStyle(probe).fontFamily : "Georgia, serif";
      const sans = getComputedStyle(document.body).fontFamily;
      await document.fonts?.ready;
      const W = 1080, H = 1350;
      const c = document.createElement("canvas");
      c.width = W;
      c.height = H;
      const x = c.getContext("2d")!;
      const GOLD = "#C9A46A", INK = "#EDE6DA";
      x.fillStyle = "#0C0B0D";
      x.fillRect(0, 0, W, H);
      const g = x.createRadialGradient(W * 0.72, H * 0.22, 40, W * 0.72, H * 0.22, 760);
      g.addColorStop(0, "rgba(122,46,82,0.55)");
      g.addColorStop(1, "rgba(12,11,13,0)");
      x.fillStyle = g;
      x.fillRect(0, 0, W, H);
      x.strokeStyle = GOLD;
      x.lineWidth = 2;
      x.strokeRect(44, 44, W - 88, H - 88);
      x.globalAlpha = 0.4;
      x.strokeRect(58, 58, W - 116, H - 116);
      x.globalAlpha = 1;
      // Big sign glyph, faint, behind the title.
      x.fillStyle = "rgba(201,164,106,0.13)";
      x.font = `520px ${display}`;
      x.textAlign = "right";
      x.textBaseline = "alphabetic";
      x.fillText(`${GLYPH[data.venusSign] ?? "♀"}︎`, W - 70, 640);
      x.textAlign = "left";
      x.fillStyle = GOLD;
      x.font = `500 22px ${sans}`;
      x.letterSpacing = "8px";
      x.fillText(data.kicker.toUpperCase(), 110, 160);
      x.fillStyle = INK;
      x.globalAlpha = 0.6;
      x.fillText(data.title.toUpperCase(), 110, 200);
      x.globalAlpha = 1;
      x.letterSpacing = "0px";
      x.font = `400 112px ${display}`;
      const vt = wrap(x, data.venusTitle, W - 220);
      vt.forEach((l, i) => x.fillText(l, 110, 360 + i * 112));
      let y = 360 + (vt.length - 1) * 112 + 90;
      x.font = `italic 400 46px ${display}`;
      x.fillStyle = GOLD;
      x.fillText(data.name, 110, y);
      y += 44;
      x.font = `400 24px ${sans}`;
      x.fillStyle = INK;
      x.globalAlpha = 0.6;
      x.fillText(data.born, 110, y);
      x.globalAlpha = 1;
      y += 70;
      x.strokeStyle = "rgba(237,230,218,0.2)";
      x.lineWidth = 1;
      x.beginPath();
      x.moveTo(110, y);
      x.lineTo(W - 110, y);
      x.stroke();
      const colW = (W - 220) / data.rows.length;
      data.rows.forEach(([k, v], i) => {
        x.font = `500 18px ${sans}`;
        x.letterSpacing = "5px";
        x.fillStyle = INK;
        x.globalAlpha = 0.5;
        x.fillText(k.toUpperCase(), 110 + i * colW, y + 50);
        x.globalAlpha = 1;
        x.letterSpacing = "0px";
        x.font = `400 38px ${display}`;
        x.fillText(v, 110 + i * colW, y + 100);
      });
      y += 140;
      x.beginPath();
      x.moveTo(110, y);
      x.lineTo(W - 110, y);
      x.stroke();
      x.font = `italic 400 40px ${display}`;
      x.fillStyle = INK;
      const q = wrap(x, `“${data.quote}”`, W - 220).slice(0, 4);
      q.forEach((l, i) => x.fillText(l, 110, y + 80 + i * 54));
      x.font = `500 20px ${sans}`;
      x.letterSpacing = "7px";
      x.fillStyle = GOLD;
      x.textAlign = "center";
      x.fillText("HOUSEOFVENUS.PL", W / 2, H - 100);
      x.letterSpacing = "0px";
      const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/png"));
      if (!blob) return;
      const file = new File([blob], `${data.file}.png`, { type: "image/png" });
      const nav = navigator as Navigator & { canShare?: (d: { files: File[] }) => boolean };
      if (matchMedia("(pointer: coarse)").matches && nav.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: data.venusTitle }).catch(() => {});
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = file.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
      }
      setOk(true);
      setTimeout(() => setOk(false), 2500);
    } finally {
      setBusy(false);
    }
  };
  return (
    <button type="button" onClick={make} disabled={busy} className={className}>
      <svg viewBox="0 0 24 24" className="mr-2 h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden><path d="M12 3v12m0 0-4-4m4 4 4-4M4 17v3h16v-3" /></svg>
      {ok ? data.done : data.label}
    </button>
  );
}
