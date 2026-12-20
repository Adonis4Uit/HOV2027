import { setRequestLocale } from "next-intl/server";
import { FilesOverview } from "@/components/admin/FilesOverview";
import { NoAccess } from "@/components/admin/NoAccess";
import { PageHead } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";

const TITLE = { pl: "Przegląd miejsca", en: "Space overview", it: "Panoramica dello spazio" } as const;

/** Admin › File manager › Space overview, on its own page (opened in a new tab from the File manager). */
export default async function AdminFilesOverview({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { d, allowed, role } = await getAdmin();
  if (!allowed("files") || role !== "admin") return <NoAccess text={d.common.noAccess} />;
  return (
    <>
      <PageHead title={TITLE[(locale in TITLE ? locale : "en") as keyof typeof TITLE]} />
      <FilesOverview />
    </>
  );
}
