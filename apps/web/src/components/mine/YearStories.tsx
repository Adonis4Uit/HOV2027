"use client";
// Idea 33 of N48 (switch «yearStories»): the year in vertical pictures for the stories. Drawn here, in the browser: nothing is uploaded, and no question or note
// she wrote ever appears on them.
import type { Sign } from "@hov/astro/zodiac";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { savePicture, serifOf, wrap } from "@/components/cycles/save";
import { Icon } from "@/components/icons/Icon";
import { useFeature } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { lightUrl } from "@/lib/light-img";
import type { MyYear } from "@/lib/my-year";
import { personalCycles, yearArcanum } from "@/lib/numerology";
import { usePieceNames } from "@/lib/piece-names";
import { COLOURS, PALETTES } from "@/lib/style";
import { track } from "@/lib/track";
import { GOLD_BTN, H2, lineOf, useCardName } from "./kit";

const W = 1080, H = 1920, GOLD = "#E3C98F", INK = "#F5EEE1";
type Ctx = { x: CanvasRenderingContext2D; serif: string; sans: string };
type Slide = { k: string; draw: (c: Ctx) => Promise<void> | void };
const load = (src: string) => new Promise<HTMLImageElement | null>((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
/** The picture fills the box, cut at the edges, with soft corners. */
function cover(x: CanvasRenderingContext2D, i: HTMLImageElement, l: number, t: number, w: number, h: number, r = 14) {
  const k = Math.max(w / i.naturalWidth, h / i.naturalHeight), sw = w / k, sh = h / k;
  x.save(); x.beginPath(); x.roundRect(l, t, w, h, r); x.clip(); x.drawImage(i, (i.naturalWidth - sw) / 2, (i.naturalHeight - sh) / 2, sw, sh, l, t, w, h); x.restore();
}
function ground({ x, sans }: Ctx, glow: string[], foot = INK) {
  x.fillStyle = "#0E0B10"; x.fillRect(0, 0, W, H);
  glow.slice(0, 3).forEach((h, i) => { const cx = W * [0.9, 0.05, 0.75][i]!, cy = H * [0.08, 0.5, 0.95][i]!, g = x.createRadialGradient(cx, cy, 0, cx, cy, 860); g.addColorStop(0, `${h}8c`); g.addColorStop(1, `${h}00`); x.fillStyle = g; x.fillRect(0, 0, W, H); });
  sign({ x, sans }, foot);
}
function sign({ x, sans }: Pick<Ctx, "x" | "sans">, col: string) { x.textAlign = "center"; x.fillStyle = `${col}B0`; x.font = `400 30px ${sans}`; x.fillText("houseofvenus.pl", W / 2, H - 92); }
/** One line that always fits: the type gets smaller instead of being cut. */
function fit({ x }: Ctx, s: string, y: number, size: number, face: string, col: string, max = W - 150, style = "400") {
  let z = size; x.font = `${style} ${z}px ${face}`;
  while (x.measureText(s).width > max && z > 26) { z -= 2; x.font = `${style} ${z}px ${face}`; }
  x.fillStyle = col; x.fillText(s, W / 2, y);
}

export function YearStories({ year, data, app }: { year: number; data: MyYear | null; app?: boolean }) {
  const t = useTranslations("YearStories"), tIn = useTranslations("SignsIn"), tSt = useTranslations("Style"), fmt = useFormatter(), locale = useLocale(), { user, profile } = useAuth(), { arcanum, name, lang } = useCardName(), names = usePieceNames(!!data?.pieces.length), on = useFeature("yearStories");
  const birth = (profile?.birth_date as string | null) ?? null, venus = (profile?.venus_sign as Sign | null) ?? null, first = ((profile?.full_name as string | null) ?? "").trim().split(/\s+/)[0] ?? "", [busy, setBusy] = useState(false);
  const slides = useMemo<Slide[]>(() => {
    if (!data) return [];
    const tint = venus ? [...PALETTES[venus]] : ["#6E2340", "#2B2350", "#7A4B2A"], out: Slide[] = [];
    out.push({ k: "cover", draw: (c) => {
      const { x, serif, sans } = c; ground(c, tint);
      x.strokeStyle = `${GOLD}44`; x.lineWidth = 2; for (const r of [250, 330, 420, 520]) { x.beginPath(); x.arc(W / 2, 830, r, 0, 7); x.stroke(); }
      [[250, 0.8], [330, 3.6], [420, 5.4], [520, 2.2]].forEach(([r, a], i) => { x.beginPath(); x.arc(W / 2 + Math.cos(a!) * r!, 830 + Math.sin(a!) * r!, [9, 14, 8, 11][i]!, 0, 7); x.fillStyle = [GOLD, tint[1] ?? GOLD, INK, tint[2] ?? GOLD][i]!; x.fill(); });
      fit(c, first ? t("of", { name: first }) : t("mine"), 280, 92, serif, INK); fit(c, String(year), 950, 370, serif, GOLD);
      if (venus) { fit(c, t("venusIn", { sign: tIn(venus) }), 1560, 62, serif, INK); fit(c, tSt(`${venus}.archetype`), 1645, 44, sans, `${INK}C0`); }
    } });
    const best = data.top[0], own = birth ? yearArcanum(birth, year) : 0, n = best?.n ?? own;
    if (n) out.push({ k: "card", draw: async (c) => {
      const { x, serif, sans } = c, a = arcanum(n), i = a.image ? await load(lightUrl(typeof a.image === "string" ? a.image : a.image.src, 1080)) : null; ground(c, ["#7A3B55", tint[0]!, "#3a2a10"]);
      x.fillStyle = INK; x.font = `400 60px ${serif}`; wrap(x, best ? t("card") : t("cardYear", { year }), W / 2, 220, W - 220, 72);
      if (i) { x.shadowColor = "rgba(0,0,0,.65)"; x.shadowBlur = 90; x.shadowOffsetY = 40; x.fillStyle = "#1a1210"; x.beginPath(); x.roundRect(215, 390, 650, 975, 22); x.fill(); x.shadowColor = "transparent"; cover(x, i, 215, 390, 650, 975, 22); x.strokeStyle = GOLD; x.lineWidth = 3; x.beginPath(); x.roundRect(215, 390, 650, 975, 22); x.stroke(); }
      fit(c, a.title[lang], 1510, 104, serif, GOLD); if (best && best.times > 1) fit(c, t("times", { n: best.times }), 1590, 44, sans, INK);
    } });
    if (data.readings.length || data.top.length > 2) out.push({ k: "readings", draw: async (c) => {
      const { x, serif, sans } = c; ground(c, ["#2B2350", "#6E2340", tint[1]!]);
      const said = data.readings.filter((r) => r.data.answer), yes = said.filter((r) => r.data.answer === "yes").length, big = data.readings.length || data.daily.length || data.notes.length;
      fit(c, fmt.number(big), 560, 430, serif, GOLD); x.fillStyle = INK; x.font = `400 64px ${serif}`; let y = wrap(x, data.readings.length ? t("readings", { n: big }) : t("days", { n: big }), W / 2, 700, W - 220, 76);
      if (said.length) { x.font = `400 42px ${sans}`; x.fillStyle = `${INK}D0`; y = wrap(x, t("true", { yes, all: said.length }), W / 2, y + 26, W - 240, 56); }
      const im = await Promise.all(data.top.map((z) => { const g = arcanum(z.n).image; return g ? load(lightUrl(typeof g === "string" ? g : g.src, 640)) : null; }));
      im.forEach((i, k) => { if (!i) return; const w = 290, l = W / 2 - (im.length * w + (im.length - 1) * 30) / 2 + k * (w + 30); cover(x, i, l, 1180, w, 435, 14); x.strokeStyle = `${GOLD}99`; x.lineWidth = 2; x.beginPath(); x.roundRect(l, 1180, w, 435, 14); x.stroke(); });
      if (im.length) fit(c, t("with"), 1110, 40, sans, `${INK}C0`);
    } });
    const hex = (data.scan?.colours ?? (venus ? COLOURS[venus] : [])).filter((h) => /^#[0-9a-f]{6}$/i.test(h)).slice(0, 5);
    if (hex.length > 2) out.push({ k: "colours", draw: (c) => {
      const { x, serif, sans } = c, h = 1240 / hex.length; x.fillStyle = "#0E0B10"; x.fillRect(0, 0, W, H); x.textAlign = "center";
      fit(c, t("colours"), 250, 100, serif, INK); fit(c, data.scan ? data.scan.name : t("venusIn", { sign: tIn(venus!) }), 340, 44, sans, `${INK}C0`);
      hex.forEach((z, i) => { x.fillStyle = z; x.fillRect(0, 450 + i * h, W, h + 1); });
      sign(c, INK);
    } });
    const pics = data.pieces.filter((p) => p.img).slice(0, 4);
    if (pics.length) out.push({ k: "pieces", draw: async (c) => {
      const { x, serif, sans } = c, im = (await Promise.all(pics.map((p) => load(lightUrl(p.img!, 828))))).map((i, k) => ({ i, p: pics[k]! })).filter((z): z is { i: HTMLImageElement; p: (typeof pics)[number] } => !!z.i); ground(c, [tint[2]!, "#6E2340", tint[0]!]);
      x.fillStyle = INK; x.font = `400 92px ${serif}`; wrap(x, t("pieces"), W / 2, 260, W - 180, 100);
      const B: [number, number, number, number][] = im.length === 1 ? [[140, 420, 800, 1120]] : im.length === 2 ? [[80, 420, 520, 780], [480, 860, 520, 740]] : im.length === 3 ? [[70, 420, 560, 760], [660, 420, 350, 500], [450, 960, 560, 640]] : [[70, 420, 520, 640], [620, 420, 390, 500], [70, 1090, 390, 510], [490, 950, 520, 650]];
      im.forEach(({ i }, k) => { const b = B[k]!; cover(x, i, b[0], b[1], b[2], b[3], 10); });
      if (im.length === 1) fit(c, names?.[im[0]!.p.slug]?.[0] ?? im[0]!.p.title, 1650, 46, sans, INK); else if (data.pieces.length > im.length) fit(c, t("more", { n: data.pieces.length - im.length }), 1700, 42, sans, INK);
    } });
    if (data.number && data.number.times > 1) out.push({ k: "number", draw: (c) => {
      const { x, serif, sans } = c; ground(c, ["#6a4a12", "#2B2350", tint[0]!]); x.strokeStyle = `${GOLD}66`; x.lineWidth = 2;
      x.beginPath(); x.arc(W / 2, 880, 420, 0, 7); x.stroke(); for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, r = i % 6 ? 400 : 380; x.beginPath(); x.moveTo(W / 2 + Math.cos(a) * r, 880 + Math.sin(a) * r); x.lineTo(W / 2 + Math.cos(a) * 420, 880 + Math.sin(a) * 420); x.stroke(); }
      x.fillStyle = INK; x.font = `400 68px ${serif}`; wrap(x, t("number"), W / 2, 250, W - 200, 80); fit(c, data.number!.n, 960, 260, serif, GOLD, 700); fit(c, t("times", { n: data.number!.times }), 1460, 60, sans, INK);
    } });
    if (birth) out.push({ k: "next", draw: async (c) => {
      const { x, serif, sans } = c, a = arcanum(yearArcanum(birth, year + 1)), i = a.image ? await load(lightUrl(typeof a.image === "string" ? a.image : a.image.src, 828)) : null, p = personalCycles(birth, new Date(year + 1, 5, 1)).year; ground(c, [tint[1]!, "#43203f", tint[2]!]);
      fit(c, t("next", { year: year + 1 }), 290, 130, serif, GOLD); if (i) { cover(x, i, 310, 420, 460, 690, 18); x.strokeStyle = GOLD; x.lineWidth = 3; x.beginPath(); x.roundRect(310, 420, 460, 690, 18); x.stroke(); }
      fit(c, a.title[lang], 1250, 84, serif, INK); fit(c, t("personal", { n: p }), 1330, 42, sans, `${INK}C8`); x.fillStyle = INK; x.font = `400 44px ${serif}`; wrap(x, a.style[lang].split(/(?<=[.:])\s/)[0]!.replace(/:$/, "."), W / 2, 1440, W - 220, 58);
    } });
    return out;
  }, [data, venus, birth, first, year, t, tIn, tSt, fmt, arcanum, lang, names]);

  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!slides.length) return;
    let live = true;
    void (async () => {
      await document.fonts?.ready;
      const probe = box.current?.querySelector<HTMLElement>(".font-display") ?? null, sans = getComputedStyle(document.body).fontFamily;
      for (const s of slides) {
        if (!live) return;
        const show = box.current?.querySelector<HTMLCanvasElement>(`canvas[data-slide="${s.k}"]`); if (!show) continue;
        // Drawn aside and shown when it is ready: no half picture while the photos arrive.
        const c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d")!; x.textAlign = "center";
        await s.draw({ x, serif: serifOf(probe), sans }); if (!live) return;
        show.width = W; show.height = H; show.getContext("2d")!.drawImage(c, 0, 0); show.dataset.ready = "1";
      }
    })();
    return () => { live = false; };
  }, [slides]);
  if (!on) return null;
  const canvas = (k: string) => box.current?.querySelector<HTMLCanvasElement>(`canvas[data-slide="${k}"]`), file = (k: string) => `house-of-venus-${year}-${k}`;
  const all = async () => {
    setBusy(true); track("year.stories");
    try {
      const files = await Promise.all(slides.map(async (s) => new File([await new Promise<Blob>((ok, no) => canvas(s.k)!.toBlob((b) => (b ? ok(b) : no(new Error("blob"))), "image/jpeg", 0.93))], `${file(s.k)}.jpg`, { type: "image/jpeg" })));
      if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files })) await navigator.share({ files }).catch(() => {});
      else for (const f of files) { const a = document.createElement("a"), u = URL.createObjectURL(f); a.href = u; a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 20_000); await new Promise((r) => setTimeout(r, 350)); }
    } catch { /* closed */ } finally { setBusy(false); }
  };
  const line = lineOf(app);
  return (
    <section ref={box} id="stories">
      <h2 className={H2}>{t("title")}</h2>
      <p className="mt-4 max-w-2xl text-[17px] leading-relaxed opacity-80">{t("lead")}</p>
      {!data ? <p role="status" className="mt-8 text-[16px] opacity-70">{t("wait")}</p> : <>
        {data.empty && <p className={cn("mt-6 max-w-2xl rounded-[18px] border p-5 text-[16px] leading-relaxed", line)}>{t(user ? "empty" : "guest")} <Link href={app ? "/hovapp/oracle#tarot" : "/tarot#room"} className="underline decoration-[#C9A46A] underline-offset-[5px]">{t("begin")}</Link></p>}
        <ul className="-mx-[var(--hov-x,20px)] mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-[var(--hov-x,20px)] px-[var(--hov-x,20px)] pb-4 md:gap-6">
          {slides.map((s) => <li key={s.k} className="w-[min(66vw,270px)] shrink-0 snap-center md:snap-start">
            <canvas data-slide={s.k} width={W} height={H} role="img" aria-label={t(`alt.${s.k}` as "alt.cover")} className={cn("block aspect-[9/16] w-full rounded-[18px] border bg-[#0E0B10] opacity-40 transition-opacity duration-700 data-[ready='1']:opacity-100", line)} />
            <button type="button" onClick={() => { const c = canvas(s.k); if (c) void savePicture(c, file(s.k), "jpg"); }} className={cn("mt-3 flex min-h-12 w-full items-center justify-center gap-2.5 rounded-full border px-4 text-[15px] transition-colors hover:border-[#C9A46A]", line)}><Icon name="upload" className="h-4 w-4 rotate-180 text-gold" />{t("one")}</button>
          </li>)}
        </ul>
        {slides.length > 1 && <button type="button" disabled={busy} onClick={() => void all()} className={cn(GOLD_BTN, "mt-6 disabled:opacity-60")}>{busy ? t("busy") : t("all", { n: slides.length })}</button>}
        <p className="mt-5 max-w-2xl text-[15px] leading-relaxed opacity-70">{t("private")}</p>
      </>}
    </section>
  );
}
