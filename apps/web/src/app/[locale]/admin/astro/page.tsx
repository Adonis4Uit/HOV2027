import { setRequestLocale } from "next-intl/server";
import { HubDoors, HubNote, HubSearch } from "@/components/admin/AstroHub";
import { NoAccess } from "@/components/admin/NoAccess";
import { PageHead } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";
import { ACCESS } from "@/lib/admin-i18n";
import { getSiteImages } from "@/lib/site-media";

export const dynamic = "force-dynamic";
const LEAD: Record<string, string> = {
  pl: "Astrologia, Numerologia i Matryca, Tarot: każde drzwi zbierają wszystko o swoim temacie, od przełączników po talie, teksty i obrazy.",
  en: "Astrology, Numerology and Matrix, Tarot: each door gathers everything about its subject, from the switches to the decks, the texts and the pictures.",
  it: "Astrologia, Numerologia e Matrice, Tarocchi: ogni porta raccoglie tutto del suo argomento, dagli interruttori ai mazzi, ai testi e alle immagini.",
};

/** Admin › Astro, Num, Matrix & Tarot (owner, 24/12/2026): the three doors. Catalogue: lib/astro-hub.ts. */
export default async function AdminAstro({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { d, allowed } = await getAdmin();
  if (!allowed("astro")) return <NoAccess text={d.common.noAccess} />;
  const can = Object.keys(ACCESS).filter((k) => allowed(k)), { pages } = await getSiteImages();
  return (
    <>
      <PageHead title={(d.nav as Record<string, string>).astro ?? "Astro, Num, Matrix & Tarot"} lead={LEAD[locale] ?? LEAD.en} />
      <div className="mb-6"><HubSearch can={can} /></div>
      <HubDoors pics={{ astrology: pages.astrology, numerology: pages.matrix, tarot: pages.tarot }} can={can} />
      <HubNote />
    </>
  );
}
