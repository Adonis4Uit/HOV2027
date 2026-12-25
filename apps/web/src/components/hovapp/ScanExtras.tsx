"use client";
/* eslint-disable @next/next/no-img-element */
import { PhotoButtons } from "@/components/ui/PhotoButtons";
import { lightImg } from "@/lib/light-img";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { useFeature } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { colourHex } from "@/lib/colour-names";
import { colourFit, dropScan, garmentColour, getLandmarker, hexRgb, loadImage, scanHistory, scanImage, type FaceScan, type Pt, type ScanEntry } from "@/lib/face-scan";
import { hex, SEASON_PALETTE, type Season } from "@/lib/season";
import { markBadge } from "@/lib/app-badges";
import { askVision, toDataUrl, type VisionAnswer, type VisionGarment } from "@/lib/vision";
import { ScanRing } from "@/components/tools/ScanRing";
import { SiteLink } from "@/components/hovapp/SiteLink";

export type PalettePiece = { slug: string; title: string; colour: string | null; price: React.ReactNode; img: string | null };

const card = "rounded-3xl border border-white/10 bg-white/[0.03] p-5 sm:p-6";
const kicker = "text-[11px] tracking-[0.24em] text-[color:var(--app-gold)] uppercase";
const btn = "inline-flex min-h-10 items-center justify-center gap-2 rounded-full border px-4 text-center text-[11px] tracking-[0.14em] uppercase";
const ghost = "border-white/20 text-[color:var(--app-ink)]";
const gold = "border-[color:var(--app-gold)] bg-[color:var(--app-gold)]/15 text-[color:var(--app-glow)]";
const sw = (h: string, s = "h-6 w-6") => <span className={cn("inline-block shrink-0 rounded-full border border-white/20", s)} style={{ background: h }} />;

/** HOV app › Self scanner extras (each with its own switch in Admin › HOV APP › Features). */
export function ScanExtras({ pieces }: { pieces: PalettePiece[] }) {
  const t = useTranslations("HovApp.extras");
  const ts = useTranslations("HovApp.scan2");
  const on = { history: useFeature("scanHistory"), compare: useFeature("scanCompare"), live: useFeature("scanLive"), couple: useFeature("scanCouple"), shop: useFeature("paletteShop"), garment: useFeature("wardrobeScan") };
  const [list, setList] = useState<ScanEntry[]>([]);
  useEffect(() => {
    const read = () => setList(scanHistory());
    read();
    window.addEventListener("hov-scan", read);
    return () => window.removeEventListener("hov-scan", read);
  }, []);
  const last = list[0];
  const season: Season = last?.season ?? "autumn";
  const nuance = (e: ScanEntry) => ts(`nuance.${e.season}.${e.nuance}.name`);
  if (!Object.values(on).some(Boolean)) return null;
  return (
    <div className="space-y-6">
      <header className="text-center">
        <p className={kicker}>{t("kicker")}</p>
        <h2 className="mt-2 font-display text-3xl leading-tight">{t("title")}</h2>
      </header>
      {on.history && <History list={list} nuance={nuance} />}
      {on.compare && list.length >= 2 && <Compare list={list} nuance={nuance} />}
      {on.live && <LiveDrape season={season} hasScan={!!last} />}
      {on.couple && <Couple />}
      {on.garment && <Garment season={season} hasScan={!!last} />}
      {on.shop && <PaletteShop season={season} hasScan={!!last} pieces={pieces} />}
    </div>
  );
}

