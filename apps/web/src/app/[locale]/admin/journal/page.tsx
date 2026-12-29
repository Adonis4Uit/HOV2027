import { EditorQuestions } from "@/components/admin/EditorQuestions";
import { IdeasStore } from "@/components/admin/IdeasStore";
import { setRequestLocale } from "next-intl/server";
import { JournalList, type JournalRow } from "@/components/admin/JournalList";
import { NoAccess } from "@/components/admin/NoAccess";
import { btnPrimary, Empty, PageHead } from "@/components/admin/ui";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { AskedTopics } from "@/components/admin/AskedTopics";
import { JournalTabs } from "@/components/admin/JournalTabs";
import { JournalWeekCard } from "@/components/admin/JournalWeekCard";
import { ReaderLettersCard } from "@/components/admin/ReaderLettersCard";
import { ReadingPathsCard } from "@/components/admin/ReadingPathsCard";
import { VintagePlacesCard } from "@/components/admin/VintagePlacesCard";
import { getAdmin } from "@/lib/admin";
import { isScopeRole } from "@/lib/team";
import { coverOf, tr } from "@/lib/articles";
import { getSettings } from "@/lib/settings";
import { houseViews, wordViews } from "@/lib/why-view";

export default async function AdminJournal({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { supabase, d, allowed, role } = await getAdmin();
  if (!allowed("journal")) return <NoAccess text={d.common.noAccess} />;
  const { data } = await supabase.from("articles").select("id, slug, category, cover, title, status, published_at").order("published_at", { ascending: false, nullsFirst: true });
  const set = await getSettings();
  const [words, houses] = await Promise.all([wordViews(locale), houseViews(locale)]);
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
        <JournalWeekCard key="d" set={set.journalWeek} words={words.map((x) => [x.k, x.w] as const)} houses={houses.map((x) => [x.k, x.t] as const)} off={[set.features.wordWhy === false, set.features.houseStories === false]} />,
        <ReaderLettersCard key="e" on={set.features.readerLetters !== false} ai={!isScopeRole(role)} />,
        <AskedTopics key="f" ai={!isScopeRole(role)} />,
        set.features.ideasStore !== false ? <IdeasStore key="g" ai={!isScopeRole(role)} /> : null,
        set.features.askEditors !== false ? <EditorQuestions key="h" ai={!isScopeRole(role)} /> : null,
      ]} />
    </>
  );
}
