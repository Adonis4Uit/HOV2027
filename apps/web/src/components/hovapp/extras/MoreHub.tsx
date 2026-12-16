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
    <Link
      href={x.href}
      className="app-tile group relative flex h-full flex-col rounded-2xl border border-white/10 bg-white/[0.03] p-3.5 transition-[border-color,transform] duration-300 hover:border-[color:var(--app-gold)]/55 active:scale-[0.985] sm:p-4"
    >
      <span className="flex items-start justify-between gap-2">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[color:var(--app-gold)]/12 text-[color:var(--app-glow)] ring-1 ring-[color:var(--app-gold)]/25 ring-inset">
          <Icon name={x.icon} className="h-[18px] w-[18px]" />
        </span>
        <span aria-hidden className="mt-1 flex h-6 w-6 items-center justify-center rounded-full text-[color:var(--app-ink)]/40 transition-colors group-hover:text-[color:var(--app-glow)]">
          <Icon name={x.site ? "external" : "arrow"} className="h-3.5 w-3.5" />
        </span>
      </span>
      <span className="mt-3 line-clamp-2 min-h-[2.3em] font-display text-[clamp(0.9rem,3.7vw,1.08rem)] leading-[1.15] break-words text-balance">{t(`${x.key}.t`)}</span>
      <span className="mt-1.5 line-clamp-2 min-h-[2.7em] text-[11.5px] leading-[1.35] text-[color:var(--app-ink)]/58 sm:text-xs">{t(`${x.key}.s`)}</span>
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
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3">{TILES.map((x) => <TileCard key={x.key} x={x} />)}</div>
      <AppReadingOptions />
    </div>
  );
}
