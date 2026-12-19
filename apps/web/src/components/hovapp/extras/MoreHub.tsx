"use client";
import { TestReturn } from "@/components/admin/TestReturn";
import { useTranslations } from "next-intl";
import { type IconName } from "@/components/icons/Icon";
import { AppTile } from "../AppTile";
import { useAppConfig } from "../AppConfig";
import { areaOf } from "@/lib/app-areas";
import { useFeature } from "@/components/ui/SiteUi";
import { AppReadingOptions } from "./AppSystem";
import type { FeatureKey } from "@/lib/features";

type Tile = { key: string; href: string; icon: IconName; feature: FeatureKey; site?: boolean };
const TILES: Tile[] = [
  { key: "reports", href: "/hovapp/reports", icon: "journal", feature: "appReports" },
  { key: "rituals", href: "/hovapp/rituals", icon: "moon", feature: "rituals" },
  { key: "diary", href: "/hovapp/diary", icon: "tarot", feature: "cardDiary" },
  { key: "wheel", href: "/hovapp/wheel", icon: "ascendant", feature: "natalWheel" },
  { key: "solar", href: "/hovapp/solar", icon: "sun", feature: "solarReturn" },
  { key: "audio", href: "/hovapp/audio", icon: "star", feature: "weeklyAudio" },
  { key: "course", href: "/hovapp/course", icon: "journal", feature: "styleCourse" },
  { key: "twin", href: "/hovapp/twin", icon: "venus", feature: "venusTwin" },
  { key: "boards", href: "/hovapp/boards", icon: "heart", feature: "moodBoards" },
  { key: "studio", href: "/hovapp/studio", icon: "upload", feature: "storyCards" },
  { key: "looks", href: "/looks", icon: "users", feature: "lookOfWeek", site: true },
  { key: "auctions", href: "/auctions", icon: "star", feature: "auction", site: true },
  { key: "care", href: "/care", icon: "atelier", feature: "careGuide", site: true },
  { key: "birthday", href: "/birthday", icon: "gift", feature: "birthdaySurprise", site: true },
];

/** Pages already built (the others join as they are finished). */
const READY = new Set(["reports", "rituals", "diary", "wheel", "solar", "audio", "course", "twin", "boards", "studio", "looks", "auctions", "care", "birthday"]);

function TileCard({ x }: { x: Tile }) {
  const t = useTranslations("Extras.app.more");
  const on = useFeature(x.feature);
  const studioAlt = useFeature("wallpaper");
  const { areas } = useAppConfig();
  const ta = useTranslations("HovApp.area.badge");
  if (!READY.has(x.key) || (!on && !(x.key === "studio" && studioAlt))) return null;
  if (x.site && areas.siteLinks !== "all") return null;
  const area = areaOf(x.href);
  const mode = area ? areas.rules[area.key]?.mode ?? "open" : "open";
  if (mode === "hidden") return null;
  return <AppTile href={x.href} icon={x.icon} title={t(`${x.key}.t`)} text={t(`${x.key}.s`)} external={x.site} badge={mode === "open" || mode === "account" ? undefined : ta(mode)} />;
}

/** HOV APP › More: every extra of the house in one grid, plus reading options and the offline copy. */
export function MoreHub() {
  const t = useTranslations("Extras.app");
  return (
    <div className="space-y-8">
      <TestReturn variant="card" app />
      <header className="text-center">
        <p className="text-[10px] tracking-[0.3em] text-[color:var(--app-gold)] uppercase">{t("moreKicker")}</p>
        <h1 className="mt-2 font-display text-[clamp(2.4rem,8vw,3.4rem)] leading-[0.95]">{t("moreTitle")}</h1>
      </header>
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3">{TILES.map((x) => <TileCard key={x.key} x={x} />)}</div>
      <AppReadingOptions />
    </div>
  );
}
