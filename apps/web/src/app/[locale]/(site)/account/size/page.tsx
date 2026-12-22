import { getTranslations, setRequestLocale } from "next-intl/server";
import { MyMeasures } from "@/components/lab/LabAccount";

/** Account › My size: the same size guide as in the profile, as its own tab. */
export default async function SizePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [tmm, tfig] = await Promise.all([getTranslations("MyMeasures"), getTranslations("HovApp.figure")]);
  return (
    <div>
      <MyMeasures labels={{ title: tmm("title"), lead: tmm("lead"), size: tmm("size"), shop: tmm("shop"), reset: tmm("reset"), saved: tmm("saved"), m: tfig.raw("m") as Record<string, string> }} />
    </div>
  );
}
