"use client";
import { couplePro } from "@/lib/matrix-pro";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useBirth } from "@/components/auth/useBirth";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { arcana, destinyMatrix } from "@/lib/numerology";
import { pickLang } from "@/lib/tarot";
import { ArcanumCard } from "./ArcanumCard";
import { useOracle } from "./OracleProvider";
import { PointText, useArcName, useSide } from "./Side";

/**
 * Two birth dates, one shared wardrobe: each person's core arcanum and the arcanum of the pair
 * (core + core, and love + love), with the style key of what they build together.
 */
export function MatrixCompat() {
  const t = useTranslations("MatrixCompat");
  const name = useArcName(), { side } = useSide(), { arcanum } = useOracle();
  const lang = pickLang(useLocale());
  const birth = useBirth();
  const [a, setA] = useState("");
  useEffect(() => {
    if (birth.ready && birth.date && !a) setA(birth.date);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [birth.ready, birth.date]);
  const [b, setB] = useState("");
  const [shown, setShown] = useState<[string, string] | null>(null);
  const ok = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d);
  const res = shown ? (() => {
    const ma = destinyMatrix(shown[0]);
    const mb = destinyMatrix(shown[1]);
    // The couple's line is built from the couple's own pillars, as in Matrix Pro.
    const couple = couplePro(shown[0], shown[1]);
    return { ma, mb, pair: arcana(ma.core + mb.core), love: couple.love, money: couple.money };
  })() : null;
  return (
    <div className="relative overflow-hidden border border-hairline">
      <div aria-hidden className="pointer-events-none absolute -top-32 -right-32 h-96 w-96 rounded-full bg-[radial-gradient(circle,rgba(201,164,106,.18),transparent_65%)]" />
      <div className="relative grid gap-10 p-6 md:p-12 lg:grid-cols-[380px_1fr]">
        <form
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (ok(a) && ok(b)) setShown([a, b]);
          }}
        >
          <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{t("kicker")}</p>
          <h2 className="font-display text-[clamp(2rem,4vw,3.4rem)] leading-[0.95]">{t(side === "couture" ? "titleWear" : "title")}</h2>
          <p className="text-[15px] leading-relaxed text-muted">{t(side === "couture" ? "leadWear" : "lead")}</p>
          {[
            [a, setA, t("you")],
            [b, setB, t("them")],
          ].map(([v, set, label], i) => (
            <label key={i} className="block">
              <span className="mb-1.5 block text-[11px] tracking-[0.19em] text-muted uppercase">{label as string}</span>
              <input type="date" value={v as string} onChange={(e) => (set as (s: string) => void)(e.target.value)} max="2030-12-31" min="1900-01-01" className="h-12 w-full border-b border-hairline bg-transparent text-lg focus:border-gold focus:outline-none" />
            </label>
          ))}
          <button type="submit" disabled={!ok(a) || !ok(b)} className="inline-flex h-12 items-center gap-3 bg-ink px-7 text-[11px] tracking-[0.24em] text-bg uppercase transition-colors hover:bg-plum disabled:opacity-40">
            <Icon name="heart" className="h-4 w-4" /> {t("cta")}
          </button>
        </form>

        {res ? (
          <div key={shown!.join()} className="animate-[hov-fade_.6s_both]">
            <div className="grid grid-cols-3 items-end gap-3 sm:gap-6">
              {[
                [res.ma.core, t("you")],
                [res.pair, t("pair")],
                [res.mb.core, t("them")],
              ].map(([n, label], i) => (
                <div key={i} className={i === 1 ? "relative z-10 -translate-y-4 scale-110" : "opacity-90"} style={{ animation: `hov-deal .8s ${i * 140}ms both` }}>
                  <p className={`mb-2 text-center text-[11px] tracking-[0.19em] uppercase ${i === 1 ? "text-gold" : "text-muted"}`}>{label as string}</p>
                  <ArcanumCard a={arcanum(n as number)} lang={lang} sizes="220px" />
                </div>
              ))}
            </div>
            <div className="mt-10 grid gap-6 sm:grid-cols-3">
              {[
                ["pair", res.pair],
                ["love", res.love],
                ["money", res.money],
              ].map(([k, n]) => {
                const c = arcanum(n as number);
                return (
                  <div key={k as string} className="border-t border-hairline pt-4">
                    <p className="text-[11px] tracking-[0.19em] text-gold uppercase">{t(`${k}Line` as "pairLine")} · {c.numeral}</p>
                    <p className="mt-1 font-display text-xl">{name(c.n)}</p>
                    <PointText n={c.n} k={k === "pair" ? "pair" : (k as "love" | "money")} short className="mt-2" />
                  </div>
                );
              })}
            </div>
            <Link href="/readings?kind=matrix#reading-matrix" className="mt-8 inline-flex items-center gap-2 border-b border-gold pb-1 text-[11px] tracking-[0.24em] uppercase">{t("more")} →</Link>
          </div>
        ) : (
          <div className="flex items-center justify-center gap-4">
            {[6, 17, 21].map((n, i) => (
              <div key={n} className="w-[30%] max-w-[160px] drop-shadow-[0_24px_30px_rgba(0,0,0,.25)] hover:z-10" style={{ ["--r" as string]: `${(i - 1) * 8}deg`, marginTop: i === 1 ? -28 : 0, animation: `hov-float ${6 + i}s ease-in-out ${i * 0.4}s infinite` }}>
                <ArcanumCard a={arcanum(n)} lang={lang} sizes="160px" />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
