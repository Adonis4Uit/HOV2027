import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CheckoutForm } from "@/components/checkout/CheckoutForm";
import { Link } from "@/i18n/navigation";
import { getSettings } from "@/lib/settings";
import { getSession } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Checkout" });
  return { title: `${t("title")} · House of Venus`, robots: { index: false } };
}

export default async function CheckoutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Checkout");
  const [settings, { user, profile }] = await Promise.all([getSettings(), getSession()]);
  return (
    <section className="mx-auto max-w-[1200px] px-6 pt-12 md:pt-20">
      <p className="hov-rise text-[11px] tracking-[0.32em] text-muted uppercase">{t("kicker")}</p>
      <h1 className="mt-4 font-display text-[clamp(2.6rem,6vw,5rem)] leading-[0.92] tracking-[-0.02em]">
        <span className="hov-mask"><span>{t("title")}</span></span>
      </h1>
      {!settings.shopEnabled ? (
        <p className="mt-10 font-display text-2xl italic">{t("closed")}</p>
      ) : !user ? (
        <div className="mt-12 max-w-xl border border-hairline p-8">
          <p className="font-display text-2xl leading-snug italic">{t("signInFirst")}</p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link href="/login?next=/checkout" className="inline-flex h-12 items-center bg-ink px-8 text-[11px] tracking-[0.24em] text-bg uppercase hover:bg-plum">{t("signIn")}</Link>
            <Link href="/register?next=/checkout" className="inline-flex h-12 items-center border border-ink px-8 text-[11px] tracking-[0.24em] uppercase hover:bg-ink hover:text-bg">{t("register")}</Link>
          </div>
        </div>
      ) : (
        <CheckoutForm
          gift={settings.features.giftDate ? { min: settings.extras.giftMinDays, max: settings.extras.giftMaxDays } : null}
          shipping={settings.shipping}
          payment={settings.payment}
          initial={{ name: profile?.full_name ?? "", phone: profile?.phone ?? "", ...((profile?.address as Record<string, string>) ?? {}) }}
        />
      )}
    </section>
  );
}
