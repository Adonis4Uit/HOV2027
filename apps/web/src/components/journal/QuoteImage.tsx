"use client";
// Idea 39 (23/12): a sentence of the article as a picture for the Stories. The reader selects it in the text, or picks one of the four proposed.
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { useFeature } from "@/components/ui/SiteUi";

const SKINS = [["#F6EFE3", "#2A1A1F", "#A9793B"], ["#3B0F20", "#F8E9D2", "#E2B466"], ["#0E1526", "#F0F2FF", "#C9A46A"]] as const, W = 1080, H = 1920;
/** Whole sentences, neither too short nor too long, spread over the article. */
function pickSentences(): string[] {
  const text = [...document.querySelectorAll("[data-article-body] p")].map((p) => p.textContent ?? "").join(" ").replace(/\s+/g, " "), all = (text.match(/[^.!?…]+[.!?…]+/g) ?? []).map((s) => s.trim()).filter((s) => s.length > 45 && s.length < 170 && /^[\p{Lu}«“„]/u.test(s) && !/https?:|\d{2}:\d{2}/.test(s));
  return all.length < 5 ? all : [0, 1, 2, 3].map((i) => all[Math.floor(((i + 0.5) * all.length) / 4)]!);
}

export function QuoteImage({ title }: { title: string }) {
  const t = useTranslations("QuoteImage"), on = useFeature("quoteImage");
  const [open, setOpen] = useState(false), [list, setList] = useState<string[]>([]), [q, setQ] = useState(""), [skin, setSkin] = useState(0);
  const cv = useRef<HTMLCanvasElement>(null), face = useRef<HTMLSpanElement>(null);
  const show = () => { if (open) return setOpen(false); const sel = window.getSelection()?.toString().replace(/\s+/g, " ").trim() ?? "", l = pickSentences(), mine = sel.length > 12 && sel.length < 260 ? [sel] : []; const all = [...new Set([...mine, ...l])]; setList(all); setQ(all[0] ?? ""); setOpen(true); };
  useEffect(() => {
    const x = cv.current?.getContext("2d"); if (!open || !x || !q) return;
    const [bg, ink, gold] = SKINS[skin]!, serif = face.current ? getComputedStyle(face.current).fontFamily : "serif";
    x.fillStyle = bg; x.fillRect(0, 0, W, H); x.strokeStyle = gold; x.lineWidth = 3; x.strokeRect(54, 54, W - 108, H - 108); x.lineWidth = 1; x.strokeRect(70, 70, W - 140, H - 140);
    x.textAlign = "center"; x.textBaseline = "alphabetic"; let z = 104, rows: string[] = [];
    do { x.font = `400 ${z}px ${serif}`; rows = []; let row = ""; for (const w of q.split(" ")) { const n = row ? `${row} ${w}` : w; if (x.measureText(n).width > W - 260 && row) { rows.push(row); row = w; } else row = n; } rows.push(row); z -= 4; } while ((rows.length * z * 1.24 > 1080 || rows.some((r) => x.measureText(r).width > W - 220)) && z > 44);
    const lh = z * 1.28, y0 = H / 2 - (rows.length * lh) / 2 + z * 0.4; x.fillStyle = gold; x.font = `400 220px ${serif}`; x.fillText("“", W / 2, y0 - 60); x.fillStyle = ink; x.font = `400 ${z + 4}px ${serif}`; rows.forEach((r, i) => x.fillText(r, W / 2, y0 + i * lh));
    x.fillStyle = gold; x.font = `400 36px ${serif}`; let nm = title; while (x.measureText(nm).width > W - 240 && nm.length > 8) nm = `${nm.slice(0, -2).trimEnd()}…`; x.fillText(nm, W / 2, H - 230); x.fillStyle = ink; x.font = `400 46px ${serif}`; x.fillText("House of Venus", W / 2, H - 150);
  }, [open, q, skin, title]);
  if (!on) return null;
  const save = () => { const a = document.createElement("a"); a.href = cv.current!.toDataURL("image/jpeg", 0.92); a.download = "house-of-venus-quote.jpg"; a.click(); };
  return (
    <div className="w-full max-w-[680px]">
      <button type="button" onPointerDown={(e) => e.preventDefault()} onClick={show} aria-expanded={open} className="min-h-11 rounded-full border border-hairline px-5 text-[14px] hover:border-gold">{t("open")}</button>
      <span ref={face} aria-hidden className="absolute font-display opacity-0">A</span>
      {open && (
        <div className="mt-4 grid animate-[hov-fade-in_.4s_both] gap-6 rounded-[20px] border border-hairline p-5 sm:grid-cols-[180px_minmax(0,1fr)]">
          <canvas ref={cv} width={W} height={H} role="img" aria-label={q} className="mx-auto w-[180px] rounded-xl shadow-lg" />
          <div className="min-w-0">
            <p className="text-[15px] text-muted">{t("lead")}</p>
            <ul className="mt-3 space-y-2">{list.map((s) => <li key={s}><button type="button" aria-pressed={q === s} onClick={() => setQ(s)} className={cn("w-full rounded-xl border px-4 py-3 text-left text-[15px] leading-snug", q === s ? "border-gold bg-gold/10" : "border-hairline")}>{s}</button></li>)}</ul>
            <div className="mt-4 flex flex-wrap items-center gap-3">{SKINS.map((s, i) => <button key={s[0]} type="button" aria-label={t("skin", { n: i + 1 })} aria-pressed={skin === i} onClick={() => setSkin(i)} className={cn("h-11 w-11 rounded-full border-2", skin === i ? "border-gold ring-2 ring-gold/40" : "border-hairline")} style={{ background: s[0] }} />)}<button type="button" disabled={!q} onClick={save} className="min-h-12 rounded-full bg-ink px-7 text-[15px] text-bg disabled:opacity-40">{t("save")}</button></div>
          </div>
        </div>
      )}
    </div>
  );
}
