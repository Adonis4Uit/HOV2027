import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { MyStyle } from "@/components/mine/MyStyle";
import { getSettings } from "@/lib/settings";
import { styleSigns } from "@/lib/style-page";

/** C31: my style on one page. */
export default async function StylePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if ((await getSettings("acc-style")).features.myStylePage === false) notFound();
  return <MyStyle signs={await styleSigns(locale)} />;
}
