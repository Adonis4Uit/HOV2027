import type { Sign } from "@hov/astro/zodiac";
import { getTranslations } from "next-intl/server";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { Link } from "@/i18n/navigation";
import { getSettings } from "@/lib/settings";
import { venusNow } from "@/lib/transit";
import { Countdown } from "./Countdown";

/** The live Venus strip. Phones get a single compact line: sign on the left, next sign glyph and timer on the right. */
export async function TransitBar() {
  const t = await getTranslations("Transit");
  const s = await getTranslations("SignsIn");
  const n = await getTranslations("Signs");
  const v = venusNow();
  const shopOn = (await getSettings()).shopEnabled;
  const units = { d: "d", h: "h", m: "m", s: "s" };
  return (
    <div className="border-b border-hairline bg-ink text-bg">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 py-2 text-[9px] tracking-[0.14em] uppercase sm:gap-8 sm:px-6 sm:py-2.5 sm:text-[11px] sm:tracking-[0.2em]">
        <Link href={`/venus/${v.sign}`} className="flex min-w-0 items-center gap-1.5 hover:opacity-70">
          <span aria-hidden className="text-gold">♀</span>
          <span className="truncate">{t("now", { sign: s(v.sign) })}</span>
          <span className="shrink-0 font-mono tracking-normal opacity-60">
            {v.degree}°{String(v.minutes).padStart(2, "0")}′
          </span>
        </Link>
        {v.nextDate && v.nextSign && (
          <Link href={shopOn ? "/drops" : `/venus/${v.nextSign}`} className="flex shrink-0 items-center gap-2 whitespace-nowrap hover:opacity-70" title={t("next", { sign: s(v.nextSign) })}>
            <span className="hidden opacity-70 md:inline">{t("next", { sign: s(v.nextSign) })}</span>
            <span className="flex items-center gap-1 text-gold md:hidden">
              <span aria-hidden>→</span>
              <SignGlyph sign={v.nextSign as Sign} className="h-3 w-3" title={n(v.nextSign)} />
            </span>
            <Countdown to={v.nextDate} units={units} compact className="font-mono tracking-normal tabular-nums md:hidden" />
            <Countdown to={v.nextDate} units={units} className="hidden font-mono tabular-nums md:inline" />
          </Link>
        )}
      </div>
    </div>
  );
}
