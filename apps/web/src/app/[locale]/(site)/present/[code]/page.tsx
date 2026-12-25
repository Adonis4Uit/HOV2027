import type { Metadata } from "next";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { type PresentData, PresentOpen } from "@/components/mine/PresentOpen";
import { getSession } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "PointGift" });
  return { title: `${t("metaTitle")} · House of Venus`, description: t("p.what"), robots: { index: false } };
}

/** B34: the private link of a present of Venus Points. It works also when giving new ones is switched off. */
export default async function PresentPage({ params }: { params: Promise<{ locale: string; code: string }> }) {
  const { locale, code } = await params;
  setRequestLocale(locale);
  const { supabase } = await getSession(), t = await getTranslations("PointGift"), fmt = await getFormatter(), c = decodeURIComponent(code).toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 20);
  const { data } = await supabase.rpc("point_gift_peek" as never, { p_code: c } as never);
  const g = data as (PresentData & { until: string }) | null;
  return (
    <section className="mx-auto max-w-[1100px] hov-x pt-6 pb-16 md:pt-10">
      <div className="relative overflow-hidden rounded-[30px] bg-[radial-gradient(110%_80%_at_50%_0%,#4b1838_0%,#160d14_62%)] px-5 py-14 text-[#F3E9DD] sm:px-10 md:py-20">
        {g?.amount ? <PresentOpen code={c} g={g} until={fmt.dateTime(new Date(g.until), { day: "numeric", month: "long" })} /> : <p className="mx-auto max-w-xl text-center font-display text-[clamp(1.8rem,5vw,2.6rem)] leading-tight">{t("p.miss")}</p>}
      </div>
    </section>
  );
}
