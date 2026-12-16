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
        const W = (c.width = Math.max(8, Math.round(img.naturalWidth * k))), Hh = (c.height = Math.max(8, Math.round(img.naturalHeight * k)));
        const x = c.getContext("2d", { willReadFrequently: true })!;
        x.drawImage(img, 0, 0, W, Hh);
        const d = x.getImageData(0, 0, W, Hh).data;
        // The paper: read at the four corners. A studio sheet is rarely even (lighter on one side), so it is taken as a
        // slope between the corners, not one colour; a cut-out has clear corners and its own alpha tells the piece.
        const patch = (cx: number, cy: number) => {
          const o = [0, 0, 0, 0];
          for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const i = ((cy + dy) * W + cx + dx) * 4; for (let q = 0; q < 4; q++) o[q]! += d[i + q]! / 25; }
          return o;
        };
        const c00 = patch(3, 3), c10 = patch(W - 4, 3), c01 = patch(3, Hh - 4), c11 = patch(W - 4, Hh - 4);
        const clear = (c00[3]! + c10[3]! + c01[3]! + c11[3]!) / 4 < 40;
        const paper = (px: number, py: number, q: number) => { const u = px / (W - 1), v = py / (Hh - 1); return (c00[q]! * (1 - u) + c10[q]! * u) * (1 - v) + (c01[q]! * (1 - u) + c11[q]! * u) * v; };
        // 0 paper · 1 the piece (unlike the paper) · 2 cloth for sure (not the piece's shadow on the paper either).
        const kind = new Uint8Array(W * Hh), lum = new Float32Array(W * Hh), cols = new Uint16Array(W), rows = new Uint16Array(Hh);
        let n = 0, R = 0, G = 0, B = 0;
        for (let py = 0; py < Hh; py++)
          for (let px = 0; px < W; px++) {
            const i = (py * W + px) * 4, r = d[i]!, g = d[i + 1]!, b = d[i + 2]!;
            lum[py * W + px] = (r * 3 + g * 6 + b) / 10;
            let t = 0;
            if (clear) t = d[i + 3]! > 128 ? 2 : 0;
            else {
              const pr = paper(px, py, 0), pg = paper(px, py, 1), pb = paper(px, py, 2);
              if (Math.abs(r - pr) + Math.abs(g - pg) + Math.abs(b - pb) > 46) {
                const l = r + g + b + 1, lp = pr + pg + pb + 1, ratio = l / lp;
                const tint = Math.abs(r / l - pr / lp) + Math.abs(g / l - pg / lp) + Math.abs(b / l - pb / lp);
                t = ratio > 0.5 && ratio < 1.02 && tint < 0.02 ? 1 : 2;
              }
            }
            if (!t) continue;
            kind[py * W + px] = t;
            n++; R += r; G += g; B += b; cols[px]!++; rows[py]!++;
          }
        if (n < 240) return resolve(null);
        const color = hex(R / n, G / n, B / n);
        // The piece's box: columns and rows that really carry it (a stray speck does not stretch it).
        const need = (len: number) => Math.max(2, Math.round(len * 0.012));
        let x0 = 0, x1 = W - 1, y0 = 0, y1 = Hh - 1;
        while (x0 < x1 && cols[x0]! < need(Hh)) x0++;
        while (x1 > x0 && cols[x1]! < need(Hh)) x1--;
        while (y0 < y1 && rows[y0]! < need(W)) y0++;
        while (y1 > y0 && rows[y1]! < need(W)) y1--;
        const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
        // Summed tables: how much of a square is cloth, and how much of it is edges (a seam, a lapel, a pocket, a button).
        const W1 = W + 1, sumC = new Float64Array(W1 * (Hh + 1)), sumE = new Float64Array(W1 * (Hh + 1)), sumG = new Float64Array(W1 * (Hh + 1));
        for (let py = 0; py < Hh; py++)
          for (let px = 0; px < W; px++) {
            const o = py * W + px, gr = Math.abs(lum[py * W + Math.min(W - 1, px + 1)]! - lum[py * W + Math.max(0, px - 1)]!) + Math.abs(lum[Math.min(Hh - 1, py + 1) * W + px]! - lum[Math.max(0, py - 1) * W + px]!);
            const a = (py + 1) * W1 + px + 1, up = py * W1 + px + 1, lf = (py + 1) * W1 + px, ul = py * W1 + px;
            sumC[a] = (kind[o] === 2 ? 1 : 0) + sumC[up]! + sumC[lf]! - sumC[ul]!;
            sumE[a] = (gr > 14 + 0.18 * lum[o]! ? 1 : 0) + sumE[up]! + sumE[lf]! - sumE[ul]!;
            sumG[a] = gr + sumG[up]! + sumG[lf]! - sumG[ul]!;
          }
        const box = (t: Float64Array, bx: number, by: number, sz: number) => t[(by + sz) * W1 + bx + sz]! - t[by * W1 + bx + sz]! - t[(by + sz) * W1 + bx]! + t[by * W1 + bx]!;
        // The fabric square: wholly on the cloth, where the cloth is cleanest, near the place a piece of this kind shows it
        // best; as large as stays that clean (a print needs room to show its motif, a plain cloth must miss the seams).
        const [fx, fy] = SPOT[category] ?? [0.5, 0.5];
        const found: { bx: number; by: number; sz: number; edges: number }[] = [];
        for (const frac of [0.34, 0.24, 0.16, 0.1]) {
          const sz = Math.max(6, Math.round(Math.min(bw, bh) * frac));
          if (sz > bw || sz > bh) continue;
          const step = Math.max(1, Math.round(sz / 6));
          let best: { bx: number; by: number; score: number; edges: number } | null = null;
          for (let by = y0; by + sz <= y1 + 1; by += step)
            for (let bx = x0; bx + sz <= x1 + 1; bx += step) {
              if (box(sumC, bx, by, sz) / (sz * sz) < 0.985) continue;
              const edges = box(sumE, bx, by, sz) / (sz * sz);
              const score = edges + 0.004 * (box(sumG, bx, by, sz) / (sz * sz)) + 0.03 * Math.hypot((bx + sz / 2 - x0) / bw - fx, (by + sz / 2 - y0) / bh - fy);
              if (!best || score < best.score) best = { bx, by, score, edges };
            }
          if (best) found.push({ bx: best.bx, by: best.by, sz, edges: best.edges });
        }
        const least = Math.min(...found.map((f) => f.edges));
        const pick = found.find((f) => f.edges <= least + 0.012) ?? null;
        let swatch: HTMLCanvasElement | null = null;
        if (pick) {
          swatch = document.createElement("canvas");
          swatch.width = swatch.height = 128;
          swatch.getContext("2d", { willReadFrequently: true })!.drawImage(img, pick.bx / k, pick.by / k, pick.sz / k, pick.sz / k, 0, 0, 128, 128);
        }
        resolve({ color, swatch, part: pick ? pick.sz / Math.max(1, bw) : 0 });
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
    // The colour is the square's own (the piece's mean also counts its lining, buttons and shadows).
    return { canvas: out, color: hex(mean[0]!, mean[1]!, mean[2]!), busy: dev / (S * S * 3) > 9, tile: Math.min(0.3, Math.max(0.04, f.part * (WIDTH[category] ?? 0.5))) };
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
