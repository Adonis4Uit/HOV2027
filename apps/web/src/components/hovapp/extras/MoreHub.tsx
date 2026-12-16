"use client";
import { TestReturn } from "@/components/admin/TestReturn";
import { useTranslations } from "next-intl";
import { Icon, type IconName } from "@/components/icons/Icon";
import { useFeature } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import { AppReadingOptions } from "./AppSystem";
import type { FeatureKey } from "@/lib/features";

type Tile = { key: string; href: string; icon: IconName; feature: FeatureKey; site?: boolean };
const TILES: Tile[] = [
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
const READY = new Set(["rituals", "diary", "wheel", "solar", "audio", "course", "twin", "boards", "studio", "looks", "auctions", "care", "birthday"]);

function TileCard({ x }: { x: Tile }) {
  const t = useTranslations("Extras.app.more");
  const on = useFeature(x.feature);
  const studioAlt = useFeature("wallpaper");
  if (!READY.has(x.key) || (!on && !(x.key === "studio" && studioAlt))) return null;
  return (
    <Link href={x.href} className="group flex min-h-[7.5rem] flex-col justify-between rounded-2xl border border-white/10 bg-white/[0.03] p-4 transition-colors hover:border-[color:var(--app-gold)]/60">
      <span className="flex items-center justify-between">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[color:var(--app-gold)]/15 text-[color:var(--app-glow)]"><Icon name={x.icon} className="h-5 w-5" /></span>
        {x.site && <Icon name="external" className="h-3.5 w-3.5 opacity-50" />}
      </span>
      <span>
        <span className="block font-display text-xl leading-tight">{t(`${x.key}.t`)}</span>
        <span className="mt-1 block text-xs leading-snug text-[color:var(--app-ink)]/60">{t(`${x.key}.s`)}</span>
      </span>
    </Link>
  );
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
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{TILES.map((x) => <TileCard key={x.key} x={x} />)}</div>
      <AppReadingOptions />
    </div>
  );
}
