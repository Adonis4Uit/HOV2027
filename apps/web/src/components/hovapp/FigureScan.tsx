"use client";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { cleanMeasures, euSize, figureOf, loadMeasures, MEASURE_KEYS, MEASURE_RANGE, saveMeasures, type Figure, type Measures } from "@/lib/figure";

/** The outline of a figure from its measures: shoulders, bust, waist and hips become the widths of one soft path. */
export function FigureOutline({ m, scanning, className }: { m: Measures; scanning?: boolean; className?: string }) {
  const H = m.height ?? 168, k = 300 / H;
  const half = (cm: number | undefined, d: number) => ((cm ?? d) / Math.PI / 2) * 1.32 * k;
  const sh = Math.max(((m.shoulders ?? 39) / 2) * k, half(m.bust, 90) * 0.98), b = half(m.bust, 90), w = half(m.waist, 70), h = half(m.hips, 96);
  const x = 80;
  const side = (s: 1 | -1) => `C ${x + s * (sh + 2)} 62, ${x + s * (b + 4)} 78, ${x + s * b} 96 C ${x + s * (b - 2)} 116, ${x + s * w} 122, ${x + s * w} 138 C ${x + s * w} 156, ${x + s * h} 160, ${x + s * h} 178 C ${x + s * (h - 1)} 215, ${x + s * (h * 0.62)} 260, ${x + s * (h * 0.42)} 332`;
  return (
    <svg viewBox="0 0 160 344" className={className} aria-hidden>
      <defs>
        <linearGradient id="hov-fig" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--app-orb1)" stopOpacity=".9" /><stop offset="1" stopColor="var(--app-orb2)" stopOpacity=".55" /></linearGradient>
      </defs>
      <ellipse cx={x} cy="24" rx="13" ry="16" fill="url(#hov-fig)" />
      <path d={`M ${x - 6} 40 L ${x - 6} 50 C ${x - 12} 54, ${x - sh} 54, ${x - sh} 60 ${side(-1)} L ${x} 332 L ${x} 210 L ${x} 332 L ${x + h * 0.42} 332 C ${x + h * 0.62} 260, ${x + (h - 1)} 215, ${x + h} 178 C ${x + h} 160, ${x + w} 156, ${x + w} 138 C ${x + w} 122, ${x + (b - 2)} 116, ${x + b} 96 C ${x + (b + 4)} 78, ${x + (sh + 2)} 62, ${x + sh} 60 C ${x + sh} 54, ${x + 12} 54, ${x + 6} 50 L ${x + 6} 40 Z`} fill="url(#hov-fig)" stroke="var(--app-glow)" strokeOpacity=".7" strokeWidth="1" />
      {[[96, b], [138, w], [178, h]].map(([y, r]) => <line key={y} x1={x - r! - 6} x2={x + r! + 6} y1={y} y2={y} stroke="var(--app-glow)" strokeOpacity=".8" strokeWidth=".8" strokeDasharray="3 3" />)}
      {scanning && <rect x="0" width="160" height="26" fill="var(--app-glow)" opacity=".5"><animate attributeName="y" values="-26;344;-26" dur="1.8s" repeatCount="indefinite" /></rect>}
    </svg>
  );
}

/**
 * HOV app › Self scanner › the figure: the visitor's measures (kept on the phone) become an outline, a figure type and
 * the lines that suit it. The same measures are used to compare with the centimetres of a boutique piece.
 */
