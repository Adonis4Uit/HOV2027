import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Trash } from "@/components/mine/Trash";
import { getSettings } from "@/lib/settings";

/** Idea B31 of N50. */
export default async function TrashPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if ((await getSettings("acc-trash")).features.memberTrash === false) notFound();
  return <Trash />;
}
