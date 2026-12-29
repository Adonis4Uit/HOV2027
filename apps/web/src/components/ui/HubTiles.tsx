/**
 * «Explore»: the tiles that tie the site together. On every hub page (Venus, a Venus sign, Astrology, Numerology,
 * Matrix, Tarot, Horoscope, Planets) the visitor always sees where to go next: the group of the page first, then the
 * other groups. Pictures come from the site images (Admin › Images and video), so the owner can change them.
 * A section switched off in Admin › Sections disappears from here too; the whole block follows the switch «hubTiles».
 */
import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getSettings } from "@/lib/settings";
import { getSiteImages } from "@/lib/site-media";
import { TILE_HREF, type TileKey } from "@/lib/page-look";
import { cn } from "@/lib/cn";
import { imgSrc, openTiles, tilePicsNow } from "./tiles";

export type Hub = "venus" | "sky" | "numbers" | "readings";
type Tile = { k: string; href: string; img: string };

/** The pages of each group, in order (addresses, pictures and switches: lib/page-look.ts and ./tiles.ts). */
const GROUPS: Record<Hub, TileKey[]> = {
  venus: ["startHere", "styleConsult", "passport", "signs", "venusChapter", "goddesses", "seasonChange", "feast", "venusMars", "pairings", "fabricTouch", "mending", "fivePieces", "faceLines", "dressFor", "venusBedroom", "hardDays", "uniform", "work", "mother", "cabin", "tripMode", "guest", "styles", "quiz", "wardrobe", "colours", "fitting", "birthday", "icons", "dateNight"],
  sky: ["astrology", "birthChart", "chartCouture", "together", "today", "tonight", "horoscope", "jupiter", "ruler", "hourFinder", "sunDegree", "peopleMoons", "retroPages", "skyMonth", "eveningPage", "generations", "homeAway", "yearHouse", "moonReturn", "worldMap", "sunRising", "emptyHouses", "transitDiary", "sidereal", "moonSign", "myMars", "myMercury", "lifeLine", "oneLine", "starMap", "returns", "lilith", "chinese", "flower", "pet", "planets", "houses", "calendar", "glossary"],
  numbers: ["numerology", "numbersCouture", "nineRibbon", "birthHour", "missingWear", "yearAgenda", "numberTwo", "numberPast", "numberWeek", "numberDreams", "numberFamily", "numberBaby", "numberChart", "matrix", "matrixCouture", "matrixFive", "styleConsult", "matrixPrograms", "yearCode", "arcStyle", "arcLetter", "matrixAloud", "plainPortrait", "arcPeople", "matrixWear", "matrixProject", "threeTongues", "matrixDays", "matrixDeep", "familyMatrix", "energies", "tarot", "tarotCouture", "tarotLibrary", "season", "answerDeck", "imageSpread", "after", "youCards", "foolRoad", "giftPage", "myBook", "cardPhotos", "deckPage", "pairPages", "threeAges", "weekSpread", "deskCard", "deckMatch", "notebook", "court", "yearCards", "buyOrNot", "numbers", "numberDiary", "dayWhen", "homeNumber", "calculators"],
  readings: ["reports", "readings", "myBook", "giftPage", "scanner"],
};

