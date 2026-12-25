"use client";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { FACE_OVAL, classify, colourAt, getLandmarker, hairMask, photoColours, type Pt, type RGB } from "@/lib/face-scan";
import { hex } from "@/lib/season";

type Piece = { slug: string; title: string; image: string | null; price: React.ReactNode; colours: string[] };
type Season = "spring" | "summer" | "autumn" | "winter";
const SEASON: Record<Season, string[]> = {
  spring: ["#F4A88A", "#F7D27A", "#9CCB8B", "#7FC4C9", "#F28C6B", "#E8C99B", "#C9A46A", "#FBE7C6"],
  summer: ["#B7C9E2", "#C8A2C8", "#E8B4C8", "#9FB4C7", "#A7C4BC", "#D7D2E8", "#8C9DB5", "#EDE6F2"],
  autumn: ["#B4442F", "#C9A46A", "#7A5C3A", "#6B7A3A", "#D98A3D", "#8C3B2E", "#A3683D", "#3E4A2E"],
  winter: ["#0C0B0D", "#F3F1F5", "#7A2E4A", "#2E2350", "#1F4E79", "#B0103A", "#5B5F97", "#C0C7D6"],
};
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;

type Spot = { c: RGB; at: Pt };
type Phase = "idle" | "scan" | "check" | "fixSkin" | "fixHair" | "manual" | "done";
const BROWN_EYES: RGB = [92, 62, 42];

/**
 * «Your colours from a photo». The photo stays in the browser. A scan reads the face by itself (MediaPipe face map and
 * hair mask): the skin is the lit part of the whole face (no eyes, brows, lips, hair), the hair is the lit part of every
 * hair pixel (dyed or red hair keeps its colour), the eyes are the iris. The points are shown on the photo and the
 * person confirms or taps to correct. Without the models (offline, old phone) it falls back to two taps.
 */
