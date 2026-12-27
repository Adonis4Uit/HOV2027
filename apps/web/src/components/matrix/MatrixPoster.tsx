"use client";
// Idea (22/12): the destiny matrix as a poster to hang: octagram, arcana, name and date, in three looks. Kept as a picture (A3 at 200 dots) or PDF.
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { offerBirth, useBirth } from "@/components/auth/useBirth";
import { cn } from "@/lib/cn";
import { destinyMatrix, type MatrixPointKey } from "@/lib/numerology";
import { pickLang } from "@/lib/tarot";
import { useOracle } from "./OracleProvider";

const LOOK = {
  night: { a: "#1D1128", b: "#08060D", ink: "#F6EBD2", soft: "#B9A98C", gold: "#D9B36A", dot: "#24152F", core: "#7A2338" },
  ivory: { a: "#FBF6EA", b: "#EFE3CB", ink: "#2A1A20", soft: "#8C7762", gold: "#A97F38", dot: "#FFFBF2", core: "#7A2338" },
  wine: { a: "#7A2338", b: "#350B19", ink: "#FFF0D8", soft: "#E0B9A6", gold: "#F0CB86", dot: "#5A1528", core: "#1D0710" },
} as const;
type Look = keyof typeof LOOK;
const W = 2339, H = 3307; // A3, 200 dots per inch

