import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/Button";
import { Placeholder } from "@/components/ui/Placeholder";
import { venusNow } from "@/lib/transit";
import { Countdown } from "./Countdown";

export async function DropFeature() {
  const t = await getTranslations("Home.drop");
  const s = await getTranslations("Signs");
  const v = venusNow();
  if (!v.nextSign || !v.nextDate) return null;
  const date = new Date(v.nextDate);
  return (
    <section className="mt-32 bg-plum text-[#F4EFE6]">
      <div className="mx-auto grid max-w-[1440px] gap-x-6 md:grid-cols-12">
        <Placeholder tone="gold" className="aspect-[4/5] md:col-span-6 md:aspect-auto md:min-h-[720px]" label="Capsule · Higgsfield" />
        <div className="flex flex-col justify-between gap-16 px-6 py-16 md:col-span-5 md:col-start-8 md:px-0 md:py-20">
          <p className="text-[11px] tracking-[0.32em] uppercase opacity-70">{t("kicker")}</p>
          <div>
            <h2 className="hov-reveal font-display text-[clamp(3rem,6vw,6rem)] leading-[0.92] tracking-[-0.02em]">
              {t("title", { sign: s(v.nextSign) })}
            </h2>
            <p className="mt-8 max-w-sm text-[15px] leading-relaxed opacity-80">{t("lead", { sign: s(v.nextSign) })}</p>
          </div>
          <div className="border-t border-[#F4EFE6]/25 pt-6">
            <p className="text-[11px] tracking-[0.28em] uppercase opacity-60">
              {t("opens")} · {date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "Europe/Warsaw" })}
            </p>
            <p className="mt-3 text-3xl md:text-4xl">
              <Countdown to={v.nextDate} units={{ d: "d", h: "h", m: "m", s: "s" }} />
            </p>
            <Button href="/drops" variant="outline" className="mt-10 border-[#F4EFE6] hover:bg-[#F4EFE6] hover:text-plum">
              {t("cta")}
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
