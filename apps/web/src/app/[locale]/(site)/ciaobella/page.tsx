import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/AuthForms";
import { AuthShell } from "@/components/auth/AuthShell";
import { getAuthPages } from "@/lib/auth-pages";
import { getSiteImages } from "@/lib/site-media";

/**
 * /ciaobella — the team entrance: a sign-in page that stays open while the site is in maintenance (MaintenanceGate
 * OPEN list). The owner sends this link to whoever must enter; who may then use the closed site is chosen in
 * Admin › Sections (default: admins; the super admin always). Not indexed.
 */
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Maintenance" });
  return { title: `${t("ciaoTitle")} · House of Venus`, robots: { index: false, follow: false } };
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Maintenance");
  return (
    <AuthShell o={await getAuthPages()} image={(await getSiteImages()).pages.auth} kicker={t("ciaoKicker")} title={t("ciaoTitle")} lead={t("ciaoLead")}>
      <Suspense>
        <LoginForm defaultNext="/" />
      </Suspense>
    </AuthShell>
  );
}
