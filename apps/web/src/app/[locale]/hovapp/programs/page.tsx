import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { ProgramsPage } from "@/components/arcstyle/Programs";
import { programs } from "@/lib/arc-style";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";

/** The same page as /matrix/programs, inside the HOV APP. */
export default async function AppProgramsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-programs");
  if (!pageOn("/hovapp/programs", s.features, s.placeOff)) notFound();
  return <ProgramsPage list={await programs(pickLang(locale), false)} payment={s.payment} app />;
}
