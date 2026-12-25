"use client";
/* eslint-disable @next/next/no-img-element */
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";
import { signsForColor } from "@/lib/look";
import { makePackshot, type Cutout } from "@/lib/packshot";
import { CLOTHES, CUT_OPTIONS, GARMENT_FINISHES, type Cut, type Garment, type GarmentCategory, type GarmentFinish } from "@/lib/tryon";
import { CUT_FIELDS, CUT_LABELS } from "@/lib/tryon-labels";

// Every cloth the mannequin knows, but the hard ones (metal, pearl are for jewels).
const FIN: GarmentFinish[] = GARMENT_FINISHES.filter((f) => f !== "metal" && f !== "pearl");

/**
 * Your own piece in the fitting room: take or choose a photo, the garment is cut out into a packshot in
 * the browser (nothing is uploaded), you say what it is, and the mannequin wears it in its real fabric.
 */
export function PieceSheet({ onClose, onAdd }: { onClose: () => void; onAdd: (g: Garment) => void }) {
  const t = useTranslations("Fitting");
  const ts = useTranslations("Signs");
  const cam = useRef<HTMLInputElement>(null);
  const lib = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [cut, setCut] = useState<Cutout | null>(null);
  const [raw, setRaw] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [cat, setCat] = useState<GarmentCategory>("dress");
  const [fin, setFin] = useState<GarmentFinish>("matte");
  const [name, setName] = useState("");
  const [shape, setShape] = useState<Record<string, string>>({});
  const locale = useLocale(), cl = (locale === "it" || locale === "pl" ? locale : "en") as "it" | "en" | "pl";
  const fields = CUT_FIELDS[cat] ?? [];
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    document.documentElement.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", k);
      document.documentElement.style.overflow = "";
    };
  }, [onClose]);
  const load = async (f?: File | null) => {
    if (!f || !f.type.startsWith("image/")) return;
    setBusy(true);
    setFailed(false);
    setCut(null);
    setRaw(URL.createObjectURL(f));
    const started = Date.now();
    const c = await makePackshot(f);
    // Let the scan line be seen: the work itself takes a moment.
    await new Promise((r) => setTimeout(r, Math.max(0, 1400 - (Date.now() - started))));
    setBusy(false);
    if (!c) return setFailed(true);
    setCut(c);
    setCat(c.ratio > 1.75 ? "dress" : c.ratio > 1.25 ? "coat" : c.ratio < 0.95 ? "top" : "jacket");
  };
  const signs = cut ? signsForColor(cut.color).slice(0, 3) : [];
  const add = () => {
    if (!cut) return;
    const id = `mine-${Date.now()}`;
    const label = name.trim() || t(`cat.${cat}`);
    onAdd({ id, slug: id, name: { pl: label, en: label, it: label }, note: {}, category: cat, gender: "unisex", packshot: cut.dataUrl, color: cut.color, finish: fin, cut: (() => { const c = Object.fromEntries(Object.entries(shape).filter(([k, v]) => v && fields.includes(k))); return Object.keys(c).length ? (c as Cut) : null; })(), renders: {}, venus: signs.slice(0, 2), style: null, product_slug: null, is_sample: false, visible: true, sort: 0 });
  };
  const chip = "rounded-full border px-3.5 py-2 text-[11px] tracking-[0.14em] uppercase transition-colors";
  return (
    <div className="fixed inset-0 z-[110] flex items-end justify-center bg-black/55 backdrop-blur-sm md:items-center" onClick={onClose} role="dialog" aria-modal aria-label={t("mineAdd")}>
      <div onClick={(e) => e.stopPropagation()} className="relative max-h-[92svh] w-full max-w-lg animate-[hov-sheet-up_.5s_cubic-bezier(.2,.9,.25,1)_both] overflow-y-auto rounded-t-[2rem] bg-bg p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] text-ink md:rounded-[2rem]">
        <button type="button" onClick={onClose} aria-label={t("close")} className="absolute top-4 right-4 flex h-10 w-10 items-center justify-center rounded-full border border-hairline"><Icon name="close" className="h-4 w-4" /></button>
        <p className="text-[11px] tracking-[0.22em] text-gold uppercase">{t("mineKicker")}</p>
        <h3 className="mt-2 pr-10 font-display text-3xl leading-tight">{t("mineTitle")}</h3>
        <input ref={cam} type="file" accept="image/*" capture="environment" hidden onChange={(e) => void load(e.target.files?.[0])} />
        <input ref={lib} type="file" accept="image/*" hidden onChange={(e) => void load(e.target.files?.[0])} />
        {!raw ? (
          <>
            <ol className="mt-5 space-y-2 text-sm text-muted">
              {(t.raw("mineTips") as string[]).map((x, i) => <li key={i} className="flex gap-3"><span className="font-mono text-[11px] text-gold">0{i + 1}</span>{x}</li>)}
            </ol>
            <div className="mt-6 grid gap-3 pointer-coarse:grid-cols-2">
              <button type="button" onClick={() => cam.current?.click()} className="flex h-14 pointer-fine:hidden items-center justify-center gap-2 bg-ink text-[11px] tracking-[0.22em] text-bg uppercase hover:bg-plum">{t("mineCamera")}</button>
              <button type="button" onClick={() => lib.current?.click()} className="flex h-14 items-center justify-center gap-2 border border-ink text-[11px] tracking-[0.22em] uppercase hover:bg-ink hover:text-bg">{t("mineLibrary")}</button>
            </div>
            <p className="mt-4 text-xs text-muted">{t("minePrivacy")}</p>
          </>
        ) : (
          <>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <figure>
                <div className="relative aspect-[4/5] overflow-hidden rounded-xl bg-surface">
                  <img src={raw} alt="" className="absolute inset-0 h-full w-full object-cover" />
                  {busy && <span className="absolute inset-x-0 h-10 hov-scanline bg-gradient-to-b from-transparent via-gold/70 to-transparent" />}
                </div>
                <figcaption className="mt-1.5 text-center text-[11px] tracking-[0.11em] text-muted uppercase">{t("minePhoto")}</figcaption>
              </figure>
              <figure>
                <div className="relative flex aspect-[4/5] items-center justify-center overflow-hidden rounded-xl bg-[#EFE9DF]">
                  {cut ? <img src={cut.dataUrl} alt="" className="absolute inset-0 h-full w-full animate-[hov-fade-in_.6s_both] object-cover" /> : <span className="px-4 text-center text-xs text-black/50">{busy ? t("mineWorking") : failed ? t("mineFailed") : ""}</span>}
                </div>
                <figcaption className="mt-1.5 text-center text-[11px] tracking-[0.11em] text-muted uppercase">{t("minePack")}</figcaption>
              </figure>
            </div>
            {failed && <p className="mt-3 text-sm text-muted">{t("mineFailedHelp")}</p>}
            {cut && (
              <div className="mt-5 space-y-4 animate-[hov-fade-in_.5s_both]">
                <div>
                  <p className="text-[11px] tracking-[0.19em] text-muted uppercase">{t("mineWhat")}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {CLOTHES.map((c) => <button key={c} type="button" onClick={() => setCat(c)} aria-pressed={cat === c} className={cn(chip, cat === c ? "border-ink bg-ink text-bg" : "border-hairline text-muted")}>{t(`cat.${c}`)}</button>)}
                  </div>
                </div>
                <div>
                  <p className="text-[11px] tracking-[0.19em] text-muted uppercase">{t("mineFabric")}</p>
                  <div className="hov-noscrollbar -mx-1 mt-2 flex gap-1.5 overflow-x-auto px-1 pb-1 [&>button]:shrink-0">
                    {FIN.map((f) => <button key={f} type="button" onClick={() => setFin(f)} aria-pressed={fin === f} className={cn(chip, fin === f ? "border-ink bg-ink text-bg" : "border-hairline text-muted")}>{t(`fabric.${f}`)}</button>)}
                  </div>
                </div>
                {fields.length > 0 && (
                  <div>
                    <p className="text-[11px] tracking-[0.19em] text-muted uppercase">{t("mineCut")}</p>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      {fields.map((k) => (
                        <label key={k} className="block text-[11px] text-muted">
                          {t(`cut.${k}`)}
                          <select value={shape[k] ?? ""} onChange={(e) => setShape((v) => ({ ...v, [k]: e.target.value }))} className="mt-1 h-10 w-full rounded-lg border border-hairline bg-transparent px-2 text-sm text-ink outline-none focus:border-ink">
                            <option value="">{t("mineCutAuto")}</option>
                            {(CUT_OPTIONS as Record<string, readonly string[]>)[k]!.map((x) => <option key={x} value={x}>{CUT_LABELS[k]?.options[x]?.[cl] ?? x}</option>)}
                          </select>
                        </label>
                      ))}
                    </div>
                  </div>
                )}
                <input value={name} onChange={(e) => setName(e.target.value.slice(0, 40))} placeholder={t("mineName")} className="h-11 w-full border-b border-hairline bg-transparent text-sm outline-none focus:border-ink" />
                <p className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="h-6 w-6 rounded-full ring-1 ring-black/15" style={{ background: cut.color }} />
                  {t("mineSpeaks")}
                  {signs.map((s) => <span key={s} className="inline-flex items-center gap-1 rounded-full border border-hairline px-2.5 py-1 text-[11px] tracking-[0.11em] uppercase"><Icon name={ZODIAC_ICONS[s]} className="h-3 w-3 text-gold" />{ts(s)}</span>)}
                </p>
              </div>
            )}
            <div className="mt-6 grid grid-cols-2 gap-3">
              <button type="button" onClick={() => { setRaw(null); setCut(null); setFailed(false); }} className="h-12 border border-hairline text-[11px] tracking-[0.2em] uppercase">{t("mineAgain")}</button>
              <button type="button" onClick={add} disabled={!cut} className="h-12 bg-ink text-[11px] tracking-[0.2em] text-bg uppercase hover:bg-plum disabled:opacity-40">{t("mineWear")}</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
