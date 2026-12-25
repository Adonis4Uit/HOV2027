"use client";
import { SIGNS } from "@hov/astro/zodiac";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { DISC, PlanetDot } from "@/components/cycles/HousesRing";
import { Icon } from "@/components/icons/Icon";
import { ROOM_GHOST } from "@/components/tarot-room/kit";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { type AspectKind, PAIRS, toneOf } from "@/lib/aspects";
import { cn } from "@/lib/cn";
import type { Sheet, SheetWho } from "@/lib/sheet";
import { SKY_SEVEN, SKY_SLOW, type SkyBody, type SkyChart } from "@/lib/sky-facts";

/** Pieces of the birth chart (N71): the disc of a planet, the wheel with houses and aspects, and the whole chart on one printable page (D17). */
export function SkyDot({ body, className }: { body: string; className?: string }) {
  if (body !== "asc" && body !== "mc") return <PlanetDot body={body as SkyBody} className={className} />;
  return <span aria-hidden className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#F0D9A4] font-sans text-[#1c1016]", className)}><span className="text-[.62em] leading-none font-medium">{body === "asc" ? "AC" : "MC"}</span></span>;
}

const ALL: SkyBody[] = [...SKY_SEVEN, ...SKY_SLOW], big = (x: string) => (x[0]!.toUpperCase() + x.slice(1)) as SkyBody;
/** Point at an angle of the wheel (0° on the right, counter-clockwise), rounded so server and browser write the same. */
const pt = (a: number, r: number): [number, number] => { const t = (a * Math.PI) / 180; return [Math.round(Math.cos(t) * r * 100) / 100, Math.round(-Math.sin(t) * r * 100) / 100]; };
const LINE: Record<ReturnType<typeof toneOf>, string> = { m: "#E8CB8F", e: "#8FC7B4", t: "#E08A76" };
/** Where everything stands: planets close to each other take different distances from the centre. */
function layout(c: SkyChart) {
  const at = (l: number) => 180 + l - c.first * 30, put: { b: SkyBody; a: number; r: number }[] = [];
  for (const b of [...ALL].sort((x, y) => c.lon[x] - c.lon[y])) {
    const a = at(c.lon[b]); let r = 72;
    for (const R of [72, 60, 48]) { r = R; if (!put.some((p) => p.r === R && Math.abs(((p.a - a + 540) % 360) - 180) < 860 / R)) break; }
    put.push({ b, a, r });
  }
  const lines = c.facts.aspects.map(([pair, kind, orb]) => { const [, x, y] = PAIRS.find((q) => q[0] === pair)!; return { kind: kind as AspectKind, orb, from: at(c.lon[big(x)]), to: at(c.lon[big(y)]) }; }).filter((l) => l.kind !== "conjunction");
  const asc = c.facts.asc ? at(SIGNS.indexOf(c.facts.asc.s) * 30 + c.facts.asc.d + 0.5) : null, mc = c.facts.mc ? at(SIGNS.indexOf(c.facts.mc.s) * 30 + c.facts.mc.d + 0.5) : null;
  return { put, lines, asc, mc };
}

