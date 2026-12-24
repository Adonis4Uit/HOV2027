import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AppHead } from "@/components/hovapp/extras/AppHead";
import { PlayRoom, type Game } from "@/components/play/PlayRoom";
import { getSettings } from "@/lib/settings";

/** HOV APP › The playroom: the small games of the house, each with its own switch. */
export default async function AppPlay({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const f = (await getSettings("app-play")).features;
  const on = ([["learn", f.learnCard], ["puzzle", f.cardPuzzle], ["music", f.skyMusic], ["tide", f.moonTide], ["astrolabe", f.astrolabe], ["pigments", f.pigments], ["tree", f.matrixTree], ["chandelier", f.planetChandelier], ["globe", f.fabricGlobe], ["book", f.popUpBook], ["fan", f.paletteFan], ["candle", f.wishCandle], ["compass", f.outfitCompass], ["records", f.planetRecords], ["night", f.nightSpread], ["labyrinth", f.labyrinth], ["colours", f.colourGame], ["shadow", f.shadowCard], ["stars", f.nameStars], ["sigil", f.sigilMaker], ["seal", f.waxSeal], ["missing", f.missingNumbers], ["compare", f.deckCompare], ["fabrics", f.trueFalse]] as [Game, boolean | undefined][]).filter(([, v]) => v !== false).map(([k]) => k);
  if (f.playRoom === false || !on.length) notFound();
  const t = await getTranslations("PlayRoom");
  return <div className="space-y-6"><AppHead kicker={t("kicker")} title={t("title")} lead={t("lead")} /><PlayRoom games={on} /></div>;
}
