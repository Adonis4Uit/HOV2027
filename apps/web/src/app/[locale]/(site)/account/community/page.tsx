import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ProfileEditor } from "@/components/salon/ProfileEditor";
import { SalonJoin } from "@/components/salon/SalonJoin";
import { me } from "@/lib/community";
import { sectionOn } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function CommunityAccount({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!(await sectionOn("community"))) notFound();
  const [t, { member }] = await Promise.all([getTranslations("Community"), me()]);
  return (
    <div>
      <h2 className="font-display text-3xl">{t("title")}</h2>
      <p className="mt-2 max-w-xl text-sm text-muted">{t("lead")}</p>
      <div className="mt-8">{member ? <ProfileEditor m={member} /> : <SalonJoin />}</div>
    </div>
  );
}
