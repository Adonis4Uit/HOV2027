import { setRequestLocale } from "next-intl/server";
import { JournalList, type JournalRow } from "@/components/admin/JournalList";
import { NoAccess } from "@/components/admin/NoAccess";
import { btnPrimary, Empty, PageHead } from "@/components/admin/ui";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { JournalTabs } from "@/components/admin/JournalTabs";
import { ReadingPathsCard } from "@/components/admin/ReadingPathsCard";
import { VintagePlacesCard } from "@/components/admin/VintagePlacesCard";
import { getAdmin } from "@/lib/admin";
import { coverOf, tr } from "@/lib/articles";
import { getSettings } from "@/lib/settings";

export default async function AdminJournal({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { supabase, d, allowed } = await getAdmin();
  if (!allowed("journal")) return <NoAccess text={d.common.noAccess} />;
  const { data } = await supabase.from("articles").select("id, slug, category, cover, title, status, published_at").order("published_at", { ascending: false, nullsFirst: true });
  const set = await getSettings();
  const covers: Record<string, string> = {};
  for (const a of data ?? []) {
    const c = coverOf(a);
    if (c) covers[a.id] = typeof c === "string" ? c : c.src;
  }
  return (
    <>
      <PageHead title={d.journal.title} lead={d.journal.lead} action={<Link href="/admin/journal/new" className={btnPrimary}><Icon name="plus" className="h-4 w-4" /> {d.journal.newTitle}</Link>} />
      <JournalTabs parts={[
        !data?.length ? <Empty key="a">{d.common.none}</Empty> : <JournalList key="a" rows={data as JournalRow[]} covers={covers} statusLabels={d.status as Record<string, string>} />,
        <ReadingPathsCard key="b" set={set.readingPaths} posts={((data ?? []) as JournalRow[]).map((a) => ({ slug: a.slug, title: tr(a.title, locale) || a.slug, live: a.status === "published" && !!a.published_at && new Date(a.published_at) <= new Date() }))} />,
        <VintagePlacesCard key="c" set={set.vintagePlaces} />,
      ]} />
    </>
  );
}
