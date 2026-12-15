"use client";
import Image, { type StaticImageData } from "next/image";
import { useRef, useState } from "react";
import { LightboxProvider, useLightbox } from "@/components/admin/Lightbox";
import { Icon } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";

type Src = StaticImageData | string;
const url = (s: Src) => (typeof s === "string" ? s : s.src);

/**
 * Product photos: on desktop a large frame that zooms where the pointer is, with thumbnails beside it;
 * on phones a swipe strip with dots. Any photo opens full screen (pinch, double tap, arrows).
 */
export function ProductGallery(props: { images: Src[]; alt: string; badge: string; zoomLabel: string }) {
  return (
    <LightboxProvider>
      <Gallery {...props} />
    </LightboxProvider>
  );
}

function Gallery({ images, alt, badge, zoomLabel }: { images: Src[]; alt: string; badge: string; zoomLabel: string }) {
  const open = useLightbox();
  const [i, setI] = useState(0);
  const [lens, setLens] = useState<{ x: number; y: number } | null>(null);
  const strip = useRef<HTMLDivElement>(null);
  const all = images.map(url);
  const cur = images[i] ?? images[0]!;

  const onScroll = () => {
    const el = strip.current;
    if (!el) return;
    const n = Math.round(el.scrollLeft / el.clientWidth);
    if (n !== i) setI(n);
  };

  return (
    <div>
      {/* Phones and tablets: swipe, counter, thumbnails below. */}
      <div className="lg:hidden">
        <div className="relative">
          <div ref={strip} onScroll={onScroll} className="hov-noscrollbar flex snap-x snap-mandatory overflow-x-auto" data-lenis-prevent>
            {images.map((src, k) => (
              <button key={url(src) + k} type="button" onClick={() => open(all, k)} className="relative aspect-[3/4] w-full shrink-0 snap-center overflow-hidden bg-[#0C0B0D]" aria-label={zoomLabel}>
                <Image
                  src={src}
                  alt={k === 0 ? alt : ""}
                  fill
                  preload={k === 0}
                  placeholder={typeof src === "string" ? "empty" : "blur"}
                  sizes="100vw"
                  className={cn("object-cover transition-[transform,filter,opacity] duration-[900ms] ease-[var(--hov-ease)]", k === i ? "scale-100 opacity-100 blur-0" : "scale-[1.12] opacity-60 blur-[2px]")}
                />
              </button>
            ))}
          </div>
          <span className="pointer-events-none absolute top-4 left-4 flex items-center gap-1.5 bg-bg/90 px-3 py-1.5 font-mono text-[10px] tracking-[0.24em] text-ink uppercase">
            <span aria-hidden className="text-gold">✦</span>{badge}
          </span>
          {images.length > 1 && (
            <span className="pointer-events-none absolute top-4 right-4 rounded-full bg-black/45 px-3 py-1.5 font-mono text-[10px] tracking-[0.2em] text-white tabular-nums backdrop-blur">
              {i + 1} / {images.length}
            </span>
          )}
          {images.length > 1 && (
            <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center gap-1.5">
              {images.map((_, k) => (
                <span key={k} className={cn("h-1.5 rounded-full bg-white/90 shadow transition-all duration-500", k === i ? "w-6" : "w-1.5 opacity-50")} />
              ))}
            </div>
          )}
          <button type="button" onClick={() => open(all, i)} aria-label={zoomLabel} className="absolute right-4 bottom-4 flex h-10 w-10 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur transition active:scale-90">
            <Icon name="search" className="h-4 w-4" />
          </button>
        </div>
        {images.length > 1 && (
          <div className="hov-noscrollbar mt-3 flex gap-2 overflow-x-auto pb-1" data-lenis-prevent>
            {images.map((src, k) => (
              <button
                key={url(src) + k}
                type="button"
                onClick={() => strip.current?.scrollTo({ left: k * strip.current.clientWidth, behavior: "smooth" })}
                aria-label={`${k + 1} / ${images.length}`}
                className={cn("relative aspect-[3/4] w-16 shrink-0 overflow-hidden bg-[#0C0B0D] transition-all duration-500", k === i ? "opacity-100 ring-1 ring-gold ring-offset-2 ring-offset-bg" : "opacity-50")}
              >
                <Image src={src} alt="" fill sizes="64px" placeholder={typeof src === "string" ? "empty" : "blur"} className={cn("object-cover transition-transform duration-700", k === i && "scale-110")} />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Desktop: thumbnails + lens zoom. */}
      <div className={cn("hidden gap-4 lg:grid", images.length > 1 ? "grid-cols-[76px_minmax(0,1fr)]" : "grid-cols-1")}>
        {images.length > 1 && (
          <div className="flex max-h-[min(80vh,900px)] flex-col gap-3 overflow-y-auto hov-noscrollbar" data-lenis-prevent>
            {images.map((src, k) => (
              <button
                key={url(src) + k}
                type="button"
                onMouseEnter={() => setI(k)}
                onFocus={() => setI(k)}
                onClick={() => setI(k)}
                className={cn("relative aspect-[3/4] w-full shrink-0 overflow-hidden bg-[#0C0B0D] transition", k === i ? "opacity-100 outline outline-1 outline-offset-2 outline-gold" : "opacity-55 hover:opacity-100")}
                aria-label={`${k + 1}`}
              >
                <Image src={src} alt="" fill sizes="80px" placeholder={typeof src === "string" ? "empty" : "blur"} className="object-cover" />
              </button>
            ))}
          </div>
        )}
        <div
          className="group relative aspect-[3/4] cursor-zoom-in overflow-hidden bg-[#0C0B0D]"
          data-reveal="curtain"
          onMouseMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            setLens({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
          }}
          onMouseLeave={() => setLens(null)}
          onClick={() => open(all, i)}
        >
          <Image
            key={url(cur)}
            src={cur}
            alt={alt}
            fill
            preload
            placeholder={typeof cur === "string" ? "empty" : "blur"}
            sizes="(min-width: 1024px) 55vw, 100vw"
            style={lens ? { transformOrigin: `${lens.x}% ${lens.y}%` } : undefined}
            className={cn("hov-photo-in object-cover transition-transform duration-500 ease-out", lens ? "scale-[2.1]" : "scale-100")}
          />
          <span className="absolute top-4 left-4 flex items-center gap-1.5 bg-bg/90 px-3 py-1.5 font-mono text-[10px] tracking-[0.24em] text-ink uppercase"><span aria-hidden className="text-gold">✦</span>{badge}</span>
          <span className="absolute right-4 bottom-4 flex items-center gap-2 bg-black/45 px-3 py-2 font-mono text-[10px] tracking-[0.2em] text-white uppercase opacity-0 backdrop-blur transition group-hover:opacity-100">
            <Icon name="search" className="h-3.5 w-3.5" /> {zoomLabel}
          </span>
          {images.length > 1 && (
            <span className="absolute top-4 right-4 rounded-full bg-black/45 px-3 py-1.5 font-mono text-[10px] tracking-[0.2em] text-white backdrop-blur">
              {String(i + 1).padStart(2, "0")} / {String(images.length).padStart(2, "0")}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
