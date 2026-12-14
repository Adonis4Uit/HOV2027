import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { venusNow } from "@/lib/transit";
import { Countdown } from "./Countdown";

export async function TransitBar() {
  const t = await getTranslations("Transit");
  const s = await getTranslations("SignsIn");
  const v = venusNow();
  return (
    <div className="border-b border-hairline bg-ink text-bg">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-x-8 gap-y-1 px-6 py-2.5 text-[11px] tracking-[0.2em] uppercase">
        <span>
          ♀ {t("now", { sign: s(v.sign) })}{" "}
          <span className="font-mono tracking-normal opacity-70">
            {v.degree}°{String(v.minutes).padStart(2, "0")}′
          </span>
        </span>
        {v.nextDate && v.nextSign && (
          <Link href="/drops" className="flex items-center gap-3 whitespace-nowrap hover:opacity-70">
            {/* On phones the countdown stands alone so the bar keeps to two clean lines. */}
            <span className="sr-only opacity-70 sm:not-sr-only">{t("next", { sign: s(v.nextSign) })}</span>
            <span aria-hidden className="text-gold sm:hidden">→</span>
            <Countdown to={v.nextDate} units={{ d: "d", h: "h", m: "m", s: "s" }} />
          </Link>
        )}
      </div>
    </div>
  );
}
