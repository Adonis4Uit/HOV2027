import { getTranslations, setRequestLocale } from "next-intl/server";
import { AspectExplorer } from "@/components/aspects/AspectExplorer";

/** HOV app › the aspects between planets, and whether you have them. */
export default async function AppAspects({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Aspects");
  return (
    <div>
      <header className="mb-7 text-center">
        <h1 className="font-display text-[clamp(2.2rem,8vw,3.4rem)] leading-[0.95]">{t("title")}</h1>
        <p className="mx-auto mt-4 max-w-md text-[15px] leading-relaxed opacity-70">{t("lead")}</p>
      </header>
      <AspectExplorer app />
    </div>
  );
}
