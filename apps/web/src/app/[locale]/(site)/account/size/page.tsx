import { getTranslations, setRequestLocale } from "next-intl/server";
import { MyMeasures } from "@/components/lab/LabAccount";

/** Account › My size: the same size guide as in the profile, as its own tab. */
export default async function SizePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [tmm, tfig] = await Promise.all([getTranslations("MyMeasures"), getTranslations("HovApp.figure")]);
  return (
    <div>
      <p className="text-[11px] tracking-[0.32em] text-muted uppercase">{tmm("kicker")}</p>
      <h1 className="mt-3 mb-8 font-display text-[clamp(2rem,4.5vw,3.2rem)] leading-none">{tmm("title")}</h1>
      <MyMeasures labels={{ title: tmm("title"), lead: tmm("lead"), size: tmm("size"), shop: tmm("shop"), reset: tmm("reset"), saved: tmm("saved"), m: tfig.raw("m") as Record<string, string> }} />
    </div>
  );
}
