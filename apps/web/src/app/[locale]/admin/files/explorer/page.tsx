import { setRequestLocale } from "next-intl/server";
import { FileExplorer } from "@/components/admin/FileExplorer";
import { NoAccess } from "@/components/admin/NoAccess";
import { getAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";

/** Admin › File manager › Advanced: the full-screen file manager (administrators). */
export default async function AdminFilesExplorer({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { d, allowed, role } = await getAdmin();
  if (!allowed("files") || role !== "admin") return <NoAccess text={d.common.noAccess} />;
  return <FileExplorer />;
}
