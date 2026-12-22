import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { ProfileEditor } from "@/components/salon/ProfileEditor";
import { SalonJoin } from "@/components/salon/SalonJoin";
import { me } from "@/lib/community";
import { sectionOn } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function CommunityAccount({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!(await sectionOn("community"))) notFound();
  const { member } = await me();
  return (
    <div>
      <div>{member ? <ProfileEditor m={member} /> : <SalonJoin />}</div>
    </div>
  );
}