export function MatrixPoster() {
  const t = useTranslations("MatrixPoster");
  const tm = useTranslations("Matrix.points");
  const lang = pickLang(useLocale());
  const fmt = useFormatter();
  const { arcanum } = useOracle();
  const birth = useBirth();
  const [date, setDate] = useState(""), [name, setName] = useState(""), [look, setLook] = useState<Look>("night"), [busy, setBusy] = useState(false);
  const cv = useRef<HTMLCanvasElement>(null), face = useRef<HTMLSpanElement>(null);
  useEffect(() => { if (birth.ready && birth.date) setDate((d) => d || birth.date); }, [birth.ready, birth.date]);
  const ok = /^(19|20)\d{2}-\d{2}-\d{2}$/.test(date);
  useEffect(() => {
    const c = cv.current;
    if (!c || !ok) return;
    let stop = false;
    void document.fonts.ready.then(() => {
      if (stop) return;
      const x = c.getContext("2d")!, L = LOOK[look], serif = face.current ? getComputedStyle(face.current).fontFamily : "Georgia, serif", m = destinyMatrix(date), cx = W / 2, cy = 1490, R = 800, r = 566;
      const bg = x.createRadialGradient(cx, cy, 100, cx, cy, 2300); bg.addColorStop(0, L.a); bg.addColorStop(1, L.b); x.fillStyle = bg; x.fillRect(0, 0, W, H);
      const text = (s: string, px: number, py: number, size: number, col: string, max = 1800, sp = "0px") => { x.fillStyle = col; x.textAlign = "center"; x.textBaseline = "alphabetic"; (x as unknown as { letterSpacing: string }).letterSpacing = sp; let z = size; do { x.font = `400 ${z}px ${serif}`; z -= 2; } while (x.measureText(s).width > max && z > 18); x.fillText(s, px, py); (x as unknown as { letterSpacing: string }).letterSpacing = "0px"; };
      if (look !== "ivory") { let q = 11; const rnd = () => ((q = (q * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 260; i++) { x.globalAlpha = 0.15 + rnd() * 0.5; x.fillStyle = L.ink; x.beginPath(); x.arc(rnd() * W, rnd() * H, 0.8 + rnd() * 2.4, 0, 7); x.fill(); } x.globalAlpha = 1; }
      x.strokeStyle = L.gold; x.lineWidth = 7; x.strokeRect(92, 92, W - 184, H - 184); x.lineWidth = 2; x.strokeRect(118, 118, W - 236, H - 236);
      text("HOUSE OF VENUS", cx + 12, 250, 46, L.gold, 1800, "22px"); text(t("poster"), cx, 392, 118, L.ink);
      const at = (deg: number, k: number): [number, number] => [cx + Math.cos((deg * Math.PI) / 180) * k, cy + Math.sin((deg * Math.PI) / 180) * k];
      const diag = r * Math.SQRT2;
      const P: [MatrixPointKey, number, number, number][] = [["personality", ...at(180, R), 92], ["talent", ...at(270, R), 92], ["material", ...at(0, R), 92], ["karmic", ...at(90, R), 92], ["fatherAncestry", cx - r, cy - r, 74], ["motherAncestry", cx + r, cy - r, 74], ["fatherKarma", cx + r, cy + r, 74], ["motherKarma", cx - r, cy + r, 74], ["love", ...at(45, 330), 62], ["money", ...at(12, 400), 62], ["core", cx, cy, 128]];
      x.strokeStyle = L.gold; const poly = (pts: [number, number][], w: number, al: number) => { x.globalAlpha = al; x.lineWidth = w; x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.stroke(); x.globalAlpha = 1; };
      for (const [k, w, al] of [[966, 3, 0.8], [938, 1.5, 0.5], [R * 0.52, 1.5, 0.4]] as const) { x.globalAlpha = al; x.lineWidth = w; x.beginPath(); x.arc(cx, cy, k, 0, 7); x.stroke(); } x.globalAlpha = 1;
      for (let i = 0; i < 72; i++) { const [a, b] = at(i * 5, 938), [c1, d] = at(i * 5, i % 6 ? 950 : 966); x.globalAlpha = 0.6; x.lineWidth = 2; x.beginPath(); x.moveTo(a, b); x.lineTo(c1, d); x.stroke(); } x.globalAlpha = 1;
      poly([at(180, R), at(270, R), at(0, R), at(90, R)], 5, 0.95); poly([[cx - r, cy - r], [cx + r, cy - r], [cx + r, cy + r], [cx - r, cy + r]], 5, 0.95);
      poly([at(180, R), at(0, R)], 2, 0.5); poly([at(270, R), at(90, R)], 2, 0.5); poly([at(45, diag), at(225, diag)], 2, 0.4); poly([at(135, diag), at(315, diag)], 2, 0.4);
      for (const [k, px, py, s] of P) {
        const core = k === "core", glow = x.createRadialGradient(px, py, s * 0.8, px, py, s * 2); glow.addColorStop(0, `${L.gold}${core ? "66" : "30"}`); glow.addColorStop(1, `${L.gold}00`); x.fillStyle = glow; x.beginPath(); x.arc(px, py, s * 2, 0, 7); x.fill();
        x.fillStyle = core ? L.core : L.dot; x.beginPath(); x.arc(px, py, s, 0, 7); x.fill(); x.strokeStyle = L.gold; x.lineWidth = core ? 8 : 5; x.stroke(); x.lineWidth = 1.5; x.beginPath(); x.arc(px, py, s - 12, 0, 7); x.stroke();
        x.fillStyle = core ? "#FFF0D8" : L.ink; x.font = `400 ${s * 1.05}px ${serif}`; x.textAlign = "center"; x.textBaseline = "alphabetic"; const n = String(m[k]), b = x.measureText(n); x.fillText(n, px, py + (b.actualBoundingBoxAscent - b.actualBoundingBoxDescent) / 2);
      }
      // The six main points in words.
      const six: MatrixPointKey[] = ["core", "personality", "talent", "material", "love", "money"]; six.forEach((k, i) => { const px = cx + ((i % 3) - 1) * 640, py = 2650 + Math.floor(i / 3) * 190, a = arcanum(m[k]); const two = a.full[lang] !== a.title[lang]; text(`${m[k]} · ${a.title[lang]}`, px, py - (two ? 22 : 0), 54, L.ink, 600); if (two) text(`(${a.name[lang]})`, px, py + 26, 36, L.ink, 600); text(tm(`${k}.title`), px, py + (two ? 74 : 52), 34, L.soft, 600); });
      x.strokeStyle = L.gold; x.lineWidth = 2; x.beginPath(); x.moveTo(cx - 420, 2545); x.lineTo(cx + 420, 2545); x.stroke();
      const day = fmt.dateTime(new Date(`${date}T12:00:00Z`), { dateStyle: "long" }); if (name.trim()) { text(name.trim(), cx, 3060, 88, L.gold, 1700); text(day, cx, 3136, 46, L.soft); } else text(day, cx, 3080, 72, L.gold);
    });
    return () => { stop = true; };
  }, [ok, date, name, look, lang, arcanum, tm, t, fmt]);
  const save = async (kind: "png" | "pdf") => {
    const c = cv.current; if (!c) return;
    setBusy(true);
    try {
      let url: string;
      if (kind === "png") url = URL.createObjectURL(await new Promise<Blob>((ok2, no) => c.toBlob((b) => (b ? ok2(b) : no(new Error("blob"))), "image/png")));
      else { const { PDFDocument } = await import("pdf-lib"), d = await PDFDocument.create(), j = await d.embedJpg(await new Promise<ArrayBuffer>((ok2, no) => c.toBlob((b) => (b ? void b.arrayBuffer().then(ok2) : no(new Error("blob"))), "image/jpeg", 0.94))), p = d.addPage([841.89, 1190.55]); p.drawImage(j, { x: 0, y: 0, width: 841.89, height: 1190.55 }); d.setTitle("House of Venus"); url = URL.createObjectURL(new Blob([(await d.save()) as BlobPart], { type: "application/pdf" })); }
      const a = document.createElement("a"); a.href = url; a.download = `house-of-venus-matrix.${kind}`; a.click(); window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
    } finally { setBusy(false); }
  };
  return (
    <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16">
      <div>
        <h2 className="font-display text-[clamp(2.2rem,4.5vw,3.6rem)] leading-[0.95]">{t("title")}</h2>
        <p className="mt-4 max-w-md text-[15px] leading-relaxed text-muted">{t("lead")}</p>
        <label className="mt-6 block max-w-xs"><span className="block text-sm text-muted">{t("date")}</span><input type="date" min="1900-01-01" value={date} onChange={(e) => setDate(e.target.value)} onBlur={(e) => offerBirth(e.target.value)} className="h-12 w-full border-b border-ink bg-transparent text-lg focus:outline-none" /></label>
        <label className="mt-5 block max-w-xs"><span className="block text-sm text-muted">{t("name")}</span><input value={name} maxLength={48} onChange={(e) => setName(e.target.value)} className="h-12 w-full border-b border-ink bg-transparent text-lg focus:outline-none" /></label>
        <div role="group" aria-label={t("look")} className="mt-6 flex flex-wrap gap-2">{(Object.keys(LOOK) as Look[]).map((k) => <button key={k} type="button" aria-pressed={k === look} onClick={() => setLook(k)} className={cn("flex min-h-12 items-center gap-2.5 rounded-full border px-4 text-[15px]", k === look ? "border-gold" : "border-hairline")}><span aria-hidden className="h-6 w-6 rounded-full ring-1 ring-black/15" style={{ background: `linear-gradient(135deg, ${LOOK[k].a} 50%, ${LOOK[k].gold} 50%)` }} />{t(`l.${k}`)}</button>)}</div>
        <div className="mt-7 flex flex-wrap gap-3">
          <button type="button" disabled={!ok || busy} onClick={() => void save("pdf")} className="min-h-12 rounded-full bg-ink px-7 text-[15px] text-bg disabled:opacity-40">{t("pdf")}</button>
          <button type="button" disabled={!ok || busy} onClick={() => void save("png")} className="min-h-12 rounded-full border border-ink px-7 text-[15px] disabled:opacity-40">{t("png")}</button>
        </div>
        <p className="mt-3 text-[13px] text-muted">{t("size")}</p>
        <span ref={face} aria-hidden className="absolute font-display opacity-0">A</span>
      </div>
      <div className="mx-auto w-full max-w-[440px]">
        <div className="relative rounded-[3px] border-[10px] border-[#3A2418] bg-[#EFE3CB] shadow-[0_40px_60px_-24px_rgba(0,0,0,.55),inset_0_0_0_2px_#8A6234]" style={{ aspectRatio: `${W} / ${H}` }}>
          {ok ? <canvas ref={cv} width={W} height={H} role="img" aria-label={t("title")} className="block h-full w-full" /> : <p className="absolute inset-0 grid place-items-center p-8 text-center text-[15px] text-[#6b5442]">{t("empty")}</p>}
        </div>
      </div>
    </div>
  );
}
