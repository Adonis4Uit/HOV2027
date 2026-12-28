"use client";
import { TestReturn } from "@/components/admin/TestReturn";
import { useTranslations } from "next-intl";
import { type IconName } from "@/components/icons/Icon";
import { useAppPic } from "../useAppPic";
import { AppTile } from "../AppTile";
import { useAppConfig } from "../AppConfig";
import { areaOf } from "@/lib/app-areas";
import { useFeature } from "@/components/ui/SiteUi";
import { AppReadingOptions } from "./AppSystem";
import { OfflineCard } from "./OfflineCard";
import { AppHubView } from "../AppExplore";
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
  const ta = useTranslations("HovApp.area.badge"), pic = useAppPic();
  if (!READY.has(x.key) || (!on && !(x.key === "studio" && studioAlt))) return null;
  if (x.site && areas.siteLinks !== "all") return null;
  const area = areaOf(x.href);
  const mode = area ? areas.rules[area.key]?.mode ?? "open" : "open";
  if (mode === "hidden") return null;
  return <AppTile href={x.href} icon={x.icon} title={t(`${x.key}.t`)} text={t(`${x.key}.s`)} external={x.site} pic={pic(x.key)} badge={mode === "open" || mode === "account" ? undefined : ta(mode)} />;
}

/** HOV APP › More: every feature of the app by room (search, highlights), plus reading options and the offline copy. */
export function MoreHub() {
  return (
    <div className="space-y-8">
      <TestReturn variant="card" app />
      <AppHubView />
      <AppReadingOptions />
      <OfflineCard />
    </div>
  );
}

/** The old flat grid, kept for reference by other screens. */
export function MoreGrid() {
  return <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3">{TILES.map((x) => <TileCard key={x.key} x={x} />)}</div>;
}
