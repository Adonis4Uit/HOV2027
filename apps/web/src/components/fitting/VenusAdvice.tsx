"use client";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";
import { COLOURS } from "@/lib/style";
import { gname, type Garment } from "@/lib/tryon";
import { lookFor, lookScore, readPiece, SIGN_FABRICS, swapFor } from "@/lib/venus-wear";

/**
 * The counsel of Venus in the fitting room: for a sign (yours, when the house knows your chart) what it loves and
 * what it avoids, how each piece on the mannequin agrees with it, a swap that would help, and a whole look for the
 * sign in one tap (the one composed in Admin › HOV APP, or the best the wardrobe has).
 */
export function VenusAdvice({ wear, all, gender, mine, lead, presets, onWear, onSwap }: { wear: Garment[]; all: Garment[]; gender: "female" | "male"; /** The visitor's own Venus sign. */ mine: Sign | null; /** The sign the look on the mannequin speaks to. */ lead?: Sign; presets?: Partial<Record<string, string[]>>; onWear: (slugs: string[]) => void; onSwap: (out: Garment, into: Garment) => void }) {
  const t = useTranslations("Fitting.advice"), tf = useTranslations("Fitting.fabric"), ts = useTranslations("Signs"), tin = useTranslations("SignsIn"), locale = useLocale();
  const [sign, setSign] = useState<Sign>(mine ?? lead ?? "libra"), [picked, setPicked] = useState(false);
  // Until a sign is picked by hand, follow the visitor's own Venus (it arrives a moment after the page).
  useLayoutEffect(() => { if (!picked && mine) setSign(mine); }, [mine, picked]);
  const score = useMemo(() => lookScore(wear, sign), [wear, sign]);
  const rows = useMemo(() => wear.map((g) => ({ g, r: readPiece(g, sign) })), [wear, sign]);
  const swap = useMemo(() => swapFor(sign, wear, all, gender), [sign, wear, all, gender]);
  const preset = useMemo(() => {
    const own = (presets?.[sign] ?? []).filter((s) => all.some((g) => g.slug === s && (g.gender === gender || g.gender === "unisex")));
    return own.length ? own : lookFor(sign, all, gender);
  }, [presets, sign, all, gender]);
  const tone = { tune: "border-gold bg-gold/15 text-ink", ok: "border-hairline text-ink", off: "border-hairline text-muted" } as const;
  return (
    <section className="rounded-3xl border border-hairline p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] tracking-[0.22em] text-gold uppercase">{t("kicker")}</p>
          <p className="mt-1.5 font-display text-2xl leading-tight">{t("title", { sign: tin(sign) })}{mine === sign && <span className="ml-2 align-middle text-[11px] tracking-[0.16em] text-gold uppercase">· {t("mine")}</span>}</p>
        </div>
        {wear.length > 0 && (
          <div className="text-right">
            <p className="font-display text-3xl leading-none tabular-nums">{score}<span className="text-base text-muted">%</span></p>
            <p className="mt-1 text-[11px] tracking-[0.16em] text-muted uppercase">{t("score")}</p>
          </div>
        )}
      </div>
      {/* The twelve signs */}
      <div className="hov-noscrollbar -mx-1 mt-4 flex gap-1.5 overflow-x-auto px-1 pb-1" role="tablist" aria-label={t("pick")}>
        {SIGNS.map((s) => (
          <button key={s} type="button" role="tab" aria-selected={s === sign} title={ts(s)} onClick={() => { setSign(s); setPicked(true); }} className={cn("relative grid h-10 w-10 shrink-0 place-items-center rounded-full border transition-colors", s === sign ? "border-gold bg-gold/15 text-gold" : "border-hairline text-muted hover:text-ink")}>
            <Icon name={ZODIAC_ICONS[s]} className="h-4.5 w-4.5" />
            {s === mine && <span aria-hidden className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-gold ring-2 ring-bg" />}
          </button>
        ))}
      </div>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl bg-gold/8 p-4">
          <p className="text-[11px] tracking-[0.19em] text-gold uppercase">{t("loves")}</p>
          <p className="mt-2 text-sm leading-relaxed">{t(`sign.${sign}.loves`)}</p>
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {SIGN_FABRICS[sign].map((f) => <span key={f} className="rounded-full border border-hairline px-2.5 py-1 text-[11px]">{tf(f)}</span>)}
            <span className="ml-1 inline-flex gap-1">{COLOURS[sign].map((c) => <span key={c} className="h-4.5 w-4.5 rounded-full ring-1 ring-black/15" style={{ background: c }} />)}</span>
          </div>
        </div>
        <div className="rounded-2xl border border-hairline p-4">
          <p className="text-[11px] tracking-[0.19em] text-muted uppercase">{t("avoids")}</p>
          <p className="mt-2 text-sm leading-relaxed text-muted">{t(`sign.${sign}.avoids`)}</p>
        </div>
      </div>
      {/* Piece by piece */}
      {rows.length > 0 && (
        <ul className="mt-5 space-y-2">
          {rows.map(({ g, r }) => (
            <li key={g.slug} className={cn("flex items-center gap-3 rounded-2xl border px-3 py-2.5 text-sm", tone[r.verdict])}>
              <span className="h-7 w-7 shrink-0 rounded-full ring-1 ring-black/10" style={{ background: g.color }} />
              <span className="min-w-0 flex-1">
                <span className="block truncate">{gname(g, locale)}</span>
                <span className="block truncate text-[11px] text-muted">{r.why.length ? r.why.map((w) => t(`why.${w}`)).join(" · ") : t("why.none")}</span>
              </span>
              <span className={cn("shrink-0 rounded-full px-2.5 py-1 text-[11px] tracking-[0.11em] uppercase", r.verdict === "tune" ? "bg-gold text-black" : r.verdict === "ok" ? "bg-ink/8" : "bg-transparent text-muted ring-1 ring-hairline")}>{r.verdict === "tune" ? "✦ " : ""}{t(`verdict.${r.verdict}`)}</span>
            </li>
          ))}
        </ul>
      )}
      {swap && (
        <button type="button" onClick={() => onSwap(swap.out, swap.in)} className="mt-3 flex w-full items-center gap-3 rounded-2xl border border-dashed border-gold/60 px-3 py-2.5 text-left text-sm hover:bg-gold/8">
          <span className="h-7 w-7 shrink-0 rounded-full ring-1 ring-black/10" style={{ background: swap.in.color }} />
          <span className="min-w-0 flex-1">{t("swap", { out: gname(swap.out, locale), into: gname(swap.in, locale) })}</span>
          <span aria-hidden className="text-gold">⇄</span>
        </button>
      )}
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button type="button" disabled={!preset.length} onClick={() => onWear(preset)} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 text-[11px] tracking-[0.18em] text-bg uppercase disabled:opacity-40">
          <Icon name={ZODIAC_ICONS[sign]} className="h-4 w-4" /> {t("wear", { sign: tin(sign) })}
        </button>
        <p className="text-xs text-muted">{preset.length ? t("wearHint", { n: preset.length }) : t("wearEmpty")}</p>
      </div>
    </section>
  );
}
