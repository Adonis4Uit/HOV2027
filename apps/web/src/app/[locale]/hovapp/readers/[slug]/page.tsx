import { setRequestLocale } from "next-intl/server";
import { ReaderPage } from "@/components/team/ReaderPage";

export const dynamic = "force-dynamic";
export default async function AppReader({ params }: { params: Promise<{ locale: string; slug: string }> }) { const { locale, slug } = await params; setRequestLocale(locale); return <ReaderPage slug={slug} app />; }
