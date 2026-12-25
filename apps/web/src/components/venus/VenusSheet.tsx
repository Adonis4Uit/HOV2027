"use client";
import { KeepColour } from "@/components/mine/KeepColour";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { useTranslations } from "next-intl";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useMyChart } from "@/components/hovapp/useMyChart";
import { Icon, type IconName } from "@/components/icons/Icon";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { useNotice } from "@/components/ui/Notices";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { lightImg, lightUrl } from "@/lib/light-img";
import { swatchStyle, type LocalTraits } from "@/lib/venus-traits";

export type SheetPics = Record<Sign, { look: string; portrait: string; still: string }>;
export type Placement = "rising" | "venus" | "mc";
const LISTS: [string, IconName][] = [["patterns", "matrix"], ["pieces", "shop"], ["shoes", "atelier"], ["jewels", "star"], ["makeup", "eye"], ["nails", "drops"], ["hair", "moon"]];
const HOUSES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
/** With Venus in a sign and a house, the sign that usually rises (one sign per house). */
const risingOf = (s: Sign, h: number) => SIGNS[(SIGNS.indexOf(s) - (h - 1) + 12) % 12]!;
/** Rising: the calm colours first; Midheaven: the darkest first. Venus keeps the order of the sheet. */
function order(t: LocalTraits, p: Placement) {
  const lum = (h: string) => { const n = parseInt(h.slice(1, 7), 16); return ((n >> 16) * 3 + ((n >> 8) & 255) * 6 + (n & 255)) / 10; };
  const sat = (h: string) => { const n = parseInt(h.slice(1, 7), 16), c = [n >> 16, (n >> 8) & 255, n & 255]; return Math.max(...c) - Math.min(...c); };
  const a = t.colours.slice(0, 6);
  return p === "venus" ? a : [...a].sort((x, y) => (p === "mc" ? lum(x.hex) - lum(y.hex) : sat(x.hex) - sat(y.hex)));
}

/**
 * The style sheet of a placement: Venus in one of twelve signs and twelve houses (144 sheets), the Rising sign for every
 * day, the Midheaven for work. Colours and fabrics come from Admin › Venus features, the words from the texts «Sheet».
 * One tap keeps it as a picture for the phone (1080 × 1920).
 */
