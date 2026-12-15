import { getTranslations, setRequestLocale } from "next-intl/server";
import { AstroProfileForm } from "@/components/account/AstroProfileForm";
import { Panel } from "@/components/account/ui";
import { Link } from "@/i18n/navigation";
import { cityById } from "@/lib/cities";
import { getSession } from "@/lib/supabase/server";

export default async function ProfilePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { profile } = await getSession();
  const t = await getTranslations("Account.profile");
  const city = profile?.birth_city_id ? cityById(profile.birth_city_id) : null;
  return (
    <div className="space-y-6">
      <Panel title={t("title")}>
        <p className="mb-8 max-w-xl text-[15px] leading-relaxed text-muted">{t("lead")}</p>
        <AstroProfileForm
          initial={{
            date: profile?.birth_date ?? "",
            time: profile?.birth_time ? String(profile.birth_time).slice(0, 5) : "",
            city: city ? { id: city.id, name: city.name, country: city.country, region: city.region, timeZone: city.timeZone } : null,
          }}
          updatedAt={profile?.chart_updated_at ?? null}
        />
      </Panel>
      {profile?.birth_date && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {[
            ["/calculator?d=" + profile.birth_date + (profile.birth_time ? "&t=" + String(profile.birth_time).slice(0, 5) : "") + (profile.birth_city_id ? "&c=" + profile.birth_city_id : ""), "passport"],
            ["/matrix?d=" + profile.birth_date, "matrix"],
            ["/numerology?d=" + profile.birth_date, "numerology"],
          ].map(([href, key]) => (
            <Link key={key} href={href!} className="group border border-hairline p-6 transition-colors hover:border-gold">
              <p className="text-[10px] tracking-[0.24em] text-muted uppercase">{t(`links.${key}.kicker`)}</p>
              <p className="mt-3 font-display text-2xl leading-tight">{t(`links.${key}.title`)}</p>
              <p className="mt-6 text-[11px] tracking-[0.24em] uppercase transition-colors group-hover:text-gold">{t("open")} →</p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
