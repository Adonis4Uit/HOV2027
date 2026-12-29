import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { WholeMatrix } from "@/components/arcstyle/WholeMatrix";
import { arcWall, programs } from "@/lib/arc-style";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";

/** /hovapp/matrix-complete (switch: Features › matrixPack): where who has bought the whole Matrix is taken. */
export default async function WholeMatrixPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-matrix-complete"), lang = pickLang(locale);
  if (!pageOn("/hovapp/matrix-complete", s.features, s.placeOff)) notFound();
  const page = <WholeMatrix wall={await arcWall(lang)} list={await programs(lang, false)} payment={s.payment} free={s.style.free} app />;
  return page;
}
