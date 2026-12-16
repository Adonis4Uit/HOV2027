import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { ArticleEditor } from "@/components/admin/ArticleEditor";
import { NoAccess } from "@/components/admin/NoAccess";
import { PageHead } from "@/components/admin/ui";
import { Link } from "@/i18n/navigation";
import { getAdmin } from "@/lib/admin";
import { tr } from "@/lib/articles";

export default async function EditArticle({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const { supabase, d, allowed, lang } = await getAdmin();
  if (!allowed("journal")) return <NoAccess text={d.common.noAccess} />;
  const { data: a } = await supabase.from("articles").select("*").eq("id", id).maybeSingle();
  if (!a) notFound();
  return (
    <>
      <Link href="/admin/journal" className="mb-5 inline-flex h-11 items-center gap-2 rounded-full border border-black/10 px-4 text-sm text-black/70 hover:bg-black/[0.04] hover:text-black dark:border-white/15 dark:text-white/70 dark:hover:bg-white/5"><span aria-hidden className="text-base">←</span> {d.journal.title}</Link>
      <PageHead title={tr(a.title, lang) || d.journal.editTitle} lead={d.journal.editTitle} />
      <ArticleEditor d={d} initial={{ id: a.id, slug: a.slug, category: a.category, cover: a.cover ?? "", author: a.author ?? "House of Venus", title: a.title ?? {}, excerpt: a.excerpt ?? {}, body: a.body ?? {}, status: a.status, published_at: a.published_at ?? null }} />
    </>
  );
}