export async function HubTiles({ hub, here, sign, className }: { hub: Hub; /** The page's own address, left out. */ here?: string; /** A Venus sign: its pieces and its page lead the Venus group. */ sign?: string; className?: string }) {
  const [s, im, t, ts, on] = await Promise.all([getSettings(), getSiteImages(), getTranslations("Hub"), getTranslations("Signs"), openTiles()]);
  const signName = sign ? ts(sign as "aries") : "";
  if ((s.features as Record<string, boolean>).hubTiles === false) return null;
  const pics = await tilePicsNow(im, sign && sign in im.emblems ? sign : undefined);
  const order: Hub[] = [hub, ...(["venus", "sky", "numbers", "readings"] as Hub[]).filter((h) => h !== hub)];
  const tiles = (h: Hub): Tile[] => [
    ...(h === "venus" && sign && on("shop") ? [{ k: "shopSign", href: `/shop?venus=${sign}`, img: imgSrc(im.looks[sign as keyof typeof im.looks]) }] : []),
    ...GROUPS[h].filter((k) => on(k) && pics[k] && TILE_HREF[k] !== here).map((k) => ({ k, href: k === "birthday" ? "/birthday#capsule" : TILE_HREF[k], img: pics[k] })),
  ];
  return (
    <section className={cn("hov-x mx-auto max-w-[1440px] py-16", className)} aria-labelledby="hub-title">
      <p className="text-[11px] tracking-[0.3em] text-gold uppercase">{t("kicker")}</p>
      <h2 id="hub-title" className="mt-2 font-display text-3xl md:text-4xl">{t(`title.${hub}`)}</h2>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">{t("lead")}</p>
      {order.map((h, gi) => {
        const list = tiles(h);
        if (!list.length) return null;
        return (
          <div key={h} className="mt-10">
            <div className="mb-4 flex items-center gap-3">
              <span className="h-px w-8 bg-gold/60" />
              <h3 className="text-[11px] tracking-[0.28em] uppercase">{t(`group.${h}`)}</h3>
              {gi === 0 && <span className="rounded-full border border-gold/40 px-2 py-0.5 text-[11px] tracking-[0.11em] text-gold uppercase">{t("here")}</span>}
            </div>
            {/* The page's own group: a grid. The others: a sideways strip on phones, one row of six on computers. */}
            {gi === 0 && list.length > 11 && <input type="checkbox" id={`hub-all-${hub}`} className="peer sr-only sm:hidden" />}
            <ul className={cn(gi === 0 ? "peer-checked:[&>li]:block grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4" : "hov-bleed hov-x flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 lg:grid-cols-6")}>
              {(gi === 0 ? list : list.slice(0, 6)).map((x, i) => {
                const big = gi === 0 && i === 0;
                // On phones the last tile of the first grid fills the row when it would be alone.
                const lone = gi === 0 && i === list.length - 1 && (list.length - 1) % 2 === 1;
                return (
                  <li key={x.k} className={cn(big && "col-span-2 row-span-2", lone && "col-span-2 md:col-span-1", gi === 0 && list.length > 11 && i > 8 && "max-sm:hidden", gi > 0 && "w-[44%] shrink-0 snap-start sm:w-auto")}>
                    <Link href={x.href} className="group relative flex h-full min-h-[150px] flex-col justify-end overflow-hidden rounded-2xl bg-ink text-white">
                      <Image src={x.img} alt="" fill sizes={big ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 1024px) 17vw, 50vw"} className="object-cover opacity-80 transition duration-700 group-hover:scale-105 group-hover:opacity-95" />
                      <span className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                      <span className={cn("relative p-4", big && "md:p-6")}>
                        <span className={cn("block font-display leading-tight", big ? "text-2xl md:text-3xl" : "text-[1.2rem]")}>{t(`t.${x.k}.n`, { sign: signName })}</span>
                        <span className={cn("mt-1 block text-[15px] leading-snug text-white/80", !big && "max-sm:hidden sm:line-clamp-2")}>{t(`t.${x.k}.d`, { sign: signName })}</span>
                        <span className="mt-2 inline-block text-[11px] tracking-[0.18em] max-sm:hidden text-[#E3C27E] uppercase transition group-hover:translate-x-1">{t("go")} →</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
            {/* Phones: nine tiles first, all of them with a tap. */}
            {gi === 0 && list.length > 11 && <label htmlFor={`hub-all-${hub}`} className="mt-4 flex min-h-12 cursor-pointer items-center justify-center rounded-full border border-hairline px-6 text-[16px] peer-checked:hidden peer-focus-visible:ring-2 peer-focus-visible:ring-gold sm:hidden">{t("all", { n: list.length })}</label>}
          </div>
        );
      })}
    </section>
  );
}
