"use client";
import type { Sign } from "@hov/astro/zodiac";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { DeckFace } from "@/components/matrix/DeckBits";
import { Link } from "@/i18n/navigation";

export type YearFigure = { k: "orders" | "reports" | "readings" | "people" | "cards" | "diary" | "scans" | "hearts" | "points"; n: number };
export type YearLook = { year: number; card: number; title: string; style: string; numeral: string; personal: number; word: string; essence: string } | null;

/** Counts up to a number when it comes into view. */
function Count({ n }: { n: number }) {
  const fmt = useFormatter();
  const ref = useRef<HTMLSpanElement>(null);
  const [v, setV] = useState(n);
  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e?.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const go = (t: number) => { const q = Math.min(1, (t - t0) / 1100); setV(Math.round(n * (1 - (1 - q) ** 3))); if (q < 1) raf = requestAnimationFrame(go); };
      raf = requestAnimationFrame(go);
    });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [n]);
  return <span ref={ref}>{fmt.number(v)}</span>;
}

export function YearRecap({ year, name, figures, now, next, venus, colours, path }: { year: number; name: string; figures: YearFigure[]; now: YearLook; next: YearLook; venus: Sign | null; colours: string[]; path: number | null }) {
  const t = useTranslations("MyYear");
  const tIn = useTranslations("SignsIn");
  const tSt = useTranslations("Style");
  const fmt = useFormatter();
  const [busy, setBusy] = useState(false);
  const top = figures.slice(0, 4);

  /** A 1080×1920 card for stories, drawn in the browser: first name, the figures, the card of the year. Nothing is uploaded. */
  const share = async () => {
    setBusy(true);
    try {
      const probe = document.querySelector(".font-display"), display = probe ? getComputedStyle(probe).fontFamily : "Georgia, serif", sans = getComputedStyle(document.body).fontFamily;
      await document.fonts?.ready;
      const W = 1080, H = 1920, c = document.createElement("canvas"); c.width = W; c.height = H;
      const x = c.getContext("2d")!;
      x.fillStyle = "#0C0B0D"; x.fillRect(0, 0, W, H);
      colours.slice(0, 3).forEach((h, i) => { const cx = W * (0.15 + i * 0.35), cy = H * (0.12 + i * 0.36), g = x.createRadialGradient(cx, cy, 0, cx, cy, 760); g.addColorStop(0, `${h}88`); g.addColorStop(1, `${h}00`); x.fillStyle = g; x.fillRect(0, 0, W, H); });
      const G = "#E3C98F", K = "#F5EEE1"; x.textAlign = "center";
      x.strokeStyle = `${G}66`; x.lineWidth = 2; x.strokeRect(46, 46, W - 92, H - 92);
      const line = (s: string, y: number, font: string, col: string, max = W - 200) => { x.font = font; x.fillStyle = col; let q = s; while (x.measureText(q).width > max && q.length > 4) q = `${q.slice(0, -2).trimEnd()}…`; x.fillText(q, W / 2, y); };
      line("HOUSE OF VENUS", 170, `500 30px ${sans}`, G); line(name ? t("shareTitle", { name }) : t("title", { year }), 290, `400 64px ${display}`, K); line(String(year), 560, `400 300px ${display}`, G);
      let y = 760;
      for (const f of top) { line(fmt.number(f.n), y, `400 120px ${display}`, K); line(t(`f.${f.k}`, { n: f.n }), y + 50, `400 34px ${sans}`, `${K}CC`); y += 200; }
      if (!top.length && venus) { line(t("venusIn", { sign: tIn(venus) }), 860, `400 74px ${display}`, K); line(tSt(`${venus}.archetype`), 960, `italic 400 56px ${display}`, G); }
      if (now) { line(t("cardOf", { year }), 1620, `400 32px ${sans}`, `${K}CC`); line(`${now.numeral} · ${now.title}`, 1700, `italic 400 66px ${display}`, G); }
      line("houseofvenus.pl", H - 100, `400 30px ${sans}`, `${K}AA`);
      const b = await new Promise<Blob | null>((r) => c.toBlob(r, "image/png"));
      if (!b) return;
      const file = new File([b], `house-of-venus-${year}.png`, { type: "image/png" });
      const nav = navigator as Navigator & { canShare?: (d: { files: File[] }) => boolean };
      if (matchMedia("(pointer: coarse)").matches && nav.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: t("title", { year }) }).catch(() => {});
      else { const u = URL.createObjectURL(b), a = document.createElement("a"); a.href = u; a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); }
    } finally { setBusy(false); }
  };

  const Look = ({ d, soon }: { d: NonNullable<YearLook>; soon?: boolean }) => (
    <article className={`grid grid-cols-[110px_minmax(0,1fr)] gap-5 rounded-[18px] border p-5 md:grid-cols-[150px_minmax(0,1fr)] md:gap-7 md:p-7 ${soon ? "border-gold bg-gold/5" : "border-hairline"}`}>
      <div className="relative aspect-[2/3] self-start overflow-hidden rounded-[8px] shadow-xl"><DeckFace n={d.card} sizes="150px" /></div>
      <div className="min-w-0">
        <h3 className="font-display text-2xl leading-tight">{soon ? t("nextTitle", { year: d.year }) : t("cardOf", { year: d.year })}</h3>
        <p className="mt-2 font-display text-xl text-gold italic">{d.numeral} · {d.title}</p>
        <p className="mt-3 text-[15px] leading-relaxed">{d.style}</p>
        <p className="mt-4 border-t border-hairline pt-4 text-sm leading-relaxed text-muted"><span className="text-ink">{t("personal", { n: d.personal })}: {d.word}.</span> {d.essence}</p>
      </div>
    </article>
  );
  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-[24px] bg-[#0C0B0D] p-6 text-[#F5EEE1] md:p-10">
        {colours.slice(0, 3).map((h, i) => <span key={i} aria-hidden className="absolute h-80 w-80 rounded-full opacity-45 blur-3xl" style={{ background: h, left: `${i * 34 - 8}%`, top: `${i % 2 ? 50 : -30}%` }} />)}
        <div className="relative">
          <h1 className="font-display text-[clamp(2.4rem,6vw,4.6rem)] leading-[0.95]">{t("title", { year })}</h1>
          <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-[#F5EEE1]/80">{figures.length ? t("lead") : t("empty")}</p>
          {figures.length > 0 && <dl className="mt-8 grid grid-cols-2 gap-x-5 gap-y-7 md:grid-cols-3">{figures.map((f) => <div key={f.k} className="flex flex-col-reverse justify-end"><dt className="mt-1 text-sm leading-snug text-[#F5EEE1]/75">{t(`f.${f.k}`, { n: f.n })}</dt><dd className="font-display text-6xl leading-none text-[#E3C98F]"><Count n={f.n} /></dd></div>)}</dl>}
          {(venus || path) && <p className="mt-8 border-t border-white/15 pt-5 text-sm text-[#F5EEE1]/80">{[venus && `${t("venusIn", { sign: tIn(venus) })}, ${tSt(`${venus}.archetype`)}`, path && t("path", { n: path })].filter(Boolean).join(" · ")}</p>}
          <button type="button" disabled={busy} onClick={() => void share()} className="mt-7 inline-flex min-h-12 items-center rounded-full bg-[#E3C98F] px-6 text-sm text-black hover:bg-white disabled:opacity-60">{t("share")}</button>
        </div>
      </section>
      <div className="grid gap-5 2xl:grid-cols-2">{now && <Look d={now} />}{next && <Look d={next} soon />}</div>
      {!figures.length && <p className="flex flex-wrap gap-3"><Link href="/tarot" className="rounded-full border border-hairline px-5 py-3 text-sm hover:border-gold">{t("go.tarot")}</Link><Link href="/account/passports" className="rounded-full border border-hairline px-5 py-3 text-sm hover:border-gold">{t("go.passport")}</Link></p>}
    </div>
  );
}