export function ColourTry({ pieces }: { pieces: Piece[] }) {
  const t = useTranslations("ColourTry");
  const cv = useRef<HTMLCanvasElement>(null);
  const ov = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [skin, setSkin] = useState<Spot | null>(null);
  const [hair, setHair] = useState<Spot | null>(null);
  const [eyes, setEyes] = useState<Spot | null>(null);
  const [auto, setAuto] = useState(false);
  const scan = useRef<{ lm: Pt[] | null; mask: Uint8Array | null; t0: number; done: boolean; run: number }>({ lm: null, mask: null, t0: 0, done: false, run: 0 });
  const raf = useRef(0);

  const load = (f: File | undefined) => {
    if (!f) return;
    const url = URL.createObjectURL(f);
    const im = new window.Image();
    im.onload = () => {
      const c = cv.current!, o = ov.current!;
      const k = Math.min(1, 900 / Math.max(im.width, im.height));
      c.width = o.width = Math.round(im.width * k); c.height = o.height = Math.round(im.height * k);
      c.getContext("2d", { willReadFrequently: true })!.drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      setSkin(null); setHair(null); setEyes(null); setAuto(false);
      void read();
    };
    im.src = url;
  };

  // The scan: the models read the photo while a light sweeps over it; at least 2.4 s so the person sees it.
  const read = async () => {
    const run = ++scan.current.run;
    scan.current = { lm: null, mask: null, t0: performance.now(), done: false, run };
    setPhase("scan");
    const c = cv.current!;
    let lm: Pt[] | null = null, mask: Uint8Array | null = null;
    try {
      const l = await Promise.race([getLandmarker(), new Promise<never>((_, rej) => window.setTimeout(() => rej(new Error("slow")), 20_000))]);
      lm = (l.detect(c)?.faceLandmarks?.[0] as Pt[] | undefined) ?? null;
      if (scan.current.run !== run) return;
      scan.current.lm = lm;
      if (lm) mask = await hairMask(c);
    } catch { /* no models: two taps */ }
    if (scan.current.run !== run) return;
    scan.current.mask = mask;
    const res = lm ? photoColours(c, lm, mask) : null;
    const wait = Math.max(0, 2400 - (performance.now() - scan.current.t0));
    window.setTimeout(() => {
      if (scan.current.run !== run) return;
      scan.current.done = true;
      if (!res) { setPhase("manual"); return; }
      setAuto(true);
      setSkin({ c: res.skin, at: res.skinAt });
      setEyes(res.eyes && res.eyesAt ? { c: res.eyes, at: res.eyesAt } : null);
      setHair(res.hair && res.hairAt ? { c: res.hair, at: res.hairAt } : null);
      setPhase(res.hair ? "check" : "fixHair");
    }, wait);
  };

  // Drawing on the layer over the photo: the scan, then the hair zone, the face outline and the pins.
  useEffect(() => {
    const o = ov.current;
    if (!o || phase === "idle") return;
    const g = o.getContext("2d")!;
    // u = one CSS pixel in canvas pixels, so dots, pins and labels keep the same size on a phone and a computer.
    const W = o.width, H = o.height, u = W / Math.max(1, o.clientWidth || W);
    let tint: HTMLCanvasElement | null = null;
    const draw = () => {
      g.clearRect(0, 0, W, H);
      const s = scan.current;
      if (phase === "scan") {
        const tt = (performance.now() - s.t0) / 1000;
        g.fillStyle = "rgba(12,11,13,.28)"; g.fillRect(0, 0, W, H);
        g.strokeStyle = "rgba(201,164,106,.16)"; g.lineWidth = 1;
        for (let x = 0; x < W; x += 28 * u) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
        for (let y = 0; y < H; y += 28 * u) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
        const ph = (tt % 1.6) / 1.6, y = (ph < 0.5 ? ph * 2 : 2 - ph * 2) * H;
        const gr = g.createLinearGradient(0, y - 70 * u, 0, y + 6 * u);
        gr.addColorStop(0, "rgba(201,164,106,0)"); gr.addColorStop(1, "rgba(233,207,150,.55)");
        g.fillStyle = gr; g.fillRect(0, y - 70 * u, W, 76 * u);
        g.fillStyle = "#F3E2B8"; g.fillRect(0, y - 1.5 * u, W, 3 * u);
        if (s.lm) {
          g.fillStyle = "rgba(243,226,184,.85)";
          for (let i = 0; i < s.lm.length; i += 3) { const p = s.lm[i]!; if (p.y * H < y + 40 * u || tt > 1.6) g.fillRect(p.x * W - 1.2 * u, p.y * H - 1.2 * u, 2.4 * u, 2.4 * u); }
        }
        raf.current = requestAnimationFrame(draw);
        return;
      }
      // Hair zone, softly tinted.
      if (s.mask && auto) {
        if (!tint) {
          tint = document.createElement("canvas"); tint.width = W; tint.height = H;
          const tg = tint.getContext("2d")!, id = tg.createImageData(W, H);
          // A light veil on the hair and a bright line along its edge.
          const m = s.mask, e = Math.max(1, Math.round(u));
          for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
            const i = y * W + x;
            if (!m[i]) continue;
            const edge = !m[Math.max(0, y - e) * W + x] || !m[Math.min(H - 1, y + e) * W + x] || !m[y * W + Math.max(0, x - e)] || !m[y * W + Math.min(W - 1, x + e)];
            id.data[i * 4] = 243; id.data[i * 4 + 1] = 226; id.data[i * 4 + 2] = 184; id.data[i * 4 + 3] = edge ? 230 : 34;
          }
          tg.putImageData(id, 0, 0);
        }
        g.drawImage(tint, 0, 0);
      }
      if (s.lm && auto) {
        g.setLineDash([4 * u, 6 * u]); g.strokeStyle = "rgba(243,226,184,.8)"; g.lineWidth = 1.5 * u; g.beginPath();
        FACE_OVAL.forEach((i, k) => { const p = s.lm![i]!; if (k) g.lineTo(p.x * W, p.y * H); else g.moveTo(p.x * W, p.y * H); });
        g.closePath(); g.stroke(); g.setLineDash([]);
      }
      const pin = (sp: Spot | null, label: string, above = false) => {
        if (!sp) return;
        const x = sp.at.x * W, y = sp.at.y * H, r = 11 * u;
        g.beginPath(); g.arc(x, y, r + 4 * u, 0, Math.PI * 2); g.fillStyle = "rgba(12,11,13,.55)"; g.fill();
        g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = hex(sp.c); g.fill(); g.lineWidth = 2.5 * u; g.strokeStyle = "#fff"; g.stroke();
        g.font = `600 ${12 * u}px system-ui, sans-serif`;
        const tw = g.measureText(label).width, lx = Math.min(W - tw - 18 * u, Math.max(4 * u, x - tw / 2 - 8 * u)), ly = above ? y - r - 31 * u : y + r + 10 * u;
        g.fillStyle = "rgba(12,11,13,.75)"; g.beginPath(); g.roundRect(lx, ly, tw + 16 * u, 21 * u, 10.5 * u); g.fill();
        g.fillStyle = "#fff"; g.fillText(label, lx + 8 * u, ly + 14.5 * u);
      };
      pin(skin, t("skin")); pin(hair, t("hair")); pin(eyes, t("eyes"), true);
    };
    draw();
    return () => cancelAnimationFrame(raf.current);
  }, [phase, skin, hair, eyes, auto, t]);

  const tap = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const c = cv.current!;
    const r = c.getBoundingClientRect();
    const p = { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
    const col = colourAt(c, p);
    if (!col) return;
    if (phase === "fixSkin") { setSkin({ c: col, at: p }); setPhase(hair ? "check" : "fixHair"); }
    else if (phase === "fixHair") { setHair({ c: col, at: p }); setPhase("check"); }
    else if (phase === "manual") {
      if (!skin) setSkin({ c: col, at: p });
      else { setHair({ c: col, at: p }); setPhase("done"); }
    } else if (phase === "done" && !auto) { setSkin({ c: col, at: p }); setHair(null); setPhase("manual"); }
  };

  const reading = useMemo(() => {
    if (!skin || !hair || (phase !== "done")) return null;
    return classify(skin.c, hair.c, eyes?.c ?? BROWN_EYES).reading;
  }, [skin, hair, eyes, phase]);
  const season = reading?.season as Season | undefined;
  const best = useMemo(() => {
    if (!season) return [];
    const pal = SEASON[season].map(rgb);
    const score = (cs: string[]) => Math.min(...cs.flatMap((c) => pal.map((p) => { const q = rgb(c); return Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]); })), 999);
    return [...pieces].sort((a, b) => score(a.colours) - score(b.colours)).slice(0, 8);
  }, [season, pieces]);

  const tip = phase === "scan" ? t("scanning") : phase === "fixSkin" ? t("tapFixSkin") : phase === "fixHair" ? t("tapFixHair") : phase === "manual" ? (!skin ? t("tapSkin") : t("tapHair")) : phase === "check" ? t("checkTip") : null;
  const sw = (sp: Spot | null, label: string) => sp && <span className="flex items-center gap-2"><span className="h-7 w-7 rounded-full ring-2 ring-white shadow" style={{ background: hex(sp.c) }} /> {label}</span>;
  const chip = "inline-flex min-h-11 items-center justify-center px-5 text-[11px] tracking-[0.2em] uppercase transition";

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_1.1fr]">
      <div>
        <div className="flex flex-wrap gap-3">
          <label className="inline-flex min-h-12 cursor-pointer items-center gap-2 bg-ink px-6 text-[11px] tracking-[0.22em] text-bg uppercase hover:bg-plum pointer-fine:hidden">
            {t("take")}
            <input type="file" accept="image/*" capture="user" className="hidden" onChange={(e) => { load(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
          <label className="inline-flex min-h-12 cursor-pointer items-center gap-2 border border-ink px-6 text-[11px] tracking-[0.22em] text-ink uppercase hover:bg-ink hover:text-bg">
            {phase !== "idle" ? t("another") : t("choose")}
            <input type="file" accept="image/*" className="hidden" onChange={(e) => { load(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
        </div>
        <p className="mt-3 text-xs text-muted">{t("privacy")}</p>
        <div className={cn("relative mt-5 overflow-hidden rounded-[24px] border border-hairline", phase === "idle" && "hidden")}>
          <canvas ref={cv} onClick={tap} className={cn("block h-auto w-full", (phase === "fixSkin" || phase === "fixHair" || phase === "manual") && "cursor-crosshair")} />
          <canvas ref={ov} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />
          {tip && <p className={cn("pointer-events-none absolute inset-x-3 bottom-3 rounded-full bg-black/65 px-4 py-2 text-center text-[12px] text-white backdrop-blur", phase === "scan" && "animate-pulse")}>{tip}</p>}
        </div>
        {(phase === "check" || phase === "done" || phase === "fixSkin" || phase === "fixHair") && (
          <div className="mt-4 rounded-2xl border border-hairline p-4">
            {auto && phase !== "done" && <p className="text-[11px] tracking-[0.22em] text-gold uppercase">{t("found")}</p>}
            <div className="mt-2 flex flex-wrap gap-4 text-sm">{sw(skin, t("skin"))}{sw(hair, t("hair"))}{sw(eyes, t("eyes"))}</div>
            {phase === "check" && (
              <>
                <p className="mt-4 text-[15px]">{t("ask")}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" onClick={() => setPhase("done")} className={cn(chip, "bg-ink text-bg hover:bg-plum")}>{t("yes")}</button>
                  <button type="button" onClick={() => setPhase("fixSkin")} className={cn(chip, "border border-hairline hover:border-gold hover:text-gold")}>{t("fixSkin")}</button>
                  <button type="button" onClick={() => setPhase("fixHair")} className={cn(chip, "border border-hairline hover:border-gold hover:text-gold")}>{t("fixHair")}</button>
                </div>
              </>
            )}
            {phase === "done" && (
              <div className="mt-3 flex flex-wrap gap-3">
                <button type="button" onClick={() => setPhase("check")} className="text-[11px] tracking-[0.16em] text-muted uppercase underline">{t("change")}</button>
                <button type="button" onClick={() => void read()} className="text-[11px] tracking-[0.16em] text-muted uppercase underline">{t("rescan")}</button>
              </div>
            )}
          </div>
        )}
        {phase === "manual" && <p className="mt-4 text-sm text-muted">{t("noFace")}</p>}
      </div>
      <div>
        {season && reading ? (
          <div className="hov-rise">
            <p className="text-[11px] tracking-[0.24em] text-gold uppercase">{t("your")}</p>
            <h2 className="mt-2 font-display text-[clamp(2rem,5vw,3.4rem)] leading-none">{t(`season.${season}.name`)}</h2>
            <p className="mt-3 text-[15px] leading-relaxed text-muted">{t(`season.${season}.text`)}</p>
            <p className="mt-3 flex flex-wrap gap-2 text-[11px] tracking-[0.14em] uppercase">
              <span className="rounded-full border border-hairline px-3 py-1">{t(`under.${reading.undertone}`)}</span>
              <span className="rounded-full border border-hairline px-3 py-1">{t(`contrast.${reading.contrast}`)}</span>
            </p>
            <div className="mt-5 grid grid-cols-8 gap-1.5">{SEASON[season].map((c) => <span key={c} className="aspect-square rounded-full ring-1 ring-hairline" style={{ background: c }} title={c} />)}</div>
            {best.length > 0 && (
              <>
                <p className="mt-8 text-[11px] tracking-[0.24em] text-muted uppercase">{t("pieces")}</p>
                <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {best.map((p) => (
                    <li key={p.slug}><Link href={`/shop/${p.slug}`} className="group block"><span className="relative block aspect-[3/4] overflow-hidden rounded-xl bg-[#0C0B0D]">{p.image && <Image src={p.image} alt={p.title} fill sizes="160px" className="object-cover transition duration-700 group-hover:scale-105" />}</span><span className="mt-1.5 block truncate text-xs">{p.title}</span><span className="block text-[11px] text-muted">{p.price}</span></Link></li>
                  ))}
                </ul>
              </>
            )}
            <p className="mt-6 text-xs text-muted">{t("note")}</p>
          </div>
        ) : (
          <ol className="space-y-3 text-[15px] leading-relaxed">
            {(["s1", "s2", "s3"] as const).map((k, i) => <li key={k} className="flex gap-3"><span className="font-mono text-gold">0{i + 1}</span>{t(k)}</li>)}
          </ol>
        )}
      </div>
    </div>
  );
}
