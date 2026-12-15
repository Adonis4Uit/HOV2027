import { setRequestLocale } from "next-intl/server";
import { ArticleEditor } from "@/components/admin/ArticleEditor";
import { NoAccess } from "@/components/admin/NoAccess";
import { PageHead } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";

export default async function NewArticle({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { d, allowed } = await getAdmin();
  if (!allowed("journal")) return <NoAccess text={d.common.noAccess} />;
  return (
    <>
      <PageHead title={d.journal.newTitle} />
      <ArticleEditor d={d} initial={{ category: "Style", cover: "", author: "House of Venus", title: {}, excerpt: {}, body: {}, status: "draft", published_at: null }} />
    </>
  );
}
