import { getFormatter, setRequestLocale } from "next-intl/server";
import { CommunityManager } from "@/components/admin/CommunityManager";
import { isScopeRole } from "@/lib/team";
import { NoAccess } from "@/components/admin/NoAccess";
import { PageHead } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";
import { getSettings } from "@/lib/settings";
import { nextWeeks } from "@/lib/week-question";
import type { Category, Member, Review, Thread } from "@/lib/community";

const LEAD: Record<string, string> = {
  pl: "Salon: zgłoszenia, opinie do zatwierdzenia, pokoje forum, członkowie i wątki. Wszystko można ukryć, zamknąć, przypiąć lub usunąć.",
  en: "The Salon: reports, reviews to approve, forum rooms, members and threads. Everything can be hidden, closed, pinned or deleted.",
  it: "Il Salotto: segnalazioni, recensioni da approvare, stanze del forum, membri e discussioni. Tutto si può nascondere, chiudere, mettere in evidenza o eliminare.",
};

export default async function AdminCommunity({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ tab?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { d, allowed, supabase, role } = await getAdmin(), st = await getSettings(), { tab } = await searchParams;
  if (!allowed("community")) return <NoAccess text={d.common.noAccess} />;
  const [reports, reviews, rooms, members, threads] = await Promise.all([
    supabase.from("reports").select("*").order("created_at", { ascending: false }).limit(200),
    supabase.from("reviews").select("*").order("created_at", { ascending: false }).limit(300),
    supabase.from("forum_categories").select("*").order("sort"),
    supabase.from("community_profiles").select("*").order("created_at", { ascending: false }).limit(500),
    supabase.from("forum_threads").select("id, title, reply_count, pinned, locked, hidden, last_post_at, category_id, author_id, body, created_at, edited_at").order("last_post_at", { ascending: false }).limit(200),
  ]);
  return (
    <>
      <PageHead title={d.nav.community ?? "Salon"} lead={LEAD[locale] ?? LEAD.en} />
      <CommunityManager reports={(reports.data as never) ?? []} reviews={(reviews.data as Review[]) ?? []} rooms={(rooms.data as Category[]) ?? []} members={(members.data as Member[]) ?? []} threads={(threads.data as Thread[]) ?? []} questions={st.weekQuestions} books={st.bookClub} first={tab} ai={!isScopeRole(role)} weeks={nextWeeks(await getFormatter())} />
    </>
  );
}
