"use client";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useMemo } from "react";
import qrcode from "qrcode-generator";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { noteForFabric } from "@/lib/lab";
import { PALETTES } from "@/lib/style";

export type CertData = { id: string; title: string; image: string | null; slug: string | null; order: number | null; date: string | null; maker: string | null; origin: string | null; year: number | null; era: string | null; category: string | null; size: string | null; fabric: string | null; color: string | null; condition: string | null; measurements: string | null; venus: string[] | null; note: string | null };

const CARE: [RegExp, string][] = [[/silk|jedwab|seta|satin|chiffon/i, "silk"], [/velvet|aksamit|velluto/i, "velvet"], [/lace|koronk|pizzo|tulle/i, "lace"], [/leather|skór|pelle|suede/i, "leather"], [/wool|wełn|lana|tweed|cashmere|kaszmir/i, "wool"]];

export function QrCode({ value, size = 132 }: { value: string; size?: number }) {
  const cells = useMemo(() => {
    const qr = qrcode(0, "M");
    qr.addData(value);
    qr.make();
    const n = qr.getModuleCount();
    let d = "";
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
    return { n, d };
  }, [value]);
  return (
    <svg viewBox={`-2 -2 ${cells.n + 4} ${cells.n + 4}`} width={size} height={size} role="img" aria-label="QR" className="rounded-lg bg-white">
      <path d={cells.d} fill="#17151A" />
    </svg>
  );
}

/** The digital certificate of a bought piece: its story, era, fabric care and astral signature, with a QR to its own page. */
export function CertificateCard({ c, url, signs, bg }: { c: CertData; url: string; signs: Record<string, string>; bg?: string }) {
  const t = useTranslations("Lab.certificate");
  const tn = useTranslations("Lab");
  const loc = useLocale();
  const venus = (c.venus ?? []).filter((s): s is Sign => (SIGNS as readonly string[]).includes(s));
  const care = CARE.find(([re]) => re.test(c.fabric ?? ""))?.[1] ?? "other";
  const note = noteForFabric(c.fabric);
  const rows: [string, string | null][] = [[t("maker"), c.maker], [t("origin"), c.origin], [t("era"), [c.era, c.year].filter(Boolean).join(" · ") || null], [t("fabric"), c.fabric], [t("colour"), c.color], [t("condition"), c.condition], [t("size"), [c.size, c.measurements].filter(Boolean).join(" · ") || null]];
  return (
    <article className="relative mx-auto max-w-3xl overflow-hidden rounded-[28px] border border-[#C6A15B]/50 bg-[#120C13] text-[#F3ECE0] shadow-[0_50px_100px_-50px_rgba(0,0,0,.7)]">
      {bg && <Image src={bg} alt="" fill sizes="800px" className="object-cover opacity-20" />}
      <div aria-hidden className="absolute inset-3 rounded-[20px] border border-[#C6A15B]/25" />
      <div className="relative grid gap-8 p-8 md:grid-cols-[220px_1fr] md:p-12">
        <div>
          <div className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-black/40">{c.image && <Image src={c.image} alt={c.title} fill sizes="220px" className="object-cover" />}</div>
          <div className="mt-5 flex items-center gap-4">
            <QrCode value={url} size={92} />
            <p className="text-[11px] leading-relaxed tracking-[0.13em] text-white/55 uppercase">{t("qr")}</p>
          </div>
        </div>
        <div>
          <p className="text-[11px] tracking-[0.27em] text-[#C6A15B] uppercase">{t("kicker")}</p>
          <h1 className="mt-3 font-display text-[clamp(2rem,5vw,3.2rem)] leading-[0.98]">{c.title}</h1>
          <p className="mt-2 text-xs tracking-[0.18em] text-white/55 uppercase">1 of 1{c.order ? ` · HOV-${c.order}` : ""}{c.date ? ` · ${new Intl.DateTimeFormat(loc, { month: "long", year: "numeric" }).format(new Date(c.date))}` : ""}</p>
          <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-5 gap-y-2 text-sm">
            {rows.filter(([, v]) => v).map(([k, v]) => (
              <div key={k} className="contents"><dt className="text-[11px] tracking-[0.16em] text-white/50 uppercase">{k}</dt><dd>{v}</dd></div>
            ))}
          </dl>
          {c.note && <p className="mt-5 border-l border-[#C6A15B]/60 pl-4 text-sm leading-relaxed text-white/80 italic">{c.note}</p>}
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-white/10 p-4">
              <p className="text-[11px] tracking-[0.18em] text-[#C6A15B] uppercase">{t("care")}</p>
              <p className="mt-2 text-sm leading-relaxed text-white/80">{t(`careText.${care}`)}</p>
            </div>
            <div className="rounded-2xl border border-white/10 p-4">
              <p className="text-[11px] tracking-[0.18em] text-[#C6A15B] uppercase">{t("signature")}</p>
              {venus.length ? (
                <ul className="mt-2 space-y-1.5 text-sm">
                  {venus.slice(0, 3).map((s) => (
                    <li key={s} className="flex items-center gap-2"><Icon name={ZODIAC_ICONS[s]} className="h-4 w-4 text-[#C6A15B]" /> {t("venusIn", { sign: signs[s]! })}<span className="ml-auto flex gap-1">{PALETTES[s].map((col) => <span key={col} className="h-3 w-3 rounded-full" style={{ background: col }} />)}</span></li>
                  ))}
                </ul>
              ) : <p className="mt-2 text-sm text-white/70">{t("noSign")}</p>}
              {note && <p className="mt-2 text-xs text-white/60">{tn("scent.onPiece", { note: tn(`notes.${note.note}`) })}</p>}
            </div>
          </div>
          <p className="mt-6 text-[11px] tracking-[0.24em] text-[#C6A15B] uppercase">House of Venus · Warszawa</p>
        </div>
      </div>
    </article>
  );
}