export function SkyWheel({ chart }: { chart: SkyChart }) {
  const t = useTranslations("SheetRoom.page"), tp = useTranslations("Skies.planet"), ts = useTranslations("Signs"), w = useMemo(() => layout(chart), [chart]), houses = !!chart.facts.asc, font = "'HOV Signs','Segoe UI Symbol','Apple Symbols','Noto Sans Symbols2','Noto Sans Symbols',serif";
  return (
    <div className="relative mx-auto w-full max-w-[420px]">
      <svg viewBox="-112 -112 224 224" role="img" aria-label={`${t("t")}: ${ALL.map((b) => `${tp(b)} ${ts(chart.facts.p[b].s)}`).join(", ")}`} className="block w-full">
        <circle r="108" fill="#fff" fillOpacity=".03" stroke="#E8CB8F" strokeOpacity=".6" strokeWidth=".8" /><circle r="86" fill="none" stroke="#E8CB8F" strokeOpacity=".45" strokeWidth=".6" /><circle r="36" fill="#0b0f22" fillOpacity=".45" stroke="#E8CB8F" strokeOpacity=".35" strokeWidth=".5" />
        {Array.from({ length: 12 }, (_, i) => { const [x, y] = pt(180 + i * 30, 36), [X, Y] = pt(180 + i * 30, 108), [nx, ny] = pt(195 + i * 30, 81.5); return <g key={i}><path d={`M${x} ${y}L${X} ${Y}`} stroke="#E8CB8F" strokeOpacity=".28" strokeWidth=".5" />{houses && <text x={nx} y={ny} fontSize="5.4" fill="#F3E9DD" fillOpacity=".6" textAnchor="middle" dominantBaseline="central">{i + 1}</text>}</g>; })}
        {w.lines.map((l, i) => { const [x, y] = pt(l.from, 36), [X, Y] = pt(l.to, 36); return <path key={i} d={`M${x} ${y}L${X} ${Y}`} stroke={LINE[toneOf(l.kind)]} strokeWidth={l.orb < 2 ? 1.1 : 0.6} strokeOpacity={l.orb < 2 ? 0.95 : 0.6} />; })}
        {([["AC", w.asc], ["MC", w.mc]] as const).map(([k, a]) => { if (a === null) return null; const [x, y] = pt(a, 36), [X, Y] = pt(a, 89); return <path key={k} d={`M${x} ${y}L${X} ${Y}`} stroke="#F0D9A4" strokeWidth="1.3" strokeDasharray={k === "MC" ? "3 2" : undefined} />; })}
        {w.put.map((p) => { const [x, y] = pt(p.a, p.r), [tx, ty] = pt(p.a, 86), [ux, uy] = pt(p.a, 82); return <g key={p.b}><path d={`M${tx} ${ty}L${ux} ${uy}`} stroke={DISC[p.b][0]} strokeWidth="1.2" /><circle cx={x} cy={y} r="6.4" fill={DISC[p.b][0]} /><text x={x} y={y + 0.3} fontSize="8.4" fill="#1c1016" textAnchor="middle" dominantBaseline="central" style={{ fontFamily: font }}>{DISC[p.b][1]}{"︎"}</text></g>; })}
      </svg>
      {SIGNS.map((s, i) => { const [x, y] = pt(195 + (i - chart.first) * 30, 97); return <span key={s} aria-hidden className="pointer-events-none absolute grid h-[7.4%] w-[7.4%] -translate-x-1/2 -translate-y-1/2 place-items-center text-[#E3C98F]" style={{ left: `${50 + (x / 224) * 100}%`, top: `${50 + (y / 224) * 100}%` }}><SignGlyph sign={s} variant="line" className="h-full w-full" /></span>; })}
    </div>
  );
}

