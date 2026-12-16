"use client";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { setSimulation, useAppAccount } from "./useAppAccount";

/** While the administrator tries the app as a test profile: who, what it has, and the way back. */
export function SimBanner() {
  const t = useTranslations("HovApp.sim");
  const { sim, realPremium, account } = useAppAccount();
  if (!sim) return null;
  return (
    <div role="status" className="border-b border-sky-300/20 bg-sky-500/15 text-sky-50">
      <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-x-3 gap-y-1 px-5 py-2 text-[11px] leading-tight">
        <span className="min-w-0">
          <b className="tracking-[0.14em] uppercase">{t("title")}</b> · {sim.name} · {realPremium ? t("premium") : t("noPremium")} · {t("credits", { n: account?.credits ?? sim.credits })}
        </span>
        <span className="flex shrink-0 gap-3">
          <Link href="/hovapp/admin?tab=tests" className="underline">{t("manage")}</Link>
          <button type="button" onClick={() => setSimulation(null)} className="underline">{t("exit")}</button>
        </span>
      </div>
    </div>
  );
}
