import { eclipticLongitude } from "@hov/astro";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { getFormatter, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { signNames } from "@/lib/i18n-helpers";
import { pathAhead } from "@/lib/planets";
import { PALETTES } from "@/lib/style";

const ZG: Record<Sign, string> = { aries: "♈", taurus: "♉", gemini: "♊", cancer: "♋", leo: "♌", virgo: "♍", libra: "♎", scorpio: "♏", sagittarius: "♐", capricorn: "♑", aquarius: "♒", pisces: "♓" };
const C = 200, R = 180, r = 112;
const pt = (rad: number, deg: number) => { const a = ((deg - 90) * Math.PI) / 180; return [C + rad * Math.cos(a), C + rad * Math.sin(a)] as const; };

/** The wheel of the astrological seasons: twelve arcs in each sign's colours, the Sun where it is today, the dates of each season. */
export async function SeasonWheel() {
  const [t, { signs }, fmt] = await Promise.all([getTranslations("Seasons"), signNames(), getFormatter()]);
  const now = new Date();
  const sunLon = eclipticLongitude("Sun", now);
  const cur = SIGNS[Math.floor(sunLon / 30)]!;
  // The start of each season from the last Aries ingress, a year ahead.
  const from = new Date(now.getTime() - 366 * 864e5);
  const path = pathAhead("sun", from, 740);
  const startOf = (s: Sign) => { const xs = path.filter((x) => x.sign === s && Date.parse(x.date) <= now.getTime() + 330 * 864e5); return xs.find((x) => Date.parse(x.date) > now.getTime() - 31 * 864e5) ?? xs[xs.length - 1]; };
  const day = (iso: string) => fmt.dateTime(new Date(iso), { day: "numeric", month: "short" });
  // The wheel turns so that the Sun of today sits at the top.
  const turn = -sunLon;
  return (
    <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,480px)_1fr]">
      <div className="relative mx-auto w-full max-w-[480px]">
        <svg viewBox="0 0 400 400" className="h-auto w-full" role="img" aria-label={t("title")}>
          <g style={{ transform: `rotate(${turn}deg)`, transformOrigin: "200px 200px" }}>
            {SIGNS.map((s, i) => {
              const a0 = i * 30, a1 = a0 + 30;
              const [x0, y0] = pt(R, a0), [x1, y1] = pt(R, a1), [x2, y2] = pt(r, a1), [x3, y3] = pt(r, a0);
              const [lx, ly] = pt((R + r) / 2, a0 + 15);
              return (
                <Link key={s} href={`/horoscope/${s}`} aria-label={signs[s]}>
                  <path d={`M${x0},${y0} A${R},${R} 0 0 1 ${x1},${y1} L${x2},${y2} A${r},${r} 0 0 0 ${x3},${y3} Z`} fill={PALETTES[s][1]} fillOpacity={s === cur ? 0.95 : 0.55} stroke="#0C0B0D" strokeWidth="1.5" className="transition-[fill-opacity] hover:fill-opacity-90" />
                  <text x={lx} y={ly} dy="0.35em" textAnchor="middle" fontSize="18" fill="#F3ECE0" style={{ transform: `rotate(${-turn}deg)`, transformOrigin: `${lx}px ${ly}px` }}>{ZG[s]}{"\uFE0E"}</text>
                </Link>
              );
            })}
          </g>
          <circle cx={C} cy={C} r={r - 8} fill="#0C0B0D" />
          <circle cx={C} cy={C - R - 2} r="9" fill="#E8B547" className="animate-pulse" />
          <text x={C} y={C - 14} textAnchor="middle" fontSize="11" fill="#C6A15B" letterSpacing="3">{t("now").toUpperCase()}</text>
          <text x={C} y={C + 14} textAnchor="middle" fontSize="26" fill="#F3ECE0" className="font-display">{signs[cur]}</text>
          <text x={C} y={C + 36} textAnchor="middle" fontSize="11" fill="#F3ECE0" fillOpacity=".6">{Math.floor(sunLon % 30)}°</text>
        </svg>
      </div>
      <div>
        <p className="text-[11px] tracking-[0.3em] text-muted uppercase">{t("kicker")}</p>
        <h2 className="mt-4 font-display text-[clamp(2.2rem,4.5vw,4rem)] leading-[0.95]" data-reveal="mask">{t("title")}</h2>
        <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-muted">{t("lead", { sign: signs[cur] })}</p>
        <ul className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {SIGNS.map((s) => {
            const st = startOf(s);
            return (
              <li key={s}>
                <Link href={`/horoscope/${s}`} className={`flex min-h-12 items-center gap-2 rounded-xl border px-3 py-2 text-[12px] transition hover:border-gold ${s === cur ? "border-gold bg-gold/10" : "border-hairline"}`}>
                  <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: PALETTES[s][1] }} />
                  <span className="min-w-0"><span className="block truncate">{signs[s]}</span>{st && <span className="block font-mono text-[11px] text-muted">{day(st.date)}</span>}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