const SYM: Record<string, string> = Object.fromEntries(SIGNS.map((s, i) => [s, String.fromCodePoint(0x2648 + i)]));
/** The chart on one A4 page: wheel, positions, aspects, elements. Drawn here in the browser, nothing is sent. */
export function OnePage({ chart, sheet, who }: { chart: SkyChart; sheet: Sheet; who: SheetWho }) {
  const t = useTranslations("SheetRoom.page"), tp = useTranslations("Skies.planet"), sk = useTranslations("Skies"), ts = useTranslations("Signs"), ta = useTranslations("Aspects"), te = useTranslations("SheetSay.sky"), fmt = useFormatter(), locale = useLocale(), [busy, setBusy] = useState(false);
  const make = async () => {
    setBusy(true);
    try {
      const W = 1654, H = 2339, cv = document.createElement("canvas"), x = cv.getContext("2d")!, INK = "#2A1F2D", GOLD = "#A8803F", MUTE = "#74656F", f = chart.facts, w = layout(chart);
      cv.width = W; cv.height = H;
      const probe = document.createElement("span"); probe.className = "font-display"; document.body.append(probe); const DISPLAY = getComputedStyle(probe).fontFamily, TEXT = getComputedStyle(document.body).fontFamily; probe.remove();
      const GLYPH = "'HOV Signs','Segoe UI Symbol','Apple Symbols','Noto Sans Symbols 2','Noto Sans Symbols',serif";
      await Promise.all([document.fonts.load(`40px ${DISPLAY}`), document.fonts.load("40px 'HOV Signs'", "♈☉"), document.fonts.load(`30px ${TEXT}`)]).catch(() => {});
      const say = (s: string, X: number, Y: number, font: string, fill = INK, align: CanvasTextAlign = "left", max?: number) => { x.font = font; x.fillStyle = fill; x.textAlign = align; x.textBaseline = "alphabetic"; x.fillText(s, X, Y, max); };
      const fit = (s: string, size: number, max: number) => { let k = size; do { x.font = `${k}px ${DISPLAY}`; if (x.measureText(s).width <= max) break; k -= 2; } while (k > 30); return k; };
      x.fillStyle = "#FBF7F1"; x.fillRect(0, 0, W, H); x.strokeStyle = GOLD; x.lineWidth = 2; x.strokeRect(56, 56, W - 112, H - 112);
      say("House of Venus", W / 2, 150, `34px ${DISPLAY}`, GOLD, "center");
      const title = who.name || t("t"), size = fit(title, 92, W - 320); say(title, W / 2, 256, `${size}px ${DISPLAY}`, INK, "center");
      const day = fmt.dateTime(new Date(`${who.date}T12:00:00Z`), { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }); say([day, who.time || t("none"), who.city?.name].filter(Boolean).join(", "), W / 2, 316, `32px ${TEXT}`, MUTE, "center", W - 260);
      // The wheel.
      const cx = W / 2, cy = 850, S = 4.35, P = (a: number, r: number): [number, number] => { const [X, Y] = pt(a, r); return [cx + X * S, cy + Y * S]; };
      const ring = (r: number, c = GOLD, lw = 2) => { x.beginPath(); x.arc(cx, cy, r * S, 0, Math.PI * 2); x.strokeStyle = c; x.lineWidth = lw; x.stroke(); }, seg = (a: [number, number], b: [number, number], c: string, lw: number, dash: number[] = []) => { x.beginPath(); x.setLineDash(dash); x.moveTo(...a); x.lineTo(...b); x.strokeStyle = c; x.lineWidth = lw; x.stroke(); x.setLineDash([]); };
      const mid = (s: string, [X, Y]: [number, number], font: string, fill: string) => { x.font = font; x.fillStyle = fill; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(s, X, Y); };
      ring(108, GOLD, 3); ring(86); ring(36);
      for (let i = 0; i < 12; i++) { seg(P(180 + i * 30, 36), P(180 + i * 30, 108), "#D9C5A0", 2); if (f.asc) mid(String(i + 1), P(195 + i * 30, 81.5), `24px ${TEXT}`, MUTE); mid(`${SYM[SIGNS[(chart.first + i) % 12]!]}︎`, P(195 + i * 30, 97), `58px ${GLYPH}`, GOLD); }
      const TONE = { m: GOLD, e: "#3F8573", t: "#B4523D" };
      for (const l of w.lines) seg(P(l.from, 36), P(l.to, 36), TONE[toneOf(l.kind)], l.orb < 2 ? 4 : 2);
      if (w.asc !== null) seg(P(w.asc, 36), P(w.asc, 89), INK, 5); if (w.mc !== null) seg(P(w.mc, 36), P(w.mc, 89), INK, 4, [14, 9]);
      for (const p of w.put) { const c = P(p.a, p.r); seg(P(p.a, 86), P(p.a, 82), DISC[p.b][0], 5); x.beginPath(); x.arc(...c, 29, 0, Math.PI * 2); x.fillStyle = DISC[p.b][0]; x.fill(); x.strokeStyle = "#fff"; x.lineWidth = 3; x.stroke(); mid(`${DISC[p.b][1]}︎`, [c[0], c[1] + 2], `38px ${GLYPH}`, "#1c1016"); }
      // Two columns: the positions, then aspects and elements.
      const L = 150, R = 900, top = 1450; say(t("planets"), L, top, `50px ${DISPLAY}`); say(t("aspects"), R, top, `50px ${DISPLAY}`);
      const rows: [string, string, string][] = [...ALL.map((b) => { const p = f.p[b]; return [DISC[b][0] + DISC[b][1], tp(b), `${ts(p.s)} ${p.d}°${p.h ? `, ${sk("houseN", { n: p.h })}` : ""}${p.r ? `, ${t("retro")}` : ""}`] as [string, string, string]; }), ...(f.asc ? [["AC", te("asc"), `${ts(f.asc.s)} ${f.asc.d}°`] as [string, string, string]] : []), ...(f.mc ? [["MC", te("mc"), `${ts(f.mc.s)} ${f.mc.d}°`] as [string, string, string]] : [])];
      rows.forEach(([g, name, v], i) => { const Y = top + 68 + i * 54; if (g[0] === "#") { x.beginPath(); x.arc(L + 18, Y - 10, 19, 0, Math.PI * 2); x.fillStyle = g.slice(0, 7); x.fill(); mid(`${g.slice(7)}︎`, [L + 18, Y - 9], `25px ${GLYPH}`, "#1c1016"); } else mid(g, [L + 18, Y - 9], `600 22px ${TEXT}`, GOLD); say(name, L + 56, Y, `29px ${TEXT}`, INK, "left", 170); say(v, L + 240, Y, `29px ${TEXT}`, INK, "left", 470); });
      const near = f.aspects.slice(0, 6); near.forEach(([pair, kind, orb], i) => { const [, a, b] = PAIRS.find((q) => q[0] === pair)!, Y = top + 68 + i * 54; x.beginPath(); x.arc(R + 9, Y - 10, 9, 0, Math.PI * 2); x.fillStyle = TONE[toneOf(kind)]; x.fill(); say(`${ta("name", { a: tp(big(a)), asp: ta(`a.${kind}.link`), b: tp(big(b)) })}`, R + 36, Y, `29px ${TEXT}`, INK, "left", 470); say(`${fmt.number(orb, { maximumFractionDigits: 1 })}°`, W - 150, Y, `29px ${TEXT}`, MUTE, "right"); });
      const by = (e: number) => SKY_SEVEN.filter((b) => SIGNS.indexOf(f.p[b].s) % 4 === e).length, Y0 = top + 68 + Math.max(near.length, 1) * 54 + 44; say(t("elements"), R, Y0, `44px ${DISPLAY}`);
      (["fire", "earth", "air", "water"] as const).forEach((e, i) => { const Y = Y0 + 56 + i * 48, n = by(i); say(te(`el.${e}`), R, Y, `29px ${TEXT}`); for (let k = 0; k < 7; k++) { x.beginPath(); x.arc(R + 210 + k * 38, Y - 10, 11, 0, Math.PI * 2); x.fillStyle = k < n ? GOLD : "#E9DDCB"; x.fill(); } });
      say("houseofvenus.pl", W / 2, H - 92, `28px ${TEXT}`, MUTE, "center");
      const jpg = await new Promise<Blob>((ok, no) => cv.toBlob((b) => (b ? ok(b) : no(new Error("canvas"))), "image/jpeg", 0.93)), { PDFDocument } = await import("pdf-lib"), doc = await PDFDocument.create(), im = await doc.embedJpg(await jpg.arrayBuffer()), page = doc.addPage([595.28, 841.89]);
      page.drawImage(im, { x: 0, y: 0, width: 595.28, height: 841.89 }); doc.setTitle(`${sheet.subject.split(":")[0]} · House of Venus`); doc.setLanguage(locale);
      const url = URL.createObjectURL(new Blob([(await doc.save()) as BlobPart], { type: "application/pdf" })), a = document.createElement("a"); a.href = url; a.download = "house-of-venus-chart.pdf"; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch { /* the reading stays on the page */ }
    setBusy(false);
  };
  return <button type="button" disabled={busy} onClick={() => void make()} className={ROOM_GHOST}><Icon name="star" className="h-4 w-4" />{t(busy ? "busy" : "b")}</button>;
}
