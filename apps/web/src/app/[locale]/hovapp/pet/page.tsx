import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { PetChart } from "@/components/cycles/PetChart";
import { signNames } from "@/lib/i18n-helpers";
import { allLocalTraits } from "@/lib/venus-traits-server";
import { SIGNS, type Sign } from "@hov/astro/zodiac";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
export default async function AppPetChart({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-pet");
  if (!pageOn("/hovapp/pet", s.features, s.placeOff)) notFound();
  const { signsIn } = await signNames();
  const tr = allLocalTraits(s.venusTraits, locale), colours = Object.fromEntries(SIGNS.map((x) => [x, tr[x].colours.filter((c) => !c.img && !c.fx).slice(0, 3).map((c) => ({ hex: c.hex, name: c.name }))])) as Record<Sign, { hex: string; name: string }[]>;
  return <PetChart app signsIn={signsIn} colours={colours} />;
}
