import { setRequestLocale } from "next-intl/server";
import { MoreHub } from "@/components/hovapp/extras/MoreHub";

export default async function AppMore({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);
  return <MoreHub />;
}
