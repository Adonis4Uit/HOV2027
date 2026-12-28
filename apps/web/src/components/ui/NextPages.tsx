import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { NEXT_DEFAULT, NEXT_SPARE, TILE_HREF, type NextPage, type TileKey } from "@/lib/page-look";
import { getSettings } from "@/lib/settings";
import { getSiteImages } from "@/lib/site-media";
import { openTiles, tilePicsNow } from "./tiles";

/** Pages whose text sits in the middle width: the tiles keep the same edges. */
const MID: NextPage[] = ["together", "compare", "auctions", "care", "looks", "birthday", "documents", "podcast", "news", "quiz", "calculators"];

/**
 * «Go on from here»: three or four linked pages at the bottom of every inner page, so nobody meets a dead end.
 * Which pages, how many and the look are in Admin › Sections › «Inner pages»; switched-off pages are skipped.
 */
export async function NextPages({ page, here, tight, className }: { page: NextPage; /** Address to leave out (the page itself). */ here?: string; /** The section above already leaves room at its bottom. */ tight?: boolean; className?: string }) {
  const s = await getSettings();
  const cfg = s.pageLook.next;
  if (!cfg.on) return null;
  const on = await openTiles();
  const want: TileKey[] = cfg.links[page] ?? NEXT_DEFAULT[page];
  if (!want.length) return null;
  const free = (k: TileKey) => k !== page && TILE_HREF[k] !== here && on(k);
  const max = cfg.links[page] ? want.length : cfg.count;
  // The tarot card pages suggest the tarot itself: allowed when it is written in the list and is not the page in view.
  const list = want.filter((k) => TILE_HREF[k] !== here && on(k)).slice(0, max);
  for (const k of NEXT_SPARE) if (list.length < Math.min(max, 3) && !list.includes(k) && free(k)) list.push(k);
  if (!list.length) return null;
  const [t, im] = await Promise.all([getTranslations("Hub"), getSiteImages()]);
  const pics = await tilePicsNow(im);
  const simple = cfg.look === "simple";
  return (
    <nav data-noprint aria-labelledby="next-pages" className={cn("hov-x mx-auto pb-8", MID.includes(page) ? "max-w-[1200px]" : "max-w-[1440px]", tight ? "pt-2" : "pt-14 md:pt-20", className)}>
      <div className="flex items-center gap-4">
        <h2 id="next-pages" className="font-display text-2xl leading-tight md:text-3xl">{t("next")}</h2>
        <span aria-hidden className="h-px flex-1 bg-hairline" />
      </div>
      <ul className={cn("mt-6 grid gap-3 sm:grid-cols-2", list.length === 3 ? "lg:grid-cols-3" : "lg:grid-cols-4")}>
        {list.map((k) => (
          <li key={k}>
            <Link href={TILE_HREF[k]} className="group flex h-full min-h-[92px] items-stretch overflow-hidden rounded-2xl border border-hairline bg-surface transition-colors duration-500 hover:border-gold lg:flex-col">
              {!simple && (
                <span className="relative block w-24 shrink-0 overflow-hidden bg-ink/10 lg:aspect-[16/10] lg:w-full">
                  <Image src={pics[k]} alt="" fill sizes="(min-width: 1024px) 25vw, 96px" className="object-cover transition-transform duration-700 group-hover:scale-105" />
                </span>
              )}
              <span className="flex min-w-0 flex-1 items-center gap-3 p-4">
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-lg leading-tight">{t(`t.${k}.n`)}</span>
                  <span className="mt-1 block text-[13px] leading-snug text-muted">{t(`t.${k}.d`)}</span>
                </span>
                <span aria-hidden className="shrink-0 text-gold transition-transform duration-500 group-hover:translate-x-1">→</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
