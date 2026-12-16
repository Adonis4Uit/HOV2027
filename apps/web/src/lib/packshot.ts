/**
 * Reads a packshot in the browser: finds the garment against its plain background, its main colour and a
 * small square of its fabric (used as the cloth of the 3D mannequin). Nothing is uploaded.
 */
export type Fabric = { color: string; swatch: HTMLCanvasElement | null; /** How wide the square is, as a part of the garment's width in the picture. */ part: number };
const cache = new Map<string, Promise<Fabric | null>>();
// Where on the garment the fabric is cleanest (fractions of its bounding box).
const SPOT: Record<string, [number, number]> = { dress: [0.5, 0.62], top: [0.5, 0.55], jacket: [0.3, 0.55], coat: [0.3, 0.5], trousers: [0.3, 0.32], skirt: [0.5, 0.55] };
const hex = (r: number, g: number, b: number) => `#${[r, g, b].map((x) => Math.round(x).toString(16).padStart(2, "0")).join("")}`;

export function fabricOf(url: string, category: string): Promise<Fabric | null> {
  const key = `${url}|${category}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const p = new Promise<Fabric | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onerror = () => resolve(null);
    img.onload = () => {
      try {
        const S = 256;
        const c = document.createElement("canvas");
        const k = S / Math.max(img.naturalWidth, img.naturalHeight);
        c.width = Math.round(img.naturalWidth * k);
        c.height = Math.round(img.naturalHeight * k);
        const x = c.getContext("2d", { willReadFrequently: true })!;
        x.drawImage(img, 0, 0, c.width, c.height);
        const d = x.getImageData(0, 0, c.width, c.height).data;
        const at = (px: number, py: number) => {
          const i = (py * c.width + px) * 4;
          return [d[i]!, d[i + 1]!, d[i + 2]!] as const;
        };
        // Background = the four corners.
        const corners = [at(2, 2), at(c.width - 3, 2), at(2, c.height - 3), at(c.width - 3, c.height - 3)];
        const bg = [0, 1, 2].map((i) => corners.reduce((s, q) => s + q[i]!, 0) / 4);
        const far = (q: readonly [number, number, number]) => Math.abs(q[0] - bg[0]!) + Math.abs(q[1] - bg[1]!) + Math.abs(q[2] - bg[2]!) > 46;
        let x0 = c.width, x1 = 0, y0 = c.height, y1 = 0, n = 0, R = 0, G = 0, B = 0;
        for (let py = 0; py < c.height; py += 2)
          for (let px = 0; px < c.width; px += 2) {
            const q = at(px, py);
            if (!far(q)) continue;
            n++;
            R += q[0]; G += q[1]; B += q[2];
            if (px < x0) x0 = px;
            if (px > x1) x1 = px;
            if (py < y0) y0 = py;
            if (py > y1) y1 = py;
          }
        if (n < 60) return resolve(null);
        const color = hex(R / n, G / n, B / n);
        // The fabric square, taken from the full-size picture: as large as stays on the cloth (a print needs room to show
        // its motif), smaller when the piece is narrow there. A square that fell on the background is not cloth; a cloth
        // with some of the background's colour in it (a white stripe on white paper) still is.
        const [fx, fy] = SPOT[category] ?? [0.5, 0.5];
        const bw = (x1 - x0) / k, bh = (y1 - y0) / k;
        let best: { sw: HTMLCanvasElement; on: number; size: number } | null = null;
        for (const frac of [0.34, 0.24, 0.16]) {
          const size = Math.max(24, Math.round(Math.min(bw, bh) * frac));
          const sx = Math.round(x0 / k + bw * fx - size / 2), sy = Math.round(y0 / k + bh * fy - size / 2);
          const sw = document.createElement("canvas");
          sw.width = sw.height = 128;
          const sx2 = sw.getContext("2d", { willReadFrequently: true })!;
          sx2.drawImage(img, sx, sy, size, size, 0, 0, 128, 128);
          const sd = sx2.getImageData(0, 0, 128, 128).data;
          let m = 0, cnt = 0, edge = 0, ec = 0;
          for (let i = 0; i < sd.length; i += 64) { m += far([sd[i]!, sd[i + 1]!, sd[i + 2]!]) ? 1 : 0; cnt++; }
          // The rim of the square: if it is mostly background the square overhangs the piece.
          for (let q = 0; q < 128; q += 4) for (const o of [q * 4, (127 * 128 + q) * 4, q * 128 * 4, (q * 128 + 127) * 4]) { edge += far([sd[o]!, sd[o + 1]!, sd[o + 2]!]) ? 1 : 0; ec++; }
          const on = m / cnt;
          if (on > 0.5 && edge / ec > 0.45) { best = { sw, on, size }; break; }
          if (!best && frac === 0.16 && on > 0.4) best = { sw, on, size };
        }
        resolve({ color, swatch: best ? best.sw : null, part: best ? best.size / Math.max(1, bw) : 0 });
      } catch {
        resolve(null);
      }
    };
    img.src = url;
  });
  cache.set(key, p);
  return p;
}

/**
 * The cloth of a packshot, ready to be laid on a 3D piece: the fabric square with the photo's lighting taken out
 * (soft folds and shadows would repeat as stains), so only the weave and the print remain around the true colour.
 * `busy` tells a printed or patterned cloth (stripes, flowers, checks) from a plain one.
 */
// How wide a piece of each kind lies in its packshot (metres): what turns a part of the picture into a size of cloth.
const WIDTH: Record<string, number> = { dress: 0.5, top: 0.62, jacket: 0.68, coat: 0.7, trousers: 0.46, skirt: 0.5 };
export async function clothOf(url: string, category: string): Promise<{ canvas: HTMLCanvasElement; color: string; busy: boolean; /** The side of the square on the real piece, in metres. */ tile: number } | null> {
  const f = await fabricOf(url, category);
  if (!f?.swatch) return null;
  try {
    const S = 128, src = f.swatch.getContext("2d", { willReadFrequently: true })!.getImageData(0, 0, S, S), d = src.data;
    // Mean colour and a wide blur (box, by summed-area table) of each channel.
    const R = 20, W = S + 1, sat = [0, 1, 2].map(() => new Float64Array(W * W)), mean = [0, 0, 0];
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) for (let c = 0; c < 3; c++) {
      const v = d[(y * S + x) * 4 + c]!;
      mean[c]! += v;
      sat[c]![(y + 1) * W + x + 1] = v + sat[c]![y * W + x + 1]! + sat[c]![(y + 1) * W + x]! - sat[c]![y * W + x]!;
    }
    for (let c = 0; c < 3; c++) mean[c]! /= S * S;
    const out = document.createElement("canvas");
    out.width = out.height = S;
    const ctx = out.getContext("2d")!, img = ctx.createImageData(S, S);
    let dev = 0;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const x0 = Math.max(0, x - R), x1 = Math.min(S, x + R + 1), y0 = Math.max(0, y - R), y1 = Math.min(S, y + R + 1), n = (x1 - x0) * (y1 - y0), o = (y * S + x) * 4;
      for (let c = 0; c < 3; c++) {
        const blur = (sat[c]![y1 * W + x1]! - sat[c]![y0 * W + x1]! - sat[c]![y1 * W + x0]! + sat[c]![y0 * W + x0]!) / n;
        const hi = d[o + c]! - blur;
        dev += Math.abs(hi);
        img.data[o + c] = Math.max(0, Math.min(255, mean[c]! + hi));
      }
      img.data[o + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    return { canvas: out, color: f.color, busy: dev / (S * S * 3) > 9, tile: Math.min(0.3, Math.max(0.04, f.part * (WIDTH[category] ?? 0.5))) };
  } catch {
    return null; // a picture from another origin without CORS: keep the drawn cloth
  }
}

export type Cutout = { dataUrl: string; color: string; ratio: number };
/**
 * Turns a phone photo of a garment into a packshot, in the browser: the background is found from the
 * edges of the picture (it follows soft shadows and stops at the garment), removed, and the piece is
 * centred on the house ivory. Works best on a plain surface, in daylight, with the whole piece in view.
 */
export async function makePackshot(file: Blob): Promise<Cutout | null> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((ok, no) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = no;
      i.src = url;
    });
    const k = Math.min(1, 900 / Math.max(img.naturalWidth, img.naturalHeight));
    const W = Math.round(img.naturalWidth * k), H = Math.round(img.naturalHeight * k);
    const full = document.createElement("canvas");
    full.width = W;
    full.height = H;
    full.getContext("2d")!.drawImage(img, 0, 0, W, H);
    // Work on a small copy.
    const mw = 180, mh = Math.max(8, Math.round((H / W) * mw));
    const small = document.createElement("canvas");
    small.width = mw;
    small.height = mh;
    const sx = small.getContext("2d", { willReadFrequently: true })!;
    sx.filter = "blur(0.6px)";
    sx.drawImage(full, 0, 0, mw, mh);
    const d = sx.getImageData(0, 0, mw, mh).data;
    const px = (i: number) => [d[i * 4]!, d[i * 4 + 1]!, d[i * 4 + 2]!] as const;
    const diff = (a: readonly number[], b: readonly number[]) => Math.abs(a[0]! - b[0]!) + Math.abs(a[1]! - b[1]!) + Math.abs(a[2]! - b[2]!);
    // The background colour family: the border pixels.
    let bR = 0, bG = 0, bB = 0, bn = 0;
    const border: number[] = [];
    for (let x = 0; x < mw; x++) border.push(x, (mh - 1) * mw + x);
    for (let y = 0; y < mh; y++) border.push(y * mw, y * mw + mw - 1);
    for (const i of border) {
      const q = px(i);
      bR += q[0]; bG += q[1]; bB += q[2]; bn++;
    }
    const bgc = [bR / bn, bG / bn, bB / bn];
    // Flood from the edges: a pixel joins the background when it is close to its neighbour (soft shadows
    // pass, a garment edge stops it) and not too far from the border colours.
    const bg = new Uint8Array(mw * mh);
    const stack: number[] = [];
    for (const i of border) if (!bg[i] && diff(px(i), bgc) < 150) { bg[i] = 1; stack.push(i); }
    while (stack.length) {
      const i = stack.pop()!;
      const x = i % mw, y = (i / mw) | 0, c = px(i);
      for (const j of [x > 0 ? i - 1 : -1, x < mw - 1 ? i + 1 : -1, y > 0 ? i - mw : -1, y < mh - 1 ? i + mw : -1]) {
        if (j < 0 || bg[j]) continue;
        const q = px(j);
        if (diff(q, c) < 26 && diff(q, bgc) < 190) {
          bg[j] = 1;
          stack.push(j);
        }
      }
    }
    // Bounding box and mean colour of what is left.
    let x0 = mw, x1 = 0, y0 = mh, y1 = 0, n = 0, R = 0, G = 0, B = 0;
    const mask = sx.createImageData(mw, mh);
    for (let i = 0; i < mw * mh; i++) {
      if (bg[i]) continue;
      const x = i % mw, y = (i / mw) | 0, q = px(i);
      mask.data[i * 4 + 3] = 255;
      n++; R += q[0]; G += q[1]; B += q[2];
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
    if (n < mw * mh * 0.03 || n > mw * mh * 0.97) return null; // nothing found, or the piece fills the picture
    const mc = document.createElement("canvas");
    mc.width = mw;
    mc.height = mh;
    mc.getContext("2d")!.putImageData(mask, 0, 0);
    // Cut the full picture with the (softly scaled) mask.
    const fx = full.getContext("2d")!;
    fx.globalCompositeOperation = "destination-in";
    fx.imageSmoothingEnabled = true;
    fx.drawImage(mc, 0, 0, W, H);
    fx.globalCompositeOperation = "source-over";
    // Centre it on ivory, 4:5.
    const s = W / mw, bw = (x1 - x0 + 1) * s, bh = (y1 - y0 + 1) * s;
    const out = document.createElement("canvas");
    out.width = 600;
    out.height = 750;
    const o = out.getContext("2d")!;
    o.fillStyle = "#EFE9DF";
    o.fillRect(0, 0, 600, 750);
    const f = Math.min((600 * 0.84) / bw, (750 * 0.84) / bh);
    o.shadowColor = "rgba(40,25,20,.28)";
    o.shadowBlur = 22;
    o.shadowOffsetY = 10;
    o.drawImage(full, x0 * s, y0 * s, bw, bh, (600 - bw * f) / 2, (750 - bh * f) / 2, bw * f, bh * f);
    const hex = (v: number) => Math.round(v).toString(16).padStart(2, "0");
    return { dataUrl: out.toDataURL("image/jpeg", 0.86), color: `#${hex(R / n)}${hex(G / n)}${hex(B / n)}`, ratio: bh / bw };
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}
