import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

/** HOV APP: an address that does not exist, in the look of the app (it used to be a bare white page). */
export default async function AppNotFound() {
  const t = await getTranslations("NotFound");
  return (
    <div data-lost className="mx-auto flex min-h-[62svh] max-w-xl flex-col items-center justify-center py-14 text-center">
      <p className="text-[15px] text-[color:var(--app-gold)]">{t("kicker")}</p>
      <h1 className="mt-4 font-display text-[clamp(2.6rem,9vw,4.4rem)] leading-[0.95] text-balance">{t("title1")} {t("title2")}</h1>
      <p className="mt-5 max-w-md text-[17px] leading-relaxed opacity-80">{t("appLead")}</p>
      <div className="mt-9 flex flex-wrap justify-center gap-3">
        <Link href="/hovapp" className="inline-flex min-h-12 items-center rounded-full bg-[linear-gradient(135deg,var(--app-btn1),var(--app-btn2))] px-7 text-[16px] font-medium text-[#1A0410]">{t("appToday")}</Link>
        <Link href="/hovapp/more" className="inline-flex min-h-12 items-center rounded-full border border-white/25 px-7 text-[16px]">{t("appMore")}</Link>
      </div>
    </div>
  );
}