export function FigureScan() {
  const t = useTranslations("HovApp.figure");
  const [m, setM] = useState<Measures>({});
  const [busy, setBusy] = useState(false);
  const [fig, setFig] = useState<Figure | null>(null);
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    const s = loadMeasures();
    setM(s);
    setFig(figureOf(s));
  }, []);
  const ready = !!(m.bust && m.waist && m.hips);
  const read = () => {
    const c = cleanMeasures(m);
    setBusy(true);
    setFig(null);
    window.setTimeout(() => {
      setBusy(false);
      setFig(figureOf(c));
      saveMeasures(c);
      setSaved(true);
    }, 1900);
  };
  const size = euSize(m);
  return (
    <section id="figure" className="scroll-mt-24 overflow-hidden rounded-[2rem] border border-white/10 bg-white/[0.03]">
      <div className="grid gap-6 p-6 sm:grid-cols-[1fr_11rem] sm:items-center">
        <div>
          <p className="text-[11px] tracking-[0.24em] text-[color:var(--app-gold)] uppercase">{t("kicker")}</p>
          <h2 className="mt-2 font-display text-3xl leading-tight">{t("title")}</h2>
          <p className="mt-2 text-sm leading-relaxed text-[color:var(--app-ink)]/70">{t("lead")}</p>
          <div className="mt-5 grid grid-cols-2 gap-2.5">
            {MEASURE_KEYS.map((k) => (
              <label key={k} className="block">
                <span className="block text-[11px] tracking-[0.10em] text-[color:var(--app-ink)]/55 uppercase">{t(`m.${k}`)}</span>
                <span className="mt-1 flex items-center rounded-xl border border-white/15 bg-black/25 px-3">
                  <input inputMode="decimal" value={m[k] ?? ""} placeholder={String(Math.round((MEASURE_RANGE[k][0] + MEASURE_RANGE[k][1]) / 2))} onChange={(e) => { setSaved(false); setM({ ...m, [k]: e.target.value === "" ? undefined : Number(e.target.value.replace(",", ".")) || undefined }); }} className="h-11 w-full bg-transparent text-base outline-none placeholder:text-white/20" />
                  <span className="text-[11px] text-[color:var(--app-ink)]/45">cm</span>
                </span>
              </label>
            ))}
          </div>
          <button type="button" disabled={!ready || busy} onClick={read} className="mt-5 h-12 w-full rounded-xl bg-[linear-gradient(135deg,var(--app-btn1),var(--app-btn2))] text-[11px] font-medium tracking-[0.16em] text-[#1A0410] uppercase disabled:opacity-40">{busy ? t("reading") : t("read")}</button>
          <p className="mt-3 text-[11px] text-[color:var(--app-ink)]/45">{saved ? t("saved") : t("private")}</p>
        </div>
        <FigureOutline m={m} scanning={busy} className="mx-auto h-64 w-auto sm:h-80" />
      </div>
      {fig && (
        <div className="animate-[hov-rise_.5s_ease_backwards] border-t border-white/10 bg-[linear-gradient(150deg,rgb(var(--app-tint)/.4),rgb(var(--app-deep)/.7))] p-6">
          <p className="text-[11px] tracking-[0.24em] text-[color:var(--app-gold)] uppercase">{t("resultKicker")}</p>
          <h3 className="mt-2 font-display text-4xl leading-none">{t(`type.${fig}.name`)}</h3>
          <p className="mt-3 text-sm leading-relaxed text-[color:var(--app-ink)]/80">{t(`type.${fig}.text`)}</p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-[11px] tracking-[0.19em] text-[color:var(--app-ink)]/55 uppercase">{t("wear")}</p>
              <ul className="mt-2 space-y-1.5 text-sm text-[color:var(--app-ink)]/85">{(t.raw(`type.${fig}.wear`) as string[]).map((x) => <li key={x} className="flex gap-2"><span className="text-[color:var(--app-gold)]">✦</span>{x}</li>)}</ul>
            </div>
            <div>
              <p className="text-[11px] tracking-[0.19em] text-[color:var(--app-ink)]/55 uppercase">{t("avoid")}</p>
              <p className="mt-2 text-sm leading-relaxed text-[color:var(--app-ink)]/75">{t(`type.${fig}.avoid`)}</p>
              {size && <p className={cn("mt-4 inline-flex items-center gap-2 rounded-full border border-white/15 px-3 py-1.5 text-[11px] tracking-[0.13em] uppercase")}>{t("size", { n: size })}</p>}
            </div>
          </div>
          <div className="mt-6 flex flex-wrap gap-2">
            <Link href="/hovapp/fitting" className="inline-flex h-11 items-center rounded-full bg-[color:var(--app-ink)] px-5 text-[11px] tracking-[0.16em] text-[#0C0B0D] uppercase">{t("toFitting")}</Link>
            <Link href="/hovapp/scanner/wardrobe" className="inline-flex h-11 items-center rounded-full border border-white/20 px-5 text-[11px] tracking-[0.16em] uppercase">{t("toWardrobe")}</Link>
          </div>
        </div>
      )}
    </section>
  );
}
