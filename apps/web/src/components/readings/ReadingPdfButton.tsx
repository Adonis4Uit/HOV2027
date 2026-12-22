"use client";
// The PDF of a reading in two formats (owner, 22/12): «simple» = only words, well set, with an index; «with pictures» = cover, cards, portraits.
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { lightUrl } from "@/lib/light-img";

type Props = { title: string; kicker: string; subtitle: string; lang: string; file: string; body: string; facts: [string, string][]; cards: { img: string; label: string }[]; banner: string | null };

export function ReadingPdfButton({ title, kicker, subtitle, lang, file, body, facts, cards, banner }: Props) {
  const t = useTranslations("Readings.pdf");
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<"simple" | "rich" | null>(null);
  const [fail, setFail] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const out = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    addEventListener("pointerdown", out); addEventListener("keydown", esc);
    return () => { removeEventListener("pointerdown", out); removeEventListener("keydown", esc); };
  }, [open]);
  const make = async (kind: "simple" | "rich") => {
    setBusy(kind); setFail(false);
    try {
      const [{ downloadPdf }, { jpegBytes }] = await Promise.all([import("@/lib/pdf/download"), import("@/lib/report-visuals")]);
      const base = { title, kicker, subtitle, lang, footer: "House of Venus · houseofvenus.pl", file: `${file}-${kind === "rich" ? "album" : "text"}`, toc: t("toc") };
      if (kind === "simple") await downloadPdf({ ...base, body: body.replace(/^@(img|c) .*\n?/gm, "") });
      else {
        const urls = [...new Set([...body.matchAll(/^@img (\S+)$/gm)].map((m) => m[1]!))];
        const [bn, cs, ims] = await Promise.all([
          banner ? jpegBytes(banner, 1800) : null,
          Promise.all(cards.map(async (c) => ({ img: await jpegBytes(lightUrl(c.img, 384), 600), label: c.label }))),
          Promise.all(urls.map(async (u) => [u, await jpegBytes(lightUrl(u, 384), 600)] as const)),
        ]);
        await downloadPdf({ ...base, body, hero: { banner: bn, facts, cards: cs.filter((c) => c.img).map((c) => ({ img: c.img!, label: c.label })) }, images: Object.fromEntries(ims.filter((x) => x[1]).map(([u, b]) => [u, b!])), closing: { banner: bn } });
      }
      setOpen(false);
    } catch { setFail(true); } finally { setBusy(null); }
  };
  return (
    <div ref={box} className="sm:relative print:hidden">
      <button type="button" aria-expanded={open} aria-haspopup="true" onClick={() => setOpen((v) => !v)} className="inline-flex h-11 items-center gap-2 border border-ink px-6 text-[11px] tracking-[0.24em] uppercase hover:bg-ink hover:text-bg">
        <Icon name="upload" className="h-4 w-4 rotate-180" /> PDF
      </button>
      {open && (
        <div className="absolute inset-x-0 top-full z-40 mx-auto mt-2 max-w-[340px] sm:right-0 sm:left-auto sm:w-[340px] rounded-2xl border border-hairline bg-bg p-2 text-left shadow-[0_24px_60px_-20px_rgba(0,0,0,.45)]">
          <p className="px-3 pt-2 pb-1 text-[13px] text-muted">{t("choose")}</p>
          {(["rich", "simple"] as const).map((k) => (
            <button key={k} type="button" disabled={!!busy} onClick={() => void make(k)} className="flex w-full items-center gap-4 rounded-xl p-3 text-left hover:bg-gold/10 disabled:opacity-60">
              <span aria-hidden className="flex h-14 w-11 shrink-0 flex-col gap-1 rounded-[3px] border border-gold/60 bg-bg p-1.5">
                {k === "rich" ? <><span className="h-3.5 rounded-[1px] bg-gold/70" /><span className="flex flex-1 gap-1"><span className="w-1/3 rounded-[1px] bg-plum/60" /><span className="flex-1 space-y-1 pt-0.5"><span className="block h-px bg-ink/50" /><span className="block h-px bg-ink/50" /><span className="block h-px bg-ink/50" /></span></span></> : <span className="space-y-1.5 pt-1"><span className="block h-0.5 w-2/3 bg-ink" />{[0, 1, 2, 3].map((i) => <span key={i} className="block h-px bg-ink/50" />)}</span>}
              </span>
              <span className="min-w-0"><span className="block font-display text-lg leading-tight">{busy === k ? t("busy") : t(`${k}T`)}</span><span className="mt-0.5 block text-[13px] leading-snug text-muted">{t(`${k}D`)}</span></span>
            </button>
          ))}
          {fail && <p role="alert" className="px-3 pb-2 text-[13px] text-plum">{t("fail")}</p>}
        </div>
      )}
    </div>
  );
}
