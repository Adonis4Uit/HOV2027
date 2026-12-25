"use client";
import { ELEMENT_OF, SIGNS, type Sign } from "@hov/astro/zodiac";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { formatMoney, useBag } from "@/components/bag/BagProvider";
import { supabaseBrowser } from "@/lib/supabase/client";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { Matches, type ToolProducts } from "./ToolsShared";

const WHO = ["partner", "friend", "mother", "sister", "me"] as const;
/** Budgets in złoty and in euro, step by step (null: any). */
const BUDGETS = { PLN: [500, 1000, 2000, 4000, null], EUR: [120, 250, 500, 1000, null] } as const;

/** Gift finder: the recipient's birth date gives their Venus; pieces for it within a budget. */
export function GiftFinder({ data, archetypes, names }: { data: ToolProducts; archetypes: Record<string, string>; names: Record<string, string> }) {
  const t = useTranslations("Gifts");
  const [who, setWho] = useState<(typeof WHO)[number]>("partner");
  const [date, setDate] = useState("");
  const [step, setStep] = useState(2), { currency, eurRate } = useBag(), locale = useLocale(), steps = BUDGETS[currency];
  const cap = steps[step] ?? null, budget = cap == null ? null : currency === "EUR" ? Math.round(cap * eurRate) : cap; // the pieces are compared in złoty
  const [sign, setSign] = useState<Sign | null>(null);
  const [busy, setBusy] = useState(false);
  // Charts the member saved for other people (Profile › Saved charts): one tap fills the date and the Venus.
  const [saved, setSaved] = useState<{ id: string; label: string; birth_date: string; venus_sign: string | null }[]>([]);
  useEffect(() => {
    const sb = supabaseBrowser();
    void sb.auth.getUser().then(({ data }) => {
      if (!data.user) return;
      void sb.from("saved_charts").select("id, label, birth_date, venus_sign").order("created_at", { ascending: false }).limit(20).then(({ data: rows }) => setSaved((rows ?? []) as typeof saved));
    });
  }, []);

  const find = async () => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
    setBusy(true);
    const { eclipticLongitude, toZodiac } = await import("@hov/astro");
    setSign(toZodiac(eclipticLongitude("Venus", new Date(`${date}T12:00:00Z`))).sign);
    setBusy(false);
  };
  const kin = sign ? [sign, ...SIGNS.filter((s) => s !== sign && ELEMENT_OF[s] === ELEMENT_OF[sign])] : [];

  return (
    <div className="mx-auto max-w-[1440px] hov-x">
      <form onSubmit={(e) => { e.preventDefault(); void find(); }} className="mx-auto grid max-w-4xl gap-8 border border-hairline bg-surface/40 p-6 md:p-10">
        <div>
          <p className="text-[11px] tracking-[0.28em] text-muted uppercase">{t("who")}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {WHO.map((w) => (
              <button key={w} type="button" onClick={() => setWho(w)} className={cn("h-10 border px-4 text-[11px] tracking-[0.18em] uppercase transition-colors", who === w ? "border-ink bg-ink text-bg" : "border-hairline hover:border-ink")}>{t(`whoList.${w}`)}</button>
            ))}
          </div>
        </div>
        {saved.length > 0 && (
          <div>
            <p className="text-[11px] tracking-[0.28em] text-muted uppercase">{t("saved")}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {saved.map((c) => (
                <button key={c.id} type="button" onClick={() => { setDate(c.birth_date); if (c.venus_sign) setSign(c.venus_sign as Sign); }} className={cn("h-10 border px-4 text-sm transition-colors", date === c.birth_date ? "border-gold bg-gold/10" : "border-hairline hover:border-ink")}>{c.label}</button>
              ))}
            </div>
          </div>
        )}
        <div className="grid gap-8 md:grid-cols-2">
          <label className="block">
            <span className="text-[11px] tracking-[0.28em] text-muted uppercase">{t("date")}</span>
            <input type="date" required min="1900-01-01" max={new Date().toISOString().slice(0, 10)} value={date} onChange={(e) => setDate(e.target.value)} className="mt-3 h-12 w-full border-b border-ink bg-transparent text-lg focus:outline-none" />
          </label>
          <div>
            <p className="text-[11px] tracking-[0.28em] text-muted uppercase">{t("budget")}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {steps.map((b, i) => (
                <button key={i} type="button" aria-pressed={step === i} onClick={() => setStep(i)} className={cn("h-10 border px-3 font-mono text-xs transition-colors", step === i ? "border-gold bg-gold/15" : "border-hairline hover:border-ink")}>{b == null ? t("any") : `≤ ${formatMoney(b, currency, locale)}`}</button>
              ))}
            </div>
          </div>
        </div>
        <button type="submit" disabled={busy || !date} className="inline-flex h-14 items-center justify-center gap-3 bg-ink text-[11px] tracking-[0.28em] text-bg uppercase transition-colors hover:bg-plum disabled:opacity-40">{busy ? "…" : t("find")}</button>
      </form>

      {sign && (
        <div className="mt-20">
          <div key={sign} className="hov-swap mx-auto flex max-w-3xl flex-col items-center text-center">
            <SignGlyph sign={sign} variant="emblem" className="h-28 w-28" />
            <p className="mt-5 text-[11px] tracking-[0.3em] text-muted uppercase">{t("their", { who: t(`whoList.${who}`) })}</p>
            <p className="mt-3 font-display text-[clamp(2.4rem,5vw,4.2rem)] leading-none italic text-plum dark:text-gold">{names[sign]}</p>
            <p className="mt-3 text-[11px] tracking-[0.28em] uppercase">{archetypes[sign]}</p>
            <Link href={`/venus/${sign}`} className="mt-6 border-b border-gold pb-1 text-[11px] tracking-[0.22em] uppercase">{t("guide")} →</Link>
          </div>
          <div className="mt-14">
            <Matches signs={kin} max={budget} data={data} groups={{ exact: t("exact", { sign: names[sign] ?? sign }), kin: t("kin") }} />
            {!data.products.some((p) => !p.sold && p.venus.some((v) => kin.includes(v)) && (budget == null || p.price <= budget)) && (
              <p className="mx-auto max-w-xl text-center text-muted">{t("none")} <Link href="/shop" className="underline">{t("shop")}</Link></p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
