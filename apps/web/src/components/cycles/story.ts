"use client";
/** A picture for the Stories (1080 × 1920): the house's night, a small line on top, the words in the middle, the name of the house at the bottom. */
import { wrap } from "./save";

export type StoryRow = { label?: string; text: string };
export async function storyPicture({ serif, kicker, rows, foot, moon, glow = "#3a1a3e" }: { serif: string; kicker: string; rows: StoryRow[]; foot?: string; /** The angle of the Moon to the Sun: draws her. */ moon?: number; glow?: string }) {
  await document.fonts.ready;
  const W = 1080, H = 1920, c = document.createElement("canvas"); c.width = W; c.height = H;
  const x = c.getContext("2d")!, sky = x.createRadialGradient(W * 0.72, 260, 40, W / 2, H * 0.45, H * 0.75);
  sky.addColorStop(0, glow); sky.addColorStop(1, "#120a12"); x.fillStyle = sky; x.fillRect(0, 0, W, H);
  let q = 7; const r = () => ((q = (q * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 150; i++) { x.globalAlpha = 0.12 + r() * 0.5; x.fillStyle = "#F6EBD2"; x.beginPath(); x.arc(r() * W, r() * H, 0.8 + r() * 1.8, 0, 7); x.fill(); } x.globalAlpha = 1;
  x.textAlign = "center"; x.textBaseline = "alphabetic";
  let top = 300;
  if (moon !== undefined) {
    const R = 150, cx = W / 2, cy = 430, a = ((moon % 360) + 360) % 360, wax = a <= 180, k = Math.cos((a * Math.PI) / 180);
    const halo = x.createRadialGradient(cx, cy, R * 0.8, cx, cy, R * 2.4); halo.addColorStop(0, "rgba(240,217,164,.28)"); halo.addColorStop(1, "rgba(240,217,164,0)"); x.fillStyle = halo; x.beginPath(); x.arc(cx, cy, R * 2.4, 0, 7); x.fill();
    x.fillStyle = "#2c2433"; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fill();
    x.save(); x.translate(cx, cy); if (!wax) x.scale(-1, 1); x.fillStyle = "#EFE1BF"; x.beginPath(); x.arc(0, 0, R, -Math.PI / 2, Math.PI / 2); x.ellipse(0, 0, Math.abs(R * k), R, 0, Math.PI / 2, -Math.PI / 2, k > 0); x.fill(); x.restore();
    top = 760;
  }
  x.fillStyle = "#E8CB8F"; x.font = `400 42px ${serif}`; x.fillText(kicker, W / 2, top);
  const one = rows.length === 1; let size = one ? 104 : 58;
  const lines = (s: string) => { let n = 1, row = ""; for (const w of s.split(/\s+/)) { const m = row ? `${row} ${w}` : w; if (row && x.measureText(m).width > W - 180) { n++; row = w; } else row = m; } return n; };
  const room = H - top - 420, tall = () => { x.font = `400 ${size}px ${serif}`; return rows.reduce((a, p) => a + lines(p.text) * size * 1.18 + (p.label ? 62 : 0) + (one ? 0 : 44), 0); };
  while (size > 34 && tall() > room) size -= 2;
  let y = top + (one ? Math.max(130, (room - tall()) / 2.6 + 110) : Math.max(110, (room - tall()) / 2 + 80));
  for (const p of rows) {
    if (p.label) { x.fillStyle = "#C9A46A"; x.font = `400 34px ${serif}`; x.fillText(p.label, W / 2, y); y += 62; }
    x.fillStyle = "#FBF3E4"; x.font = `400 ${size}px ${serif}`; y = wrap(x, p.text, W / 2, y, W - 180, size * 1.18) + (one ? 0 : 44);
  }
  x.fillStyle = "#E8CB8F"; x.font = `400 40px ${serif}`; if (foot) x.fillText(foot, W / 2, H - 250);
  x.font = `400 34px ${serif}`; (x as unknown as { letterSpacing: string }).letterSpacing = "10px"; x.fillText("HOUSE OF VENUS", W / 2 + 5, H - 170);
  return c;
}
