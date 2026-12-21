"use client";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useMemo, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";

type Piece = { slug: string; title: string; image: string | null; price: string; colours: string[] };
type Season = "spring" | "summer" | "autumn" | "winter";
const SEASON: Record<Season, string[]> = {
  spring: ["#F4A88A", "#F7D27A", "#9CCB8B", "#7FC4C9", "#F28C6B", "#E8C99B", "#C9A46A", "#FBE7C6"],
  summer: ["#B7C9E2", "#C8A2C8", "#E8B4C8", "#9FB4C7", "#A7C4BC", "#D7D2E8", "#8C9DB5", "#EDE6F2"],
  autumn: ["#B4442F", "#C9A46A", "#7A5C3A", "#6B7A3A", "#D98A3D", "#8C3B2E", "#A3683D", "#3E4A2E"],
  winter: ["#0C0B0D", "#F3F1F5", "#7A2E4A", "#2E2350", "#1F4E79", "#B0103A", "#5B5F97", "#C0C7D6"],
};
const hex = (r: number, g: number, b: number) => `#${[r, g, b].map((x) => Math.round(x).toString(16).padStart(2, "0")).join("")}`;
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
const lum = ([r, g, b]: [number, number, number]) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;

/**
 * «Your colours from a photo»: the photo stays in the browser (never sent anywhere). Tap the skin, then the hair:
 * warm or cool undertone, light or deep contrast → one of the four colour seasons, its palette and the pieces closest to it.
 */
export function ColourTry({ pieces }: { pieces: Piece[] }) {
  const t = useTranslations("ColourTry");
  const cv = useRef<HTMLCanvasElement>(null);
  const [img, setImg] = useState(false);
  const [skin, setSkin] = useState<string | null>(null);
  const [hair, setHair] = useState<string | null>(null);
  const load = (f: File | undefined) => {
    if (!f) return;
    const url = URL.createObjectURL(f);
    const im = new window.Image();
    im.onload = () => {
      const c = cv.current!;
      const k = Math.min(1, 900 / Math.max(im.width, im.height));
      c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      c.getContext("2d")!.drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      setImg(true); setSkin(null); setHair(null);
    };
    im.src = url;
  };
  const sample = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const c = cv.current!;
    const r = c.getBoundingClientRect();
    const x = Math.round(((e.clientX - r.left) / r.width) * c.width), y = Math.round(((e.clientY - r.top) / r.height) * c.height);
    const d = c.getContext("2d")!.getImageData(Math.max(0, x - 6), Math.max(0, y - 6), 12, 12).data;
    let R = 0, G = 0, B = 0, n = 0;
    for (let i = 0; i < d.length; i += 4) { R += d[i]!; G += d[i + 1]!; B += d[i + 2]!; n++; }
    const h = hex(R / n, G / n, B / n);
    if (!skin) setSkin(h); else setHair(h);
  };
  const season = useMemo<Season | null>(() => {
    if (!skin || !hair) return null;
    const s = rgb(skin), hr = rgb(hair);
    // Warm skin: more red/yellow than blue; cool: closer blue/pink.
    const warm = (s[0] - s[2]) / 255 > 0.22 && s[1] > s[2] + 10;
    const contrast = Math.abs(lum(s) - lum(hr));
    const light = lum(hr) > 0.42;
    if (warm) return light || contrast < 0.25 ? "spring" : "autumn";
    return contrast > 0.35 ? "winter" : "summer";
  }, [skin, hair]);
  const best = useMemo(() => {
    if (!season) return [];
    const pal = SEASON[season].map(rgb);
    const score = (cs: string[]) => Math.min(...cs.flatMap((c) => pal.map((p) => { const q = rgb(c); return Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]); })), 999);
    return [...pieces].sort((a, b) => score(a.colours) - score(b.colours)).slice(0, 8);
  }, [season, pieces]);
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_1.1fr]">
      <div>
        <div className="flex flex-wrap gap-3">
          <label className="inline-flex min-h-12 cursor-pointer items-center gap-2 bg-ink px-6 text-[11px] tracking-[0.22em] text-bg uppercase hover:bg-plum">
            {t("take")}
            <input type="file" accept="image/*" capture="user" className="hidden" onChange={(e) => { load(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
          <label className="inline-flex min-h-12 cursor-pointer items-center gap-2 border border-ink px-6 text-[11px] tracking-[0.22em] text-ink uppercase hover:bg-ink hover:text-bg">
            {img ? t("another") : t("choose")}
            <input type="file" accept="image/*" className="hidden" onChange={(e) => { load(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
        </div>
        <p className="mt-3 text-xs text-muted">{t("privacy")}</p>
        <div className={cn("relative mt-5 overflow-hidden rounded-[24px] border border-hairline", !img && "hidden")}>
          <canvas ref={cv} onClick={sample} className="block h-auto w-full cursor-crosshair" />
          <p className="absolute inset-x-3 bottom-3 rounded-full bg-black/60 px-4 py-2 text-center text-[12px] text-white backdrop-blur">{!skin ? t("tapSkin") : !hair ? t("tapHair") : t("again")}</p>
        </div>
        {img && (
          <div className="mt-4 flex flex-wrap gap-3 text-sm">
            {skin && <span className="flex items-center gap-2"><span className="h-6 w-6 rounded-full ring-1 ring-hairline" style={{ background: skin }} /> {t("skin")}</span>}
            {hair && <span className="flex items-center gap-2"><span className="h-6 w-6 rounded-full ring-1 ring-hairline" style={{ background: hair }} /> {t("hair")}</span>}
            {(skin || hair) && <button type="button" onClick={() => { setSkin(null); setHair(null); }} className="text-[11px] tracking-[0.16em] text-muted uppercase underline">{t("reset")}</button>}
          </div>
        )}
      </div>
      <div>
        {season ? (
          <div className="hov-rise">
            <p className="text-[10px] tracking-[0.3em] text-gold uppercase">{t("your")}</p>
            <h2 className="mt-2 font-display text-[clamp(2rem,5vw,3.4rem)] leading-none">{t(`season.${season}.name`)}</h2>
            <p className="mt-3 text-[15px] leading-relaxed text-muted">{t(`season.${season}.text`)}</p>
            <div className="mt-5 grid grid-cols-8 gap-1.5">{SEASON[season].map((c) => <span key={c} className="aspect-square rounded-full ring-1 ring-hairline" style={{ background: c }} title={c} />)}</div>
            {best.length > 0 && (
              <>
                <p className="mt-8 text-[10px] tracking-[0.3em] text-muted uppercase">{t("pieces")}</p>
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
