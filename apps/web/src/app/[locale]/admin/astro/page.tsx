import { setRequestLocale } from "next-intl/server";
import { HubDoors, HubNote, HubSearch } from "@/components/admin/AstroHub";
import { NoAccess } from "@/components/admin/NoAccess";
import { PageHead } from "@/components/admin/ui";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { getAdmin } from "@/lib/admin";
import { ACCESS } from "@/lib/admin-i18n";
import { getSiteImages } from "@/lib/site-media";

export const dynamic = "force-dynamic";
const LEAD: Record<string, string> = {
  pl: "Astrologia, Numerologia i Matryca, Tarot: każde drzwi zbierają wszystko o swoim temacie, od przełączników po talie, teksty i obrazy.",
  en: "Astrology, Numerology and Matrix, Tarot: each door gathers everything about its subject, from the switches to the decks, the texts and the pictures.",
  it: "Astrologia, Numerologia e Matrice, Tarocchi: ogni porta raccoglie tutto del suo argomento, dagli interruttori ai mazzi, ai testi e alle immagini.",
};

const LIB: Record<string, [string, string]> = {
  pl: ["Biblioteka czytań", "Wszystkie teksty kart, liczb i znaków: szukaj, poprawiaj, dodawaj własne."],
  en: ["Library of the readings", "Every text of cards, numbers and signs: search, correct, add your own."],
  it: ["Biblioteca delle letture", "Tutti i testi di carte, numeri e segni: cerca, correggi, aggiungi i tuoi."],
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
      {can.includes("oracle") && <Link href="/admin/astro/library" className="mt-4 flex items-center gap-5 rounded-2xl border border-black/[0.08] bg-white p-5 hover:border-[#B08D57] dark:border-white/10 dark:bg-white/[0.03]"><Icon name="journal" className="h-7 w-7 shrink-0 text-[#8A6A33] dark:text-[#C6A15B]" /><span className="min-w-0 flex-1"><span className="block font-display text-2xl leading-tight">{(LIB[locale] ?? LIB.en)![0]}</span><span className="mt-1 block text-[15px] leading-relaxed text-black/70 dark:text-white/70">{(LIB[locale] ?? LIB.en)![1]}</span></span><Icon name="arrow" className="h-5 w-5 shrink-0" /></Link>}
      <HubNote />
    </>
  );
}
