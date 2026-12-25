"use client";
import { useEffect, useState } from "react";

/** Thin gold bar under the header that fills as the article is read. */
export function ReadingProgress() {
  const [p, setP] = useState(0);
  useEffect(() => {
    const el = document.querySelector<HTMLElement>("[data-article-body]");
    const on = () => {
      if (!el) return;
      const r = el.getBoundingClientRect();
      const total = r.height - window.innerHeight * 0.6;
      setP(Math.min(1, Math.max(0, -r.top / Math.max(1, total))));
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return <div aria-hidden className="fixed inset-x-0 top-[var(--hov-header-h,64px)] z-40 h-[2px] origin-left bg-gold" style={{ transform: `scaleX(${p})` }} />;
}

/** Copy the link or send it to WhatsApp, Pinterest, Facebook, X; the phone's own share sheet when it has one. */
export function ShareBar({ title, labels }: { title: string; labels: { share: string; copy: string; copied: string } }) {
  const [done, setDone] = useState(false);
  const [url, setUrl] = useState("");
  useEffect(() => setUrl(location.href), []);
  const enc = encodeURIComponent;
  const links = [
    ["WhatsApp", `https://wa.me/?text=${enc(`${title} ${url}`)}`],
    ["Pinterest", `https://pinterest.com/pin/create/button/?url=${enc(url)}&description=${enc(title)}`],
    ["Facebook", `https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`],
    ["X", `https://x.com/intent/post?url=${enc(url)}&text=${enc(title)}`],
  ];
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="mr-2 text-[11px] tracking-[0.22em] text-muted uppercase">{labels.share}</span>
      <button
        type="button"
        onClick={async () => {
          if (navigator.share) {
            try { await navigator.share({ title, url }); return; } catch { /* closed */ }
          }
          try { await navigator.clipboard.writeText(url); setDone(true); setTimeout(() => setDone(false), 1800); } catch { /* blocked */ }
        }}
        className="h-9 border border-hairline px-4 text-[11px] tracking-[0.16em] uppercase transition hover:border-ink"
      >
        {done ? labels.copied : labels.copy}
      </button>
      {links.map(([n, href]) => (
        <a key={n} href={href} target="_blank" rel="noopener noreferrer" className="h-9 border border-hairline px-4 py-2.5 text-[11px] tracking-[0.16em] uppercase transition hover:border-gold hover:text-gold">{n}</a>
      ))}
    </div>
  );
}
