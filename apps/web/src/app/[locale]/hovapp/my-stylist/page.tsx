import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { MyConsult } from "@/components/arcstyle/MyConsult";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

/** The same page as /account/style-consult, inside the HOV APP. */
export default async function AppMyConsult({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-my-stylist");
  if (!pageOn("/hovapp/my-stylist", s.features, s.placeOff)) notFound();
  return <MyConsult max={s.style.photos} app />;
}
