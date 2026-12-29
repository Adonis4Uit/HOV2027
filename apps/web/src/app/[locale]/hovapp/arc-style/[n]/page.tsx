import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { ArcPage } from "@/components/arcstyle/ArcHub";
import { arcOut } from "@/lib/arc-style";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";

/** The same page as /matrix/style/3, inside the HOV APP. */
export default async function AppArcStylePage({ params }: { params: Promise<{ locale: string; n: string }> }) {
  const { locale, n: x } = await params, n = /^([1-9]|1\d|2[0-2])$/.test(x) ? Number(x) : 0;
  setRequestLocale(locale);
  const s = await getSettings("app-arc-style");
  if (!n || !pageOn("/hovapp/arc-style", s.features, s.placeOff)) notFound();
  return <ArcPage first={await arcOut(n, pickLang(locale), s.style)} payment={s.payment} app />;
}
