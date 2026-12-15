import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Inbox } from "@/components/salon/Inbox";
import { SalonJoin } from "@/components/salon/SalonJoin";
import { me, type AuthorCard } from "@/lib/community";
import { sectionOn } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function Messages({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ to?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!(await sectionOn("community"))) notFound();
  const [{ to }, t, { sb, user, member }] = await Promise.all([searchParams, getTranslations("Community"), me()]);
  let target: AuthorCard | null = null;
  if (to) {
    const { data } = await sb.from("community_profiles").select("id, handle, display_name, avatar_url, venus_sign").eq("handle", to.toLowerCase()).maybeSingle();
    target = (data as AuthorCard | null) ?? null;
  }
  return (
    <div>
      <h2 className="font-display text-3xl">{t("messages")}</h2>
      <div className="mt-8">
        {user && member ? <Inbox me={user.id} initialTo={target && target.id !== user.id ? target : null} /> : (
          <div><p className="mb-4 text-muted">{t("needPage")}</p><SalonJoin /></div>
        )}
      </div>
    </div>
  );
}
