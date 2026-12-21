/**
 * «Explore»: the tiles that tie the house together. On every hub page (Venus, a Venus sign, Astrology, Numerology,
 * Matrix, Tarot, Horoscope, Planets) the visitor always sees where to go next: the group of the page first, then the
 * other groups. Pictures come from the site images (Admin › Images and video), so the owner can change them.
 * A section switched off in Admin › Sections disappears from here too; the whole block follows the switch «hubTiles».
 */
import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { ARCANA } from "@/lib/tarot";
import { Link } from "@/i18n/navigation";
import { getSettings } from "@/lib/settings";
import { getSiteImages } from "@/lib/site-media";
import { cn } from "@/lib/cn";

export type Hub = "venus" | "sky" | "numbers" | "readings";
type Tile = { k: string; href: string; img: string | { src: string }; sec?: string };

const src = (x: unknown): string => (typeof x === "string" ? x : (x as { src?: string })?.src ?? "");

export async function HubTiles({ hub, here, sign, className }: { hub: Hub; /** The page's own address, left out. */ here?: string; /** A Venus sign: its pieces and its page lead the Venus group. */ sign?: string; className?: string }) {
  const [s, im, t, ts] = await Promise.all([getSettings(), getSiteImages(), getTranslations("Hub"), getTranslations("Signs")]);
  const signName = sign ? ts(sign as "aries") : "";
  if ((s.features as Record<string, boolean>).hubTiles === false) return null;
  const on = (k?: string) => !k || (s.sections as Record<string, boolean>)[k] !== false;
  const P = im.pages as Record<string, string>;
  const pl = im.planets as Record<string, string>;
  const em = im.emblems as Record<string, unknown>;
  const v = sign && sign in em ? sign : "libra";
  const groups: Record<Hub, Tile[]> = {
    venus: [
      ...(sign ? [{ k: "shopSign", href: `/shop?venus=${sign}`, img: src(im.looks[sign as keyof typeof im.looks]) }] : []),
      { k: "passport", href: "/calculator", img: P.calculator!, sec: "calculator" },
      { k: "signs", href: "/venus", img: src(em[v]), sec: "venus" },
      { k: "quiz", href: "/venus-quiz", img: src(im.portraits.pisces), sec: "venus" },
      { k: "wardrobe", href: "/wardrobe", img: src(im.stills[v as keyof typeof im.stills]) },
      { k: "colours", href: "/shop/colours", img: src(im.looks.taurus), sec: "drops" },
      { k: "fitting", href: "/fitting", img: src(im.atelier.fitting), sec: "fitting" },
      { k: "birthday", href: "/birthday#capsule", img: src(im.drops[v as keyof typeof im.drops]) },
      { k: "icons", href: "/astrology/icons", img: src(im.portraits.leo), sec: "astrology" },
      { k: "dateNight", href: "/date-night", img: src(im.portraits.scorpio) },
    ],
    sky: [
      { k: "astrology", href: "/astrology", img: P.astrology!, sec: "astrology" },
      { k: "today", href: "/today", img: pl.moon! },
      { k: "horoscope", href: "/horoscope", img: pl.sun!, sec: "astrology" },
      { k: "planets", href: "/astrology/planets", img: pl.venus!, sec: "astrology" },
      { k: "houses", href: "/astrology/houses", img: pl.earth!, sec: "astrology" },
      { k: "calendar", href: "/astrology/calendar", img: pl.saturn!, sec: "astrology" },
      { k: "glossary", href: "/astrology/glossary", img: pl.mercury!, sec: "astrology" },
    ],
    numbers: [
      { k: "numerology", href: "/numerology", img: P.numerology!, sec: "numerology" },
      { k: "matrix", href: "/matrix", img: P.matrix!, sec: "matrix" },
      { k: "energies", href: "/matrix/energy", img: src(ARCANA[5]!.image), sec: "energies" },
      { k: "tarot", href: "/tarot", img: P.tarot!, sec: "tarot" },
      { k: "numbers", href: "/numbers", img: src(ARCANA[9]!.image), sec: "numbers" },
      { k: "calculators", href: "/calculators", img: src(ARCANA[1]!.image), sec: "calculators" },
    ],
    readings: [
      { k: "reports", href: "/reports", img: P.readings!, sec: "reports" },
      { k: "readings", href: "/readings", img: src(im.oracle[v as keyof typeof im.oracle]), sec: "readings" },
      { k: "scanner", href: "/scanner", img: P.scanner!, sec: "scanner" },
      { k: "ai", href: "/ai", img: P.mirror! },
    ],
  };
  const order: Hub[] = [hub, ...(["venus", "sky", "numbers", "readings"] as Hub[]).filter((h) => h !== hub)];
  const tiles = (h: Hub) => groups[h].filter((x) => on(x.sec) && x.img && x.href.split("#")[0]!.split("?")[0] !== here);
  return (
    <section className={cn("mx-auto max-w-6xl px-5 py-16 md:px-10", className)} aria-labelledby="hub-title">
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
              {gi === 0 && <span className="rounded-full border border-gold/40 px-2 py-0.5 text-[9px] tracking-[0.2em] text-gold uppercase">{t("here")}</span>}
            </div>
            {/* The page's own group: a grid. The others: a sideways strip on phones, one row of six on computers. */}
            <ul className={cn(gi === 0 ? "grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4" : "-mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 lg:grid-cols-6")}>
              {(gi === 0 ? list : list.slice(0, 6)).map((x, i) => {
                const big = gi === 0 && i === 0;
                // On phones the last tile of the first grid fills the row when it would be alone.
                const lone = gi === 0 && i === list.length - 1 && (list.length - 1) % 2 === 1;
                return (
                  <li key={x.k} className={cn(big && "col-span-2 row-span-2", lone && "col-span-2 md:col-span-1", gi > 0 && "w-[44%] shrink-0 snap-start sm:w-auto")}>
                    <Link href={x.href} className="group relative flex h-full min-h-[150px] flex-col justify-end overflow-hidden rounded-2xl bg-ink text-white">
                      <Image src={src(x.img)} alt="" fill sizes={big ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 1024px) 17vw, 50vw"} className="object-cover opacity-80 transition duration-700 group-hover:scale-105 group-hover:opacity-95" />
                      <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
                      <span className={cn("relative p-4", big && "md:p-6")}>
                        <span className={cn("block font-display leading-tight", big ? "text-2xl md:text-3xl" : "text-lg")}>{t(`t.${x.k}.n`, { sign: signName })}</span>
                        <span className={cn("mt-1 block text-xs leading-snug text-white/75", !big && "line-clamp-2")}>{t(`t.${x.k}.d`, { sign: signName })}</span>
                        <span className="mt-2 inline-block text-[10px] tracking-[0.22em] text-[#E3C27E] uppercase transition group-hover:translate-x-1">{t("go")} →</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </section>
  );
}
