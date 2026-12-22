import { getTranslations, setRequestLocale } from "next-intl/server";
import { AccountNav } from "@/components/account/AccountNav";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { redirect } from "@/i18n/navigation";
import { getSettings } from "@/lib/settings";
import { getSession } from "@/lib/supabase/server";
import type { Sign } from "@hov/astro/zodiac";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false } };

export default async function AccountLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { user, profile } = await getSession();
  if (!user) return redirect({ href: "/login?next=/account", locale });
  const t = await getTranslations("Account");
  const set = await getSettings();
  const lab = set.lab;
  const hide = [!lab.certificate && "certificates", !lab.club && "club", !set.plus.tools.sizeGuide && "size", set.features.myCalendar === false && "calendar", set.features.myYear === false && "year"].filter(Boolean) as string[];
  const ts = await getTranslations("SignsIn");
  const first = (profile?.full_name ?? user.email ?? "").split(" ")[0];
  const venus = profile?.venus_sign as Sign | null;
  return (
    <section className="mx-auto max-w-[1440px] px-6 pt-12 md:pt-20">
      <header className="flex flex-col gap-6 border-b border-hairline pb-10 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="hov-rise text-[11px] tracking-[0.32em] text-muted uppercase">{t("kicker")}</p>
          <h1 className="mt-4 font-display text-[clamp(2.6rem,6vw,5rem)] leading-[0.92] tracking-[-0.02em]">
            <span className="hov-mask"><span>{t("hello", { name: first })}</span></span>
          </h1>
        </div>
        {venus ? (
          <p className="hov-rise flex items-center gap-3 text-[11px] tracking-[0.24em] uppercase">
            <span className="flex h-10 w-10 items-center justify-center rounded-full border border-gold text-gold">
              <Icon name={ZODIAC_ICONS[venus]} className="h-5 w-5" />
            </span>
            {t("venusIn", { sign: ts(venus) })}
          </p>
        ) : null}
      </header>
      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[240px_1fr] lg:gap-16">
        <aside className="lg:sticky lg:top-[calc(var(--hov-header-h)+2rem)] lg:self-start">
          <AccountNav hide={hide} />
        </aside>
        <div className="min-w-0 pb-10">{children}</div>
      </div>
    </section>
  );
}
