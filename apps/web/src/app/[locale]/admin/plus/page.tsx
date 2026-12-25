import { setRequestLocale } from "next-intl/server";
import { NoAccess } from "@/components/admin/NoAccess";
import { PageHead } from "@/components/admin/ui";
import { VenusPlusManager } from "@/components/admin/VenusPlusManager";
import { getAdmin } from "@/lib/admin";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

const LEAD = {
  pl: "Wszystkie narzędzia strony w jednym miejscu: włącz lub wyłącz każde z nich i ustaw źródła «Historii domu mody» na stronie rzeczy.",
  en: "Every tool of the site in one place: switch each one on or off and set the sources of «The story of House of Venus» on the piece page.",
  it: "Tutti gli strumenti del sito in un posto solo: accendi o spegni ognuno e imposta le fonti della «Storia di House of Venus» sulla pagina del capo.",
} as const;

/** Admin › Venus Plus: the site's tools and their sources. */
export default async function AdminPlus({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { d, allowed } = await getAdmin();
  if (!allowed("plus")) return <NoAccess text={d.common.noAccess} />;
  const s = await getSettings();
  return (
    <>
      <PageHead title="Venus Plus" lead={LEAD[(locale in LEAD ? locale : "en") as keyof typeof LEAD]} />
      <VenusPlusManager initial={s.plus} />
    </>
  );
}
