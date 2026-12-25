import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { ColourDrawer } from "@/components/mine/ColourDrawer";
import { getSettings } from "@/lib/settings";

/** C34: my drawer of colours. */
export default async function ColoursPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("acc-colours");
  if (s.features.colourDrawer === false) notFound();
  return <ColourDrawer shop />;
}
