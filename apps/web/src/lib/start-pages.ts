import { imgSrc, openTiles, tilePicsNow } from "@/components/ui/tiles";
import { APP_ITEMS } from "./app-catalog";
import { TILE_HREF } from "./page-look";
import { getSiteImages } from "./site-media";
import { START_PAGES, type StartPage } from "./start-here";
/** The pages that are open today, with their picture; in the app the address of the app when it has one, otherwise that of the site. */
export async function startPages(app = false): Promise<StartPage[]> {
  const [on, im] = await Promise.all([openTiles(), getSiteImages()]), pics = await tilePicsNow(im);
  return START_PAGES.filter((x) => on(x.k) && pics[x.k]).map((x) => ({ ...x, img: imgSrc(pics[x.k]), href: app ? (x.app ?? APP_ITEMS.find((a) => a.feature === (x.k as string))?.href ?? TILE_HREF[x.k]) : TILE_HREF[x.k] }));
}
