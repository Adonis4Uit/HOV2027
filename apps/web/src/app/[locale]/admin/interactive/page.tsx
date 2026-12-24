import { setRequestLocale } from "next-intl/server";
import { InteractiveManager } from "@/components/admin/InteractiveManager";
import { NoAccess } from "@/components/admin/NoAccess";
import { PageHead } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";
import { getSettings, savedFeatures, savedSections } from "@/lib/settings";

export const dynamic = "force-dynamic";
const LEAD: Record<string, string> = {
  pl: "Wszystko, co na stronie i w HOV APP obraca się, porusza lub odpowiada: co robi, jak się używa, gdzie jest. Gdy ta sama rzecz jest w kilku miejscach, możesz ją wyłączyć tylko w jednym.",
  en: "Everything that turns, moves or answers on the site and in the HOV APP: what it does, how it is used, where it is. When the same thing is in several places, you can switch it off in just one.",
  it: "Tutto quello che nel sito e nella HOV APP gira, si muove o risponde: cosa fa, come si usa, dove si trova. Quando la stessa cosa è in più posti, puoi spegnerla in uno solo.",
};

/** Admin › 3D and interactive (owner, 24/12/2026): the catalogue is lib/interactive.ts, the places lib/places.ts. */
export default async function AdminInteractive({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { d, allowed } = await getAdmin();
  if (!allowed("interactive")) return <NoAccess text={d.common.noAccess} />;
  const [s, features, sections] = await Promise.all([getSettings(), savedFeatures(), savedSections()]);
  return (
    <>
      <PageHead title={(d.nav as Record<string, string>).interactive ?? "3D"} lead={LEAD[locale] ?? LEAD.en} />
      <InteractiveManager initial={{ features, plus: s.plus, lab: s.lab, sections, home: s.home, off: s.placeOff }} />
    </>
  );
}
