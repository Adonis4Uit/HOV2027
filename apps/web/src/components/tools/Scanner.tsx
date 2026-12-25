"use client";
/* eslint-disable @next/next/no-img-element */
import { photoWords } from "@/components/ui/PhotoButtons";
import { ELEMENT_OF, SIGNS, type Sign } from "@hov/astro/zodiac";
import { useLocale, useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { Link } from "@/i18n/navigation";
import { COLOURS } from "@/lib/style";
import { askVision, toDataUrl, type VisionGarment } from "@/lib/vision";
import { ScanRing } from "./ScanRing";
import { Matches, type ToolProducts } from "./ToolsShared";

type RGB = [number, number, number];
const hex = (c: RGB) => `#${c.map((x) => Math.round(x).toString(16).padStart(2, "0")).join("")}`;
const fromHex = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
// Perceptual-ish distance (weighted RGB, "redmean").
const dist = (a: RGB, b: RGB) => {
  const r = (a[0] + b[0]) / 2;
  const dr = a[0] - b[0], dg = a[1] - b[1], db = a[2] - b[2];
  return Math.sqrt((2 + r / 256) * dr * dr + 4 * dg * dg + (2 + (255 - r) / 256) * db * db);
};

/** Dominant colours of a photo with a small k-means on a 72×72 sample (centre weighted, background trimmed). */
function palette(img: HTMLImageElement, k = 5): { colors: RGB[]; share: number[]; light: number; sat: number } {
  const S = 72;
  const cv = document.createElement("canvas");
  cv.width = S; cv.height = S;
  const ctx = cv.getContext("2d", { willReadFrequently: true })!;
  const r = Math.min(img.naturalWidth, img.naturalHeight);
  ctx.drawImage(img, (img.naturalWidth - r) / 2, (img.naturalHeight - r) / 2, r, r, 0, 0, S, S);
  const d = ctx.getImageData(0, 0, S, S).data;
  const px: RGB[] = [];
  let L = 0, Sat = 0;
  for (let y = 6; y < S - 6; y++)
    for (let x = 6; x < S - 6; x++) {
      const i = (y * S + x) * 4;
      const c: RGB = [d[i]!, d[i + 1]!, d[i + 2]!];
      px.push(c);
      const mx = Math.max(...c), mn = Math.min(...c);
      L += (mx + mn) / 510;
      Sat += mx ? (mx - mn) / mx : 0;
    }
  let cents: RGB[] = Array.from({ length: k }, (_, j) => px[Math.floor(((j + 0.5) / k) * px.length)]!);
  const own = new Array<number>(px.length).fill(0);
  for (let it = 0; it < 10; it++) {
    px.forEach((p, i) => { let b = 0, bd = Infinity; cents.forEach((c, j) => { const dd = dist(p, c); if (dd < bd) { bd = dd; b = j; } }); own[i] = b; });
    cents = cents.map((c, j) => {
      const m = px.filter((_, i) => own[i] === j);
      return m.length ? (m.reduce((s, p) => [s[0] + p[0], s[1] + p[1], s[2] + p[2]], [0, 0, 0]).map((v) => v / m.length) as RGB) : c;
    });
  }
  const share = cents.map((_, j) => own.filter((o) => o === j).length / px.length);
  const order = cents.map((_, j) => j).sort((a, b) => share[b]! - share[a]!);
  return { colors: order.map((j) => cents[j]!), share: order.map((j) => share[j]!), light: L / px.length, sat: Sat / px.length };
}

/** Which Venus palettes the garment's colours are closest to (weighted by how much of each colour). */
function scoreSigns(colors: RGB[], share: number[]): Sign[] {
  return [...SIGNS]
    .map((s) => ({ s, d: colors.reduce((acc, c, i) => acc + share[i]! * Math.min(...COLOURS[s].map((h) => dist(c, fromHex(h)))), 0) }))
    .sort((a, b) => a.d - b.d)
    .map((x) => x.s);
}

/**
 * Clothes scanner: a photo of a garment → its palette, the Venus signs it speaks to, a mood
 * (light/dark, soft/vivid) and pieces from the shop. The colours are read on the phone and, when the AI is on
 * (Admin › HOV APP › AI vision), by an AI that sees the piece and not the background; the photo is never stored.
 */
export function Scanner({ data, names, archetypes }: { data: ToolProducts; names: Record<string, string>; archetypes: Record<string, string> }) {
  const t = useTranslations("Scanner");
  const locale = useLocale();
  const run = useRef(0);
  const [ai, setAi] = useState<{ data: VisionGarment; model: string } | null>(null);
  const [notGarment, setNotGarment] = useState(false);
  /** The AI has answered (the ring runs to 100%, then the reading opens). */
  const [aiDone, setAiDone] = useState(false);
  const [aiMiss, setAiMiss] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [phase, setPhase] = useState<"idle" | "scanning" | "done">("idle");
  const [res, setRes] = useState<{ colors: RGB[]; share: number[]; signs: Sign[]; light: number; sat: number } | null>(null);

  const load = (f?: File) => {
    if (!f || !f.type.startsWith("image/")) return;
    const url = URL.createObjectURL(f);
    setSrc(url);
    setRes(null);
    setPhase("scanning");
    setAi(null);
    setNotGarment(false);
    setAiDone(false);
    setAiMiss(false);
    const id = ++run.current;
    const img = new Image();
    img.onload = async () => {
      const t0 = Date.now();
      const local = palette(img);
      const r = await askVision<VisionGarment>("garment", toDataUrl(img), locale, { use: location.pathname.includes("/hovapp") ? "wardrobe" : "site", timeoutMs: 45_000 });
      if (id !== run.current) return;
      let p = local;
      if (r.ok && r.data.is_garment && r.data.colors?.length) {
        // The AI's colours are the piece's own: they replace the k-means guess, with mood from them.
        const colors = r.data.colors.map((x) => fromHex(x.hex));
        const share = r.data.colors.map((x) => x.share || 1 / colors.length);
        const light = colors.reduce((a, c, i) => a + share[i]! * ((Math.max(...c) + Math.min(...c)) / 510), 0);
        const sat = colors.reduce((a, c, i) => a + share[i]! * (Math.max(...c) ? (Math.max(...c) - Math.min(...c)) / Math.max(...c) : 0), 0);
        p = { colors, share, light, sat };
        setAi({ data: r.data, model: r.model });
      } else if (r.ok && !r.data.is_garment) setNotGarment(true);
      else setAiMiss(true);
      const signs = scoreSigns(p.colors, p.share).slice(0, 3);
      setAiDone(true);
      // The ring closes at 100%, then everything opens together (the scan line runs a little even when the answer is instant).
      window.setTimeout(() => {
        if (id !== run.current) return;
        setRes({ ...p, signs });
        setPhase("done");
      }, Math.max(650, 2200 - (Date.now() - t0)));
    };
    img.src = url;
  };

  const mood = res ? `${t(res.light > 0.55 ? "light" : res.light < 0.32 ? "dark" : "mid")} · ${t(res.sat > 0.45 ? "vivid" : res.sat < 0.2 ? "soft" : "balanced")}` : "";

  return (
    <div className="mx-auto max-w-[1440px] hov-x">
      <div className="mx-auto grid max-w-5xl grid-cols-1 items-start gap-10 md:grid-cols-2">
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { e.preventDefault(); load(e.dataTransfer.files[0]); }}
          className="relative aspect-[3/4] overflow-hidden border border-hairline bg-[#0C0B0D]"
        >
          {src ? (
            <img src={src} alt="" className="absolute inset-0 h-full w-full object-cover" />
          ) : (
            <button type="button" onClick={() => file.current?.click()} className="absolute inset-0 flex flex-col items-center justify-center gap-4 text-[#EDE6DA]">
              <span className="flex h-20 w-20 items-center justify-center rounded-full border border-[#C9A46A]/60"><Icon name="search" className="h-8 w-8 text-[#C9A46A]" /></span>
              <span className="font-display text-2xl italic">{t("drop")}</span>
              <span className="text-[11px] tracking-[0.19em] text-[#EDE6DA]/50 uppercase">{t("privacy")}</span>
            </button>
          )}
          {phase === "scanning" && (
            <>
              <span className="absolute inset-0 bg-[linear-gradient(transparent_0,rgba(201,164,106,0.12)_50%,transparent_100%)]" />
              <span className="hov-scanline absolute inset-x-0 h-24 bg-gradient-to-b from-transparent via-[#E7C98E]/50 to-transparent" />
              <span className="absolute inset-0 [background-image:linear-gradient(rgba(231,201,142,0.15)_1px,transparent_1px),linear-gradient(90deg,rgba(231,201,142,0.15)_1px,transparent_1px)] [background-size:28px_28px]" />
              <span className="absolute bottom-4 left-4 font-mono text-[11px] tracking-[0.19em] text-[#F3E3BC] uppercase">{t("scanning")}</span>
              <span className="absolute inset-0 flex items-center justify-center bg-black/35 backdrop-blur-[2px]"><ScanRing key={run.current} done={aiDone} kind="garment" tone="dark" size={148} /></span>
            </>
          )}
          {res && (
            <div className="absolute inset-x-0 bottom-0 flex h-3">
              {res.colors.map((c, i) => <span key={i} style={{ background: hex(c), flex: res.share[i] }} />)}
            </div>
          )}
        </div>

        <div>
          <p className="text-[11px] tracking-[0.3em] text-muted uppercase">{t("kicker")}</p>
          <h2 className="mt-4 font-display text-[clamp(2.2rem,4vw,3.6rem)] leading-none">{t("title")}</h2>
          <p className="mt-5 text-[15px] leading-relaxed text-muted">{t("lead")}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <button type="button" onClick={() => file.current?.click()} className="inline-flex h-12 items-center gap-3 bg-ink px-7 pointer-fine:hidden text-[11px] tracking-[0.24em] text-bg uppercase hover:bg-plum">
              <Icon name="camera" className="h-4 w-4" /> {photoWords(locale).take}
            </button>
            {/* R27: the camera above, the phone's gallery / the computer's files here (no «capture»). */}
            <button type="button" onClick={() => gallery.current?.click()} className="inline-flex h-12 items-center gap-3 border border-ink px-7 text-[11px] tracking-[0.24em] uppercase hover:bg-ink hover:text-bg">
              <Icon name="upload" className="h-4 w-4" /> {photoWords(locale).choose}
            </button>
          </div>
          <input ref={file} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { load(e.target.files?.[0]); e.target.value = ""; }} />
          <input ref={gallery} type="file" accept="image/*" hidden onChange={(e) => { load(e.target.files?.[0]); e.target.value = ""; }} />

          {res && (
            <div className="hov-swap mt-10 space-y-6">
              {notGarment && <p className="border border-hairline px-4 py-3 text-sm text-muted">{t("notGarment")}</p>}
              {ai && (
                <div className="border border-hairline p-5">
                  <p className="text-[11px] tracking-[0.19em] text-gold uppercase">{t("aiTitle")}</p>
                  {ai.data.type && <p className="mt-2 font-display text-2xl leading-tight">{ai.data.type}</p>}
                  {ai.data.summary && <p className="mt-2 text-[14px] leading-relaxed text-muted">{ai.data.summary}</p>}
                  {!!ai.data.colors?.length && <p className="mt-3 text-[13px]">{ai.data.colors.map((c) => c.name).filter(Boolean).join(" · ")}</p>}
                  <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 text-[13px]">
                    {(["material", "pattern", "style", "era", "fit"] as const).filter((k) => ai.data[k]).map((k) => (
                      <div key={k} className="min-w-0"><dt className="text-[11px] tracking-[0.16em] text-muted uppercase">{t(`f.${k}`)}</dt><dd className="break-words">{ai.data[k]}</dd></div>
                    ))}
                  </dl>
                  {!!ai.data.details?.length && <p className="mt-4 text-[13px] text-muted">{ai.data.details.join(" · ")}</p>}
                  {!!ai.data.pairs_with?.length && (
                    <div className="mt-4"><p className="text-[11px] tracking-[0.16em] text-muted uppercase">{t("pairs")}</p><ul className="mt-1 list-disc space-y-0.5 ps-5 text-[13px]">{ai.data.pairs_with.map((x) => <li key={x}>{x}</li>)}</ul></div>
                  )}
                  {ai.data.care && <p className="mt-3 text-[13px] text-muted">{t("care")}: {ai.data.care}</p>}
                </div>
              )}
              <div>
                <p className="text-[11px] tracking-[0.19em] text-muted uppercase">{t("palette")} · {mood}</p>
                <div className="mt-3 flex gap-2">
                  {res.colors.map((c, i) => (
                    <span key={i} className="flex flex-col items-center gap-1">
                      <span className="h-12 w-12 rounded-full ring-1 ring-hairline" style={{ background: hex(c) }} />
                      <span className="font-mono text-[11px] text-muted">{Math.round(res.share[i]! * 100)}%</span>
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-[11px] tracking-[0.19em] text-muted uppercase">{t("speaks")}</p>
                <ol className="mt-3 space-y-2">
                  {res.signs.map((s, i) => (
                    <li key={s}>
                      <Link href={`/venus/${s}`} className="group flex items-center gap-4 border border-hairline px-4 py-3 transition-colors hover:border-gold">
                        <span className="font-mono text-[11px] text-muted">0{i + 1}</span>
                        <SignGlyph sign={s} variant="emblem" className="h-10 w-10" />
                        <span className="flex-1">
                          <span className="block font-display text-xl leading-tight">{names[s]}</span>
                          <span className="block text-[11px] tracking-[0.16em] text-muted uppercase">{archetypes[s]} · {t(`el.${ELEMENT_OF[s]}`)}</span>
                        </span>
                        <span className="flex">{COLOURS[s].map((h) => <span key={h} className="-ml-1 h-5 w-5 rounded-full ring-2 ring-bg" style={{ background: h }} />)}</span>
                      </Link>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          )}
        </div>
      </div>
      {res && (
        <div className="mt-20">
          <p className="mb-8 text-center text-[11px] tracking-[0.3em] text-muted uppercase">{t("pieces")}</p>
          <Matches signs={res.signs} data={data} />
        </div>
      )}
    </div>
  );
}
