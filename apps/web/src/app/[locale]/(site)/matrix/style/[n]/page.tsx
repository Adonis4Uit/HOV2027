import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArcPage } from "@/components/arcstyle/ArcHub";
import { arcOut } from "@/lib/arc-style";
import { NextPages } from "@/components/ui/NextPages";
import { pageMeta } from "@/lib/page-meta";
import { pageOn } from "@/lib/places";
import { getSettings, sectionOn } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";

const num = (n: string) => (/^([1-9]|1\d|2[0-2])$/.test(n) ? Number(n) : 0);
export async function generateMetadata({ params }: { params: Promise<{ locale: string; n: string }> }): Promise<Metadata> {
  const { locale, n: x } = await params, n = num(x), t = await getTranslations({ locale, namespace: "ArcStyle" });
  if (!n) return {};
  const s = await getSettings("matrix"), d = await arcOut(n, pickLang(locale), s.style);
  return pageMeta(`${t("metaOne", { n, name: d.name })} · House of Venus`, `${d.words}. ${d.line}`, locale);
}

/** /matrix/style/3: the style of one arcanum (switch: Features › arcStyle). Here only what is free; who has the pack gets the rest in the browser. */
export default async function ArcStylePage({ params }: { params: Promise<{ locale: string; n: string }> }) {
  const { locale, n: x } = await params, n = num(x);
  setRequestLocale(locale);
  const s = await getSettings("matrix-style");
  if (!n || !pageOn("/matrix/style", s.features, s.placeOff) || !(await sectionOn("matrix"))) notFound();
  return (
    <>
      <div className="mx-auto max-w-[1200px] hov-x pt-6 md:pt-10"><ArcPage first={await arcOut(n, pickLang(locale), s.style)} payment={s.payment} /></div>
      <NextPages page="quiz" here={`/matrix/style/${n}`} />
    </>
  );
}
