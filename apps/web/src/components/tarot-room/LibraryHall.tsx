import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import type { getSettings } from "@/lib/settings";
import { getUiMedia } from "@/lib/site-media";
import { mediaPic } from "@/lib/tile-pics";

type S = Awaited<ReturnType<typeof getSettings>>;
/** The entrance hall of the tarot library (N102): every room of it with its picture, the ones of this page and the ones with a page of their own. */
export async function LibraryHall({ s, app }: { s: S; app?: boolean }) {
  const [t, th, media] = await Promise.all([getTranslations("TarotRoom"), getTranslations("Hub"), getUiMedia()]), f = s.features as Record<string, boolean | undefined>, on = (k: string) => f[k] !== false, own = (k: string, site: string, hov: string, pic: string) => (on(k) ? [{ k, href: app ? `/hovapp/${hov}` : `/tarot/${site}`, pic, n: th(`t.${k}.n` as "t.shop.n"), d: th(`t.${k}.d` as "t.shop.d") }] : []);
  const here = (k: "cards" | "spreads" | "symbols" | "history" | "situations", id: string, pic: string) => ({ k, href: `#${id}`, pic, n: t(`hall.${k}`), d: t(`hall.${k}X`) });
  const rooms = [
    here("cards", app ? "dome" : "arcana", "tile.tarotrooms"), ...own("pairPages", "pairs", "pairs", "tile.pairs"), ...own("threeAges", "ages", "ages", "tile.ages"), ...own("weekSpread", "week", "week-spread", "tile.weekspread"), ...own("deckMatch", "match", "deck-match", "tile.deckmatch"),
    ...(on("deckPage") ? [{ k: "decks", href: app ? "/hovapp/decks" : "/tarot/decks", pic: "tile.decks", n: t("hall.decks"), d: t("hall.decksX") }] : []), here("spreads", "spreads", "tile.tarot"), ...(on("tarotSituations") ? [here("situations", "situations", "tile.question")] : []), here("symbols", "symbols", "tile.wheel"), here("history", "history", "tile.chapter"), ...own("deskCard", "desk-card", "desk-card", "tile.deskcard"),
  ];
  // The first room takes four places; the last one takes whatever is left of its row, so the hall never ends with a hole.
  const gap = (c: number) => (c - ((rooms.length + 3) % c)) % c, MD = ["md:col-span-1", "md:col-span-2", "md:col-span-3"][gap(3)], XL = ["xl:col-span-1", "xl:col-span-2", "xl:col-span-3", "xl:col-span-4"][gap(4)], odd = app ? rooms.length % 2 === 1 : (rooms.length + 1) % 2 === 1;
  return (
    <section aria-labelledby="hall" className={app ? "" : "mx-auto max-w-[1440px] scroll-mt-32 hov-x pt-14 md:pt-20"}>
      <h2 id="hall" className="font-display text-[clamp(2.2rem,4.8vw,4rem)] leading-[0.98]">{t("hall.title")}</h2><p className="mt-3 text-[17.5px] opacity-80">{t("hall.lead")}</p>
      <ul className={cn("mt-8 grid grid-cols-2 gap-3.5 sm:gap-5", !app && "md:grid-cols-3 xl:grid-cols-4")}>{rooms.map((r, i) => { const src = mediaPic(media, r.pic) || mediaPic(media, "tile.tarotrooms"), wide = !app && i === 0; return (
        <li key={r.k} className={cn(wide && "col-span-2 md:row-span-2", i === rooms.length - 1 && [odd && "col-span-2", !app && MD, !app && XL].filter(Boolean).join(" "))}><Link href={r.href} scroll className={cn("group relative flex h-full min-h-[210px] flex-col justify-end overflow-hidden rounded-[22px] bg-[#1a0d16] p-5 text-[#F6EDE0] sm:min-h-[260px] sm:p-6", wide && "md:min-h-[540px] md:p-9")}>
          {src && <Image src={src} alt="" fill sizes={wide ? "(min-width: 768px) 50vw, 100vw" : "(min-width: 1280px) 340px, (min-width: 768px) 32vw, 50vw"} className="object-cover transition-transform duration-[900ms] ease-out group-hover:scale-[1.04]" />}<span aria-hidden className="absolute inset-0 bg-[linear-gradient(to_top,rgba(18,8,14,.92)_8%,rgba(18,8,14,.6)_45%,transparent_82%)]" />
          <span className={cn("relative font-display text-[1.4rem] leading-tight sm:text-[1.75rem]", wide && "md:text-[3rem]")}>{r.n}</span><span className="relative mt-1.5 text-[15.5px] leading-snug text-[#F6EDE0]/85 sm:text-[16.5px]">{r.d}</span></Link></li>); })}</ul>
    </section>
  );
}
