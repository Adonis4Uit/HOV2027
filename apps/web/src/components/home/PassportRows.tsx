"use client";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { Link } from "@/i18n/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";

type Pos = { sign: Sign; degree: number } | null;
type Chart = { venus: Pos; ascendant: Pos; sun: Pos; moon: Pos; dominantElement?: string } | null;
const ROWS = ["venus", "ascendant", "sun", "moon", "element"] as const;

/**
 * The passport rows on the home page. Signed in with a chart: your own placements, written in one by one.
 * Otherwise a live preview: the signs keep turning like a split-flap board until you make your own.
 */
export function PassportRows({ labels, cta, ctaMine, preview }: { labels: Record<string, string>; cta: string; ctaMine: string; preview: string }) {
  const ts = useTranslations("Signs");
  const tc = useTranslations("Calculator");
  const { user } = useAuth();
  const [chart, setChart] = useState<Chart>(null);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!user) return setChart(null);
    void supabaseBrowser().from("profiles").select("chart").eq("id", user.id).maybeSingle().then(({ data }) => setChart((data?.chart as Chart) ?? null));
  }, [user]);
  useEffect(() => {
    if (chart) return;
    const id = window.setInterval(() => setTick((x) => x + 1), 1400);
    return () => window.clearInterval(id);
  }, [chart]);
  const demo = (i: number): Pos => ({ sign: SIGNS[(tick * (i + 3) + i * 5) % 12]!, degree: (tick * 7 + i * 11) % 30 });
  return (
    <div className="col-span-12 self-end md:col-span-5 md:col-start-8">
      {!chart && <p className="mb-3 flex items-center gap-2 text-[10px] tracking-[0.28em] text-[#C9A46A] uppercase"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#C9A46A]" /> {preview}</p>}
      <dl className="border-t border-bg/20">
        {ROWS.map((r, i) => {
          const pos = r === "element" ? null : chart ? chart[r] : demo(i);
          const el = r === "element" ? (chart?.dominantElement ?? ["fire", "earth", "air", "water"][tick % 4]!) : null;
          return (
            <div key={r} className="flex items-baseline justify-between border-b border-bg/20 py-4">
              <dt className="text-[11px] tracking-[0.28em] uppercase opacity-60">{labels[r]}</dt>
              <dd key={`${tick}-${!!chart}`} className={`flex items-center gap-2 font-mono text-sm ${chart ? "" : "opacity-60"} animate-[hov-swap-in_0.6s_both]`} style={{ animationDelay: `${i * 80}ms` }}>
                {el ? (
                  <span className="font-display text-lg">{tc(`elements.${el}`)}</span>
                ) : pos ? (
                  <>
                    <SignGlyph sign={pos.sign} className="h-4 w-4 text-[#C9A46A]" />
                    <span className="font-display text-lg">{ts(pos.sign)}</span>
                    <span className="opacity-60">{Math.floor(pos.degree)}°</span>
                  </>
                ) : (
                  <span className="opacity-40">—</span>
                )}
              </dd>
            </div>
          );
        })}
      </dl>
      <Link href="/calculator" className="mt-6 inline-flex min-h-11 max-w-full items-center gap-3 border border-bg/40 px-5 py-2.5 text-center text-[11px] leading-snug tracking-[0.2em] text-balance uppercase sm:tracking-[0.24em] transition-colors hover:bg-bg hover:text-ink">
        {chart ? ctaMine : cta} →
      </Link>
    </div>
  );
}
