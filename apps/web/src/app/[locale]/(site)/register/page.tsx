import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { RegisterForm } from "@/components/auth/AuthForms";
import { AuthShell } from "@/components/auth/AuthShell";
import { getAuthPages } from "@/lib/auth-pages";
import { getSiteImages } from "@/lib/site-media";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Auth.register" });
  return { title: `${t("title")} · House of Venus`, robots: { index: false } };
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Auth.register");
  return (
    <AuthShell o={await getAuthPages()} image={(await getSiteImages()).portraits.taurus!} kicker={t("kicker")} title={t("title")} lead={t("lead")}>
      <Suspense>
        <RegisterForm />
      </Suspense>
    </AuthShell>
  );
}