function History({ list, nuance }: { list: ScanEntry[]; nuance: (e: ScanEntry) => string }) {
  const t = useTranslations("HovApp.extras");
  if (!list.length) return <section className={card}><p className={kicker}>{t("history.title")}</p><p className="mt-2 text-sm text-[color:var(--app-ink)]/65">{t("history.empty")}</p></section>;
  const pts = [...list].reverse();
  const W = 300, H = 90;
  const x = (i: number) => (pts.length === 1 ? W / 2 : (i / (pts.length - 1)) * (W - 20) + 10);
  const line = (k: "warmth" | "value") => pts.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${(H - 8 - (p.gauges[k] / 100) * (H - 16)).toFixed(1)}`).join(" ");
  const month = (e: ScanEntry) => new Date(e.at).getMonth();
  const avg = (xs: ScanEntry[]) => (xs.length ? Math.round(xs.reduce((s, e) => s + e.gauges.warmth, 0) / xs.length) : null);
  const summer = avg(list.filter((e) => [5, 6, 7].includes(month(e)))), winter = avg(list.filter((e) => [11, 0, 1].includes(month(e))));
  return (
    <section className={card}>
      <p className={kicker}>{t("history.title")}</p>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-4 h-24 w-full" aria-hidden>
        <path d={line("warmth")} fill="none" stroke="#E8B26A" strokeWidth="2" />
        <path d={line("value")} fill="none" stroke="#9FD8FF" strokeWidth="2" strokeDasharray="4 3" />
        {pts.map((p, i) => <circle key={p.at} cx={x(i)} cy={H - 8 - (p.gauges.warmth / 100) * (H - 16)} r="3" fill="#E8B26A" />)}
      </svg>
      <p className="mt-1 flex flex-wrap gap-4 text-[11px] tracking-[0.11em] text-[color:var(--app-ink)]/60 uppercase"><span className="text-[#E8B26A]">— {t("history.warmth")}</span><span className="text-[#9FD8FF]">- - {t("history.light")}</span></p>
      <p className="mt-3 text-sm text-[color:var(--app-ink)]/75">{summer != null && winter != null ? t("history.seasons", { summer, winter }) : t("history.seasonsHint")}</p>
      <ul className="mt-4 space-y-2">
        {list.slice(0, 8).map((e) => (
          <li key={e.at} className="flex items-center gap-3 rounded-2xl border border-white/10 p-3">
            <span className="flex -space-x-1.5">{sw(e.skin)}{sw(e.hair)}{sw(e.eyes)}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-display text-lg leading-tight">{nuance(e)}</span>
              <span className="block text-[11px] tracking-[0.11em] text-[color:var(--app-ink)]/55 uppercase">{new Date(e.at).toLocaleDateString()}</span>
            </span>
            <button type="button" onClick={() => dropScan(e.at)} aria-label={t("history.remove")} className="h-9 w-9 shrink-0 rounded-full border border-white/10 text-[color:var(--app-ink)]/60">×</button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Compare({ list, nuance }: { list: ScanEntry[]; nuance: (e: ScanEntry) => string }) {
  const t = useTranslations("HovApp.extras");
  const ts = useTranslations("HovApp.scan2");
  const [a, setA] = useState(list[1]!.at);
  const [b, setB] = useState(list[0]!.at);
  const A = list.find((x) => x.at === a) ?? list[1]!, B = list.find((x) => x.at === b) ?? list[0]!;
  const sel = (v: string, set: (s: string) => void) => (
    <select value={v} onChange={(e) => set(e.target.value)} className="h-10 w-full min-w-0 rounded-full border border-white/15 bg-transparent px-3 text-xs">
      {list.map((e) => <option key={e.at} value={e.at} className="bg-[#111]">{new Date(e.at).toLocaleString()} · {nuance(e)}</option>)}
    </select>
  );
  return (
    <section className={card}>
      <p className={kicker}>{t("compare.title")}</p>
      <p className="mt-2 text-sm text-[color:var(--app-ink)]/65">{t("compare.lead")}</p>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="min-w-0"><p className="mb-1 text-[11px] tracking-[0.16em] uppercase">{t("compare.before")}</p>{sel(a, setA)}</div>
        <div className="min-w-0"><p className="mb-1 text-[11px] tracking-[0.16em] uppercase">{t("compare.after")}</p>{sel(b, setB)}</div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 text-center">
        {[A, B].map((e, i) => (
          <div key={i} className="rounded-2xl border border-white/10 p-3">
            <div className="flex justify-center -space-x-1.5">{sw(e.skin, "h-8 w-8")}{sw(e.lips, "h-8 w-8")}{sw(e.eyes, "h-8 w-8")}</div>
            <p className="mt-2 font-display text-lg leading-tight">{nuance(e)}</p>
          </div>
        ))}
      </div>
      <ul className="mt-4 space-y-2">
        {(["warmth", "value", "chroma", "contrast"] as const).map((k) => {
          const d = B.gauges[k] - A.gauges[k];
          return (
            <li key={k} className="flex items-center justify-between gap-3 text-sm">
              <span className="min-w-0 truncate">{ts(`gauge.${k}.title`)}</span>
              <span className="font-mono text-xs">{A.gauges[k]} → {B.gauges[k]} <span className={cn(d > 0 ? "text-[#9be3b0]" : d < 0 ? "text-[#ffb3b3]" : "text-white/50")}>{d > 0 ? "+" : ""}{d}</span></span>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-xs text-[color:var(--app-ink)]/60">{A.season === B.season ? t("compare.same") : t("compare.changed")}</p>
    </section>
  );
}

function LiveDrape({ season, hasScan }: { season: Season; hasScan: boolean }) {
  const t = useTranslations("HovApp.extras");
  const [open, setOpen] = useState(false);
  const [i, setI] = useState(0);
  const [err, setErr] = useState("");
  const [s, setS] = useState<Season>(season);
  const video = useRef<HTMLVideoElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const colours = SEASON_PALETTE[s].colors;
  const idx = useRef(0);
  idx.current = i;
  useEffect(() => setS(season), [season]);
  useEffect(() => {
    if (!open) return;
    let stream: MediaStream | null = null, raf = 0, last = 0, alive = true;
    let lm: Pt[] | null = null;
    const small = document.createElement("canvas");
    small.width = 240; small.height = 320;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 720 }, height: { ideal: 960 } }, audio: false });
        if (!alive || !video.current) return;
        video.current.srcObject = stream;
        await video.current.play();
      } catch { setErr(t("live.noCamera")); return; }
      const lmk = await getLandmarker().catch(() => null);
      const draw = (now: number) => {
        raf = requestAnimationFrame(draw);
        const v = video.current, c = cv.current;
        if (!v || !c || !v.videoWidth) return;
        const W = c.clientWidth, H = c.clientHeight;
        if (c.width !== W) { c.width = W; c.height = H; }
        const g = c.getContext("2d")!;
        if (lmk && now - last > 180) {
          last = now;
          const sg = small.getContext("2d")!;
          const k = Math.max(240 / v.videoWidth, 320 / v.videoHeight);
          sg.drawImage(v, (v.videoWidth - 240 / k) / 2, (v.videoHeight - 320 / k) / 2, 240 / k, 320 / k, 0, 0, 240, 320);
          try { lm = (lmk.detect(small)?.faceLandmarks?.[0] as Pt[] | undefined) ?? null; } catch { lm = null; }
        }
        g.clearRect(0, 0, W, H);
        const col = SEASON_PALETTE[s].colors[idx.current % SEASON_PALETTE[s].colors.length]!;
        // The drape: from just under the chin to the bottom, wide at the shoulders (mirrored like the preview).
        const chin = lm ? { x: (1 - lm[152]!.x) * W, y: lm[152]!.y * H } : { x: W / 2, y: H * 0.68 };
        const half = lm ? Math.abs(lm[454]!.x - lm[234]!.x) * W * 0.75 : W * 0.28;
        g.fillStyle = col;
        g.globalAlpha = 0.92;
        g.beginPath();
        g.moveTo(chin.x - half, chin.y + 18);
        g.quadraticCurveTo(chin.x, chin.y + 4, chin.x + half, chin.y + 18);
        g.lineTo(W, H); g.lineTo(0, H); g.closePath();
        g.fill();
        g.globalAlpha = 1;
      };
      raf = requestAnimationFrame(draw);
    })();
    return () => { alive = false; cancelAnimationFrame(raf); stream?.getTracks().forEach((x) => x.stop()); };
  }, [open, s, t]);
  return (
    <section className={card}>
      <p className={kicker}>{t("live.title")}</p>
      <p className="mt-2 text-sm text-[color:var(--app-ink)]/65">{hasScan ? t("live.lead") : t("live.noScan")}</p>
      {!open ? (
        <button type="button" onClick={() => { setErr(""); setOpen(true); }} className={cn(btn, gold, "mt-4")}>{t("live.open")}</button>
      ) : (
        <div className="mt-4">
          <div className="relative mx-auto aspect-[3/4] w-full max-w-sm overflow-hidden rounded-3xl bg-black">
            <video ref={video} playsInline muted className="h-full w-full -scale-x-100 object-cover" />
            <canvas ref={cv} className="pointer-events-none absolute inset-0 h-full w-full" />
            {err && <p className="absolute inset-x-4 top-4 rounded-2xl bg-black/70 p-3 text-center text-sm">{err}</p>}
          </div>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {(["spring", "summer", "autumn", "winter"] as Season[]).map((x) => (
              <button key={x} type="button" onClick={() => { setS(x); setI(0); }} className={cn(btn, x === s ? gold : ghost, "min-h-8 px-3")}>{t(`season.${x}`)}</button>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {colours.map((c, k) => (
              <button key={c} type="button" aria-label={c} onClick={() => setI(k)} className={cn("h-8 w-8 rounded-full border-2", k === i ? "border-white" : "border-transparent")} style={{ background: c }} />
            ))}
          </div>
          <div className="mt-4 flex justify-center gap-2">
            <button type="button" onClick={() => setI((x) => (x + colours.length - 1) % colours.length)} className={cn(btn, ghost)}>←</button>
            <button type="button" onClick={() => setOpen(false)} className={cn(btn, ghost)}>{t("close")}</button>
            <button type="button" onClick={() => setI((x) => (x + 1) % colours.length)} className={cn(btn, ghost)}>→</button>
          </div>
        </div>
      )}
    </section>
  );
}

function Couple() {
  const t = useTranslations("HovApp.extras");
  const ts = useTranslations("HovApp.scan2");
  const [res, setRes] = useState<[FaceScan | null, FaceScan | null]>([null, null]);
  const [busy, setBusy] = useState<number | null>(null);
  const [err, setErr] = useState("");
  const pick = async (k: 0 | 1, f?: File) => {
    if (!f) return;
    setBusy(k); setErr("");
    try {
      const r = await scanImage(await loadImage(f));
      if (!r) setErr(t("couple.noFace"));
      setRes((x) => (k === 0 ? [r, x[1]] : [x[0], r]));
    } catch { setErr(t("couple.noFace")); }
    setBusy(null);
  };
  const [A, B] = res;
  useEffect(() => { if (A && B) markBadge("couple"); }, [A, B]);
  let shared: string[] = [];
  if (A && B) {
    const pa = SEASON_PALETTE[A.reading.season], pb = SEASON_PALETTE[B.reading.season];
    shared = [...new Set([...pa.colors, ...pb.colors])]
      .map((h) => ({ h, s: Math.min(colourFit(hexRgb(h), pa.colors, pa.avoid).score, colourFit(hexRgb(h), pb.colors, pb.avoid).score) }))
      .sort((x, y) => y.s - x.s).slice(0, 8).map((x) => x.h);
  }
  return (
    <section className={card}>
      <p className={kicker}>{t("couple.title")}</p>
      <p className="mt-2 text-sm text-[color:var(--app-ink)]/65">{t("couple.lead")}</p>
      <div className="mt-4 grid grid-cols-2 gap-3">
        {([0, 1] as const).map((k) => {
          const r = res[k];
          return (
            <div key={k} className="flex min-h-36 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-white/20 p-3 text-center">
              {busy === k ? <span className="text-xs">…</span> : r ? (
                <>
                  <span className="flex -space-x-1.5">{sw(r.reading.skin, "h-7 w-7")}{sw(r.reading.hair, "h-7 w-7")}{sw(r.reading.eyes, "h-7 w-7")}</span>
                  <span className="font-display text-base leading-tight">{ts(`nuance.${r.reading.season}.${r.nuance}.name`)}</span>
                </>
              ) : <span className="text-[15px]">{k === 0 ? t("couple.you") : t("couple.them")}</span>}
              <PhotoButtons className="justify-center" disabled={busy !== null} onFiles={(f) => void pick(k, f[0])} />
            </div>
          );
        })}
      </div>
      {err && <p className="mt-3 text-sm text-[#ffb3b3]">{err}</p>}
      {shared.length > 0 && (
        <div className="mt-5">
          <p className="text-[11px] tracking-[0.16em] uppercase">{t("couple.shared")}</p>
          <div className="mt-3 flex flex-wrap gap-2">{shared.map((h) => sw(h, "h-10 w-10"))}</div>
          <p className="mt-3 text-sm text-[color:var(--app-ink)]/70">{A!.reading.season === B!.reading.season ? t("couple.same") : t("couple.mix")}</p>
        </div>
      )}
    </section>
  );
}

function Garment({ season, hasScan }: { season: Season; hasScan: boolean }) {
  const t = useTranslations("HovApp.extras");
  const aiOn = useFeature("ai");
  const locale = useLocale();
  const [out, setOut] = useState<{ src: string; col: string; score: number; best: string; ai?: VisionGarment; model?: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [shot, setShot] = useState("");
  const [aiDone, setAiDone] = useState(false);
  const run = useRef(0);
  const go = async (f?: File) => {
    if (!f) return;
    setErr("");
    const id = ++run.current;
    try {
      const img = await loadImage(f);
      setShot(img.src);
      const p = SEASON_PALETTE[season];
      // The photo goes to the AI at once (it sees the piece and not the background); the ring runs until it answers,
      // then everything is filled in together. The reading made on the phone is kept only if the AI does not answer.
      const c = garmentColour(img);
      setOut(null);
      setAiDone(false);
      setBusy(true);
      // With the AI switched off in Admin the photo is never sent: the reading made on the phone is used.
      const r: VisionAnswer<VisionGarment> = aiOn ? await askVision<VisionGarment>("garment", toDataUrl(img), locale) : { ok: false, error: "off" };
      if (id !== run.current) return;
      setAiDone(true);
      await new Promise((ok) => window.setTimeout(ok, 650));
      if (id !== run.current) return;
      setBusy(false);
      if (r.ok && r.data.is_garment && r.data.colors?.length) {
        // Score = each colour of the piece weighed by how much of it there is.
        const fits = r.data.colors.map((x) => ({ x, f: colourFit(hexRgb(x.hex), p.colors, p.avoid) }));
        const score = Math.round(fits.reduce((a, y) => a + y.f.score * (y.x.share || 1 / fits.length), 0));
        setOut({ src: img.src, col: r.data.colors[0]!.hex, score, best: fits[0]!.f.best, ai: r.data, model: r.model });
      } else if (r.ok && !r.data.is_garment) {
        setErr(t("garment.notGarment"));
        return;
      } else if (c) setOut({ src: img.src, col: hex(c), ...colourFit(c, p.colors, p.avoid) });
      else return setErr(t("garment.fail"));
      markBadge("garment");
    } catch { setBusy(false); setErr(t("garment.fail")); }
  };
  const verdict = out ? (out.score >= 70 ? "yes" : out.score >= 45 ? "maybe" : "no") : null;
  const ai = out?.ai;
  const facts = ai ? ([["material", ai.material], ["pattern", ai.pattern], ["style", ai.style], ["era", ai.era], ["fit", ai.fit]] as const).filter(([, v]) => !!v) : [];
  return (
    <section className={card}>
      <p className={kicker}>{t("garment.title")}</p>
      <p className="mt-2 text-sm text-[color:var(--app-ink)]/65">{hasScan ? t("garment.lead", { season: t(`season.${season}`) }) : t("garment.noScan")}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <label className={cn(btn, gold, "cursor-pointer pointer-fine:hidden")}>
          <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => void go(e.target.files?.[0])} />
          {t("garment.pick")}
        </label>
        <label className={cn(btn, "cursor-pointer border border-[color:var(--app-gold)]/50")}>
          <input type="file" accept="image/*" className="sr-only" onChange={(e) => void go(e.target.files?.[0])} />
          {t("garment.gallery")}
        </label>
      </div>
      {busy && shot && (
        <div className="relative mx-auto mt-4 aspect-[3/4] w-full max-w-[15rem] overflow-hidden rounded-2xl border border-[color:var(--app-gold)]/40">
          <img src={shot} alt="" className="absolute inset-0 h-full w-full object-cover" />
          <span className="absolute inset-0 [background-image:linear-gradient(rgba(231,201,142,0.16)_1px,transparent_1px),linear-gradient(90deg,rgba(231,201,142,0.16)_1px,transparent_1px)] [background-size:20px_20px]" />
          <span className="hov-scanline absolute inset-x-0 h-16 bg-gradient-to-b from-transparent via-[#E7C98E]/60 to-transparent" />
          <span className="absolute inset-0 flex items-center justify-center bg-black/40 px-3 backdrop-blur-[2px]"><ScanRing key={run.current} done={aiDone} kind="garment" tone="dark" size={112} /></span>
        </div>
      )}
      {err && <p className="mt-3 text-sm text-[#ffb3b3]">{err}</p>}
      {ai && (
        <div className="mt-5 animate-[hov-fade-in_.6s_both] space-y-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <p className="text-[11px] tracking-[0.16em] text-[color:var(--app-glow)] uppercase">{t("garment.aiTitle")}</p>
          {ai.type && <p className="font-display text-2xl leading-tight break-words">{ai.type}</p>}
          {ai.summary && <p className="text-sm leading-relaxed text-[color:var(--app-ink)]/85">{ai.summary}</p>}
          {!!ai.colors?.length && (
            <div className="flex flex-wrap gap-2">
              {ai.colors.map((x) => (
                <span key={x.hex} className="inline-flex min-w-0 items-center gap-1.5 rounded-full border border-white/10 px-2.5 py-1 text-xs">
                  {sw(x.hex, "h-4 w-4")}<span className="truncate">{x.name}</span><span className="font-mono text-[11px] opacity-60">{Math.round(x.share * 100)}%</span>
                </span>
              ))}
            </div>
          )}
          {facts.length > 0 && (
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
              {facts.map(([k, v]) => (
                <div key={k} className="min-w-0"><dt className="text-[11px] tracking-[0.12em] uppercase opacity-55">{t(`garment.f.${k}`)}</dt><dd className="break-words">{v}</dd></div>
              ))}
            </dl>
          )}
          {!!ai.details?.length && <p className="text-xs text-[color:var(--app-ink)]/70">{ai.details.join(" · ")}</p>}
          {!!ai.pairs_with?.length && (
            <div><p className="text-[11px] tracking-[0.12em] uppercase opacity-55">{t("garment.pairs")}</p><ul className="mt-1 list-disc space-y-0.5 ps-4 text-xs">{ai.pairs_with.map((x) => <li key={x}>{x}</li>)}</ul></div>
          )}
          {ai.care && <p className="text-xs text-[color:var(--app-ink)]/70">{t("garment.care")}: {ai.care}</p>}
        </div>
      )}
      {out && verdict && (
        <div className="mt-5 grid grid-cols-[96px_1fr] gap-4">
          <img src={out.src} alt="" className="aspect-[3/4] w-24 rounded-2xl object-cover" />
          <div className="min-w-0">
            <p className={cn("font-display text-2xl leading-tight", verdict === "yes" ? "text-[#9be3b0]" : verdict === "maybe" ? "text-[color:var(--app-glow)]" : "text-[#ffb3b3]")}>{t(`garment.${verdict}`)}</p>
            <p className="mt-1 font-mono text-xs">{out.score}/100</p>
            <p className="mt-3 flex flex-wrap items-center gap-2 text-xs">{sw(out.col)} {t("garment.its")} · {sw(out.best)} {t("garment.closest")}</p>
            <p className="mt-2 text-xs text-[color:var(--app-ink)]/65">{t(`garment.${verdict}Tip`)}</p>
          </div>
        </div>
      )}
    </section>
  );
}

function PaletteShop({ season, hasScan, pieces }: { season: Season; hasScan: boolean; pieces: PalettePiece[] }) {
  const t = useTranslations("HovApp.extras");
  const p = SEASON_PALETTE[season];
  const list = pieces
    .map((x) => { const h = colourHex(x.colour); return h ? { ...x, h, score: colourFit(hexRgb(h), p.colors, p.avoid).score } : null; })
    .filter((x): x is NonNullable<typeof x> => !!x && x.score >= 55)
    .sort((a, b) => b.score - a.score)
    .slice(0, 6);
  return (
    <section className={card}>
      <p className={kicker}>{t("shop.title")}</p>
      <p className="mt-2 text-sm text-[color:var(--app-ink)]/65">{hasScan ? t("shop.lead", { season: t(`season.${season}`) }) : t("shop.noScan")}</p>
      {list.length ? (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {list.map((x) => (
            <SiteLink key={x.slug} href={`/shop/${x.slug}`} className="group min-w-0 overflow-hidden rounded-2xl border border-white/10">
              <span className="relative block aspect-[3/4] bg-white/5">
                {x.img && <img {...lightImg(x.img, 192)} alt="" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" loading="lazy" />}
                <span className="absolute top-2 right-2">{sw(x.h, "h-5 w-5")}</span>
              </span>
              <span className="block p-2.5">
                <span className="block truncate font-display text-base leading-tight">{x.title}</span>
                <span className="block font-mono text-[11px] text-[color:var(--app-ink)]/70">{x.price}</span>
              </span>
            </SiteLink>
          ))}
        </div>
      ) : <p className="mt-3 text-sm text-[color:var(--app-ink)]/60">{t("shop.none")}</p>}
    </section>
  );
}