export function VenusSheet({ traits, pics, signs, signsIn, start, startHouse, startPlace = "venus", fixedSign, shop, app, className }: {
  traits: Record<Sign, LocalTraits>; pics: SheetPics; signs: Record<string, string>; signsIn: Record<string, string>;
  start?: Sign; startHouse?: number; startPlace?: Placement; /** On the page of a sign: no choice of sign. */ fixedSign?: boolean; shop?: boolean; app?: boolean; className?: string;
}) {
  const t = useTranslations("Sheet");
  const notice = useNotice();
  const { chart, ready } = useMyChart();
  const [sign, setSign] = useState<Sign>(start ?? "taurus");
  const [house, setHouse] = useState<number>(startHouse ?? 0);
  const [place, setPlace] = useState<Placement>(startPlace);
  const [busy, setBusy] = useState(false);
  const picked = useRef(!!start || !!startHouse);
  const face = useRef<HTMLHeadingElement>(null);
  // Known birth data: the visitor's own sheet opens by itself (unless a sign was asked for).
  const mine = chart ? { sign: chart.venus.sign, house: chart.ascendant ? ((SIGNS.indexOf(chart.venus.sign) - SIGNS.indexOf(chart.ascendant.sign) + 12) % 12) + 1 : 0, rising: chart.ascendant?.sign } : null;
  useLayoutEffect(() => {
    if (!mine) return;
    if (fixedSign) { if (mine.sign === sign && !picked.current) setHouse(mine.house); return; }
    if (picked.current) return;
    setSign(mine.sign); setHouse(mine.house);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chart]);
  const choose = (f: () => void) => { picked.current = true; f(); };
  const tr = traits[sign], cols = order(tr, place), pic = pics[sign], h = place === "venus" ? house : 0;
  const name = { rising: t("doorRising"), venus: t("doorVenus"), mc: t("doorMc") }[place];
  const title = t("heading", { placement: name, sign: signsIn[sign] ?? sign });
  const area = h ? `${t("houseN", { n: h })} · ${t(`houses.${h}.area` as "houses.1.area")}` : t(place === "rising" ? "doorRisingText" : place === "mc" ? "doorMcText" : "doorVenusText");
  const line = place === "rising" ? t("lensRising") : place === "mc" ? t("lensMc") : h ? t(`houses.${h}.adds` as "houses.1.adds") : tr.quote;
  const say = (k: string) => t(`signs.${sign}.${k}` as "signs.aries.patterns");

  const picture = async () => {
    setBusy(true);
    try {
      await document.fonts.ready;
      const W = 1080, H = 1920, c = document.createElement("canvas"); c.width = W; c.height = H;
      const x = c.getContext("2d")!, serif = face.current ? getComputedStyle(face.current).fontFamily : "Georgia, serif", sans = getComputedStyle(document.body).fontFamily;
      const load = (src: string, w: number) => new Promise<HTMLImageElement | null>((ok) => { const i = new Image(); i.crossOrigin = "anonymous"; i.onload = () => ok(i); i.onerror = () => ok(null); i.src = lightUrl(src, w); });
      const cover = (i: HTMLImageElement | null, px: number, py: number, w: number, hh: number, top = 0.18) => { if (!i) return; const s = Math.max(w / i.width, hh / i.height), sw = w / s, sh = hh / s; x.drawImage(i, (i.width - sw) / 2, (i.height - sh) * top, sw, sh, px, py, w, hh); };
      const wrap = (s: string, px: number, py: number, max: number, lh: number, lines: number) => { const out: string[] = []; let row = ""; for (const w of s.split(" ")) { const n = row ? `${row} ${w}` : w; if (x.measureText(n).width > max && row) { out.push(row); row = w; } else row = n; } out.push(row); const cut = out.slice(0, lines); if (out.length > lines) cut[lines - 1] = `${cut[lines - 1]!.replace(/[,.;]?$/, "")}…`; cut.forEach((l, i) => x.fillText(l, px, py + i * lh)); return py + cut.length * lh; };
      const [a, b, d, ...sw] = await Promise.all([load(pic.look, 828), load(pic.portrait, 640), load(pic.still, 640), ...cols.map((k) => (k.img ? load(k.img, 256) : null)), ...tr.fabrics.slice(0, 5).map((k) => (k.img ? load(k.img, 256) : null))]);
      x.fillStyle = "#FBF7F0"; x.fillRect(0, 0, W, H);
      cover(a ?? null, 0, 0, 470, 640, 0.05); cover(b ?? null, 478, 0, 602, 316, 0.06); cover(d ?? null, 478, 324, 602, 316, 0.5);
      x.fillStyle = "#1C1418"; x.textBaseline = "alphabetic"; let size = 76; x.font = `400 ${size}px ${serif}`; while (x.measureText(title).width > W - 120 && size > 40) x.font = `400 ${(size -= 2)}px ${serif}`;
      x.fillText(title, 60, 746); x.fillStyle = "#A97F38"; x.font = `500 26px ${sans}`; x.fillText(area.toUpperCase(), 60, 794);
      x.fillStyle = "#4A3C40"; x.font = `italic 400 34px ${serif}`; let y = wrap(line, 60, 852, W - 120, 42, 2) + 6;
      const cw = (W - 120 - 5 * 14) / 6; cols.forEach((k, i) => { const px = 60 + i * (cw + 14); x.save(); x.beginPath(); x.roundRect(px, y, cw, 150, 14); x.clip(); x.fillStyle = k.hex; x.fillRect(px, y, cw, 150); if (sw[i]) cover(sw[i]!, px, y, cw, 150, 0.5); else if (k.fx?.startsWith("dots")) { x.fillStyle = k.hex2 ?? "#fff"; x.fillRect(px, y, cw, 150); x.fillStyle = k.hex; const st = k.fx === "dots" ? 36 : 16; for (let r = 0; r * st < 170; r++) for (let q = 0; q * st < cw + st; q++) { x.beginPath(); x.arc(px + q * st + (r % 2) * (st / 2), y + r * st, st * 0.27, 0, 7); x.fill(); } } else if (k.fx) { const g = x.createLinearGradient(px, y, px + cw, y + 150); g.addColorStop(0.1, k.hex); g.addColorStop(0.46, k.hex2 ?? "#fff"); g.addColorStop(0.68, k.hex); g.addColorStop(0.95, k.hex2 ?? "#fff"); x.fillStyle = g; x.fillRect(px, y, cw, 150); } x.restore(); x.strokeStyle = "rgba(28,20,24,.14)"; x.lineWidth = 2; x.beginPath(); x.roundRect(px, y, cw, 150, 14); x.stroke(); x.fillStyle = "#1C1418"; x.font = `400 21px ${sans}`; wrap(k.name, px, y + 178, cw + 6, 24, 2); });
      y += 236;
      const fw = (W - 120 - 4 * 18) / 5; tr.fabrics.slice(0, 5).forEach((k, i) => { const px = 60 + i * (fw + 18), r = 62, cx = px + fw / 2; x.save(); x.beginPath(); x.arc(cx, y + r, r, 0, 7); x.clip(); x.fillStyle = k.hex; x.fillRect(cx - r, y, r * 2, r * 2); const im = sw[cols.length + i]; if (im) cover(im, cx - r, y, r * 2, r * 2, 0.4); x.restore(); x.textAlign = "center"; x.fillStyle = "#1C1418"; x.font = `400 21px ${sans}`; wrap(k.name, cx, y + 156, fw + 8, 24, 2); x.textAlign = "left"; });
      y += 224;
      const rows = LISTS.map(([k]) => [t(k as "patterns"), say(k)] as const); if (h) rows.push([t("when"), t(`houses.${h}.when` as "houses.1.when")]);
      const colW = (W - 120 - 50) / 2; const ys = [y, y]; rows.forEach(([k, v], i) => { const s = i % 2, px = 60 + s * (colW + 50); x.fillStyle = "#A97F38"; x.font = `600 20px ${sans}`; x.fillText(k.toUpperCase(), px, ys[s]!); x.fillStyle = "#1C1418"; x.font = `400 25px ${sans}`; ys[s] = wrap(v, px, ys[s]! + 32, colW, 31, 3) + 12; });
      x.fillStyle = "#1C1418"; x.textAlign = "center"; x.font = `400 32px ${serif}`; x.fillText("House of Venus", W / 2, H - 58); x.fillStyle = "#8C7762"; x.font = `400 20px ${sans}`; x.fillText("houseofvenus.pl/venus/style", W / 2, H - 26);
      const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", 0.92)); if (!blob) return;
      const file = new File([blob], `hov-style-${place}-${sign}${h ? `-${h}` : ""}.jpg`, { type: "image/jpeg" });
      if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title }).catch(() => {});
      else { const u = URL.createObjectURL(blob), l = document.createElement("a"); l.href = u; l.download = file.name; l.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); notice("saved"); }
    } catch { notice("error"); } finally { setBusy(false); }
  };

  const tab = (on: boolean) => cn("min-h-[58px] min-w-0 rounded-2xl border px-2.5 py-2.5 sm:px-4 text-left transition-colors", on ? "border-[#C9A46A] bg-[#C9A46A]/15" : app ? "border-white/15" : "border-hairline hover:border-gold");
  const cap = "text-[13px] font-medium text-[#8A6424]";
  return (
    <div data-sign-wait={ready ? undefined : ""} className={cn("scroll-mt-32", className)} id={fixedSign ? "sheet" : undefined}>
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {([["rising", "ascendant"], ["venus", "venus"], ["mc", "star"]] as const).map(([k, ic]) => (
          <button key={k} type="button" aria-pressed={place === k} onClick={() => choose(() => { setPlace(k); if (k === "rising" && mine?.rising && !fixedSign) setSign(mine.rising); if (k === "venus" && mine && !fixedSign) setSign(mine.sign); })} className={tab(place === k)}>
            <span className="flex items-center gap-2"><Icon name={ic} className="hidden h-5 w-5 shrink-0 text-gold sm:block" /><span className="min-w-0 font-display text-[clamp(.92rem,3.9vw,1.5rem)] leading-tight">{t(k === "rising" ? "doorRising" : k === "mc" ? "doorMc" : "doorVenus")}</span></span>
            <span className="mt-1 block text-xs leading-snug opacity-65">{t(k === "rising" ? "doorRisingText" : k === "mc" ? "doorMcText" : "doorVenusText")}</span>
          </button>
        ))}
      </div>
      {!fixedSign && (
        <div className="mt-5" role="group" aria-label={t("pickSign")}>
          <p className="mb-2 text-sm opacity-65">{t("pickSign")}</p>
          <div className="grid grid-cols-6 gap-1.5 md:grid-cols-12">
            {SIGNS.map((s) => <button key={s} type="button" aria-pressed={s === sign} aria-label={signs[s]} title={signs[s]} onClick={() => choose(() => setSign(s))} className={cn("grid h-12 min-w-0 place-items-center rounded-xl border transition-colors", s === sign ? "border-[#C9A46A] bg-[#C9A46A]/15" : app ? "border-white/15" : "border-hairline hover:border-gold")}><SignGlyph sign={s} className="h-6 w-6 text-gold" /></button>)}
          </div>
        </div>
      )}
      {place === "venus" && (
        <div className="mt-5" role="group" aria-label={t("pickHouse")}>
          <p className="mb-2 flex flex-wrap items-baseline justify-between gap-x-4 text-sm"><span className="opacity-65">{t("pickHouse")}</span><button type="button" aria-pressed={!house} onClick={() => choose(() => setHouse(0))} className={cn("min-h-8 underline-offset-4", house ? "underline opacity-65" : "text-gold")}>{t("anyHouse")}</button></p>
          <div className="grid grid-cols-6 gap-1.5 md:grid-cols-12">
            {HOUSES.map((n) => <button key={n} type="button" aria-pressed={n === house} title={t(`houses.${n}.area` as "houses.1.area")} onClick={() => choose(() => setHouse(n))} className={cn("grid h-11 min-w-0 place-items-center rounded-xl border font-display text-lg transition-colors", n === house ? "border-[#C9A46A] bg-[#C9A46A]/15" : app ? "border-white/15" : "border-hairline hover:border-gold")}>{n}</button>)}
          </div>
        </div>
      )}

      <article key={`${place}${sign}${h}`} className="hov-sheet mt-7 overflow-hidden rounded-[22px] border border-black/10 bg-[#FBF7F0] text-[#1C1418] shadow-[0_40px_90px_-50px_rgba(40,15,25,.55)]">
        <div className="grid lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)]">
          {/* eslint-disable @next/next/no-img-element */}
          <div className="grid grid-cols-3 gap-1.5 lg:grid-cols-2 lg:grid-rows-[minmax(0,3fr)_minmax(0,1fr)]">
            <div className="relative col-span-2 row-span-2 aspect-[4/5] overflow-hidden lg:row-span-1 lg:aspect-auto lg:min-h-[460px]"><img {...lightImg(pic.look, 560)} alt="" className="absolute inset-0 h-full w-full object-cover object-top" /></div>
            <div className="relative overflow-hidden lg:aspect-square"><img {...lightImg(pic.portrait, 300)} alt="" className="absolute inset-0 h-full w-full object-cover" /></div>
            <div className="relative overflow-hidden lg:aspect-square"><img {...lightImg(pic.still, 300)} alt="" className="absolute inset-0 h-full w-full object-cover" /></div>
          </div>
          {/* eslint-enable @next/next/no-img-element */}
          <div className="p-5 sm:p-8 lg:p-10">
            <h2 ref={face} className="font-display text-[clamp(2rem,6.4vw,3.4rem)] leading-[0.98]">{title}</h2>
            <p className="mt-2 text-[15px] font-medium text-[#8A6424] first-letter:uppercase">{area}</p>
            <p className="mt-4 max-w-xl font-display text-xl leading-snug italic sm:text-2xl">{line}</p>

            <h3 className={cn(cap, "mt-7")}>{t("colours")}</h3>
            <ul className="mt-2 grid grid-cols-3 gap-2.5 sm:grid-cols-6">{cols.map((c, i) => <li key={c.hex + i} className="relative min-w-0">{!c.img && !c.fx && <KeepColour hex={c.hex} name={c.name || c.hex} className="absolute top-0.5 right-0.5 z-10 print:hidden" />}<span className="block h-16 rounded-xl border border-black/10 sm:h-20" style={{ ...swatchStyle(c), animationDelay: `${i * 60}ms` }} /><span className="mt-1.5 block text-xs leading-tight">{c.name || c.hex}</span></li>)}</ul>

            <h3 className={cn(cap, "mt-6")}>{t("fabrics")}</h3>
            <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-3">{tr.fabrics.slice(0, 5).map((f, i) => <li key={i} className="w-[4.6rem] text-center"><span className="mx-auto block h-14 w-14 rounded-full border border-black/10 bg-cover bg-center" style={{ backgroundColor: f.hex, backgroundImage: f.img ? `url("${lightUrl(f.img, 128)}")` : undefined }} /><span className="mt-1.5 block text-xs leading-tight">{f.name}</span></li>)}</ul>

            <dl className="mt-7 grid gap-x-8 gap-y-5 sm:grid-cols-2">
              {LISTS.map(([k, ic]) => <div key={k} className="flex min-w-0 gap-3"><Icon name={ic} className="mt-0.5 h-5 w-5 shrink-0 text-[#A97F38]" /><div className="min-w-0"><dt className={cap}>{t(k as "patterns")}</dt><dd className="mt-0.5 text-[15px] leading-relaxed">{say(k)}</dd></div></div>)}
            </dl>
            {h > 0 && (
              <div className="mt-7 grid gap-4 rounded-2xl bg-[#1C1418]/[0.05] p-4 sm:grid-cols-2 sm:p-5">
                <div><p className={cap}>{t("when")}</p><p className="mt-0.5 text-[15px] leading-relaxed">{t(`houses.${h}.when` as "houses.1.when")}</p></div>
                <div><p className={cap}>{t("tip")}</p><p className="mt-0.5 text-[15px] leading-relaxed">{t(`houses.${h}.tip` as "houses.1.tip")}</p></div>
                <p className="text-sm opacity-70 sm:col-span-2">{t("rising", { sign: signs[risingOf(sign, h)] ?? "" })}</p>
              </div>
            )}
          </div>
        </div>
      </article>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button type="button" disabled={busy} onClick={() => void picture()} className="inline-flex h-12 items-center gap-2.5 rounded-full bg-[#7A1E4E] px-6 text-[15px] text-white transition hover:bg-[#8f2a5e] disabled:opacity-60"><Icon name="heart" className="h-4 w-4" /> {busy ? t("saving") : t("save")}</button>
        {!fixedSign && !app && <Link href={`/venus/${sign}`} className="inline-flex h-12 items-center rounded-full border border-hairline px-5 text-[15px] transition-colors hover:border-gold">{t("full")}</Link>}
        {shop && !app && <Link href={`/shop?venus=${sign}`} className="inline-flex h-12 items-center rounded-full border border-hairline px-5 text-[15px] transition-colors hover:border-gold">{t("shop")}</Link>}
        {mine && !fixedSign ? <button type="button" onClick={() => { setPlace("venus"); setSign(mine.sign); setHouse(mine.house); }} className="min-h-11 px-2 text-[15px] text-gold underline underline-offset-4">{t("mine")}</button> : !mine && <Link href={app ? "/hovapp/me" : "/calculator"} className="min-h-11 content-center px-2 text-[15px] text-gold underline underline-offset-4">{t("calc")}</Link>}
      </div>
    </div>
  );
}
