"use client";
import { useTranslations } from "next-intl";
import { ELEMENT_OF, type Sign } from "@hov/astro/zodiac";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { PALETTES } from "@/lib/style";
import { harmony } from "./VenusCompat";

const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
const hex = (c: number[]) => "#" + c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
/** The colour the two palettes almost share: the closest pair, met halfway. */
export function bridgeColour(a: Sign, b: Sign): string {
  let best = ["#6E1F2B", "#6E1F2B"], d = Infinity;
  for (const x of PALETTES[a]) for (const y of PALETTES[b]) {
    const p = rgb(x), q = rgb(y), dist = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2;
    if (dist < d) { d = dist; best = [x, y]; }
  }
  const p = rgb(best[0]!), q = rgb(best[1]!);
  return hex(p.map((v, i) => (v + q[i]!) / 2));
}

/**
 * Synastry of style: two Venus signs, two evening looks that answer each other, the colour that ties them and the
 * plan for the night. Used on /date-night and (opened with credits) under the compatibility of the app.
 */
export function DateNight({ a, b, signs, shop = true }: { a: Sign; b: Sign; signs: Record<string, string>; shop?: boolean }) {
  const t = useTranslations("DateNight");
  const ts = useTranslations("Style");
  const h = harmony(a, b);
  const bridge = bridgeColour(a, b);
  const look = (s: Sign, who: "one" | "two") => (
    <article className="relative overflow-hidden rounded-3xl border border-hairline bg-surface/50 p-6">
      <span aria-hidden className="absolute -top-10 -right-10 h-36 w-36 rounded-full opacity-40 blur-2xl" style={{ background: PALETTES[s][1] }} />
      <p className="relative flex items-center gap-2 text-[10px] tracking-[0.26em] text-gold uppercase"><Icon name={ZODIAC_ICONS[s]} className="h-4 w-4" /> {t(who)} · {signs[s]}</p>
      <h3 className="relative mt-3 font-display text-3xl leading-tight">{ts(`${s}.signature`)}</h3>
      <p className="relative mt-2 text-sm leading-relaxed text-muted">{t(`evening.${ELEMENT_OF[s]}`)}</p>
      <dl className="relative mt-5 space-y-3 text-sm">
        <div><dt className="text-[10px] tracking-[0.22em] text-muted uppercase">{t("fabrics")}</dt><dd className="mt-1">{ts(`${s}.fabrics`)}</dd></div>
        <div>
          <dt className="text-[10px] tracking-[0.22em] text-muted uppercase">{t("colours")}</dt>
          <dd className="mt-2 flex items-center gap-2">
            {PALETTES[s].slice(0, 3).map((c) => <span key={c} className="h-8 w-8 rounded-full ring-1 ring-hairline" style={{ background: c }} />)}
            <span className="text-muted">+</span>
            <span className="h-8 w-8 rounded-full ring-2 ring-gold" style={{ background: bridge }} title={t("bridge")} />
          </dd>
        </div>
      </dl>
      {shop && <Link href={`/shop?venus=${s}`} className="relative mt-5 inline-flex h-10 items-center gap-2 border-b border-current text-[10px] tracking-[0.22em] uppercase hover:text-gold">{t("pieces", { sign: signs[s]! })} <Icon name="arrow" className="h-3.5 w-3.5" /></Link>}
    </article>
  );
  return (
    <div key={`${a}-${b}`} className="animate-[hov-fade-in_.6s_both]">
      <p className="text-[10px] tracking-[0.3em] text-gold uppercase">{t("kicker")}</p>
      <h2 className="mt-2 font-display text-[clamp(2rem,4vw,3.2rem)] leading-[0.98]">{t("title", { a: signs[a]!, b: signs[b]! })}</h2>
      <div className="mt-7 grid gap-4 md:grid-cols-2">
        {look(a, "one")}
        {look(b, "two")}
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-[auto_1fr_1fr_1fr]">
        <div className="flex items-center gap-4 rounded-3xl border border-gold/50 p-5">
          <span className="h-14 w-14 shrink-0 rounded-full ring-2 ring-gold ring-offset-2 ring-offset-bg" style={{ background: bridge }} />
          <div>
            <p className="text-[10px] tracking-[0.22em] text-gold uppercase">{t("bridge")}</p>
            <p className="font-mono text-sm uppercase">{bridge}</p>
            <p className="mt-1 max-w-[14rem] text-xs leading-relaxed text-muted">{t("bridgeText")}</p>
          </div>
        </div>
        {(["place", "rule", "avoid"] as const).map((k) => (
          <div key={k} className="rounded-3xl border border-hairline p-5">
            <p className="text-[10px] tracking-[0.22em] text-muted uppercase">{t(k)}</p>
            <p className="mt-2 text-sm leading-relaxed">{t(`plan.${h.kind}.${k}`)}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
