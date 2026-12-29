import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import { Price } from "@/components/shop/Price";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { coverOf, tr } from "@/lib/articles";
import { cn } from "@/lib/cn";
import type { MostSaved } from "@/lib/most-saved";

/** The pages and the pieces the others kept this week, the most saved first (H49). `band`: the short form for the Journal. */
export async function MostSavedRoom({ d, app, band, shop = true }: { d: MostSaved | null; app?: boolean; band?: boolean; shop?: boolean }) {
  const t = await getTranslations("MostSaved"), loc = await getLocale(), arts = (d?.articles ?? []).slice(0, band ? 3 : 8), pieces = shop ? (d?.pieces ?? []).slice(0, band ? 4 : 8) : [], [first, ...rest] = arts, line = app ? "border-white/15" : "border-hairline";
  if (!arts.length && !pieces.length) return band ? null : <div className="max-w-2xl"><p className="font-display text-[clamp(1.8rem,5vw,2.8rem)] leading-[1.08]">{t("none")}</p><p className="mt-3 text-[17px] leading-relaxed opacity-85">{t("noneX")}</p></div>;
  const cover = (a: (typeof arts)[number]) => coverOf(a);
  return (
    <div className="space-y-16 md:space-y-24">
      {first && (
        <section>
          {!band && <h2 className="font-display text-[clamp(1.9rem,5vw,3rem)] leading-tight">{t("articles")}</h2>}
          <div className={cn("grid gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-14", !band && "mt-7")}>
            <Link href={`/journal/${first.slug}`} className="group block">
              <span className="relative block aspect-[4/3] overflow-hidden rounded-[26px] bg-surface">{cover(first) && <Image src={cover(first)!} alt="" fill sizes="(min-width: 1024px) 680px, 100vw" className="object-cover transition-transform duration-[1400ms] group-hover:scale-[1.03]" />}</span>
              <span className="mt-5 block font-display text-[clamp(1.8rem,4.4vw,2.9rem)] leading-[1.05] text-balance group-hover:text-gold">{tr(first.title, loc)}</span>
              {tr(first.excerpt, loc) && <span className="mt-3 line-clamp-3 max-w-2xl text-[17px] leading-relaxed opacity-85">{tr(first.excerpt, loc)}</span>}
            </Link>
            {rest.length > 0 && <ol start={2} className={cn("border-b", line)}>{rest.map((a) => <li key={a.slug} className={cn("border-t", line)}><Link href={`/journal/${a.slug}`} className="group grid grid-cols-[88px_minmax(0,1fr)] items-center gap-5 py-4"><span className="relative block aspect-square overflow-hidden rounded-2xl bg-surface">{cover(a) && <Image src={cover(a)!} alt="" fill sizes="88px" className="object-cover" />}</span><span className="font-display text-[1.35rem] leading-tight group-hover:text-gold">{tr(a.title, loc)}</span></Link></li>)}</ol>}
          </div>
        </section>
      )}
      {pieces.length > 0 && (
        <section>
          <h2 className="font-display text-[clamp(1.9rem,5vw,3rem)] leading-tight">{t("pieces")}</h2>
          <ul className="mt-7 grid grid-cols-2 gap-x-4 gap-y-9 md:grid-cols-4 md:gap-x-6">{pieces.map((p) => <li key={p.slug}><Link href={`/shop/${p.slug}`} className="group block"><span className="relative block aspect-[3/4] overflow-hidden rounded-[20px] bg-surface">{p.images?.[0] && <Image src={p.images[0]} alt="" fill sizes="(min-width: 768px) 280px, 50vw" className="object-cover transition-transform duration-[1200ms] group-hover:scale-[1.04]" />}</span><span className="mt-3.5 block font-display text-[1.2rem] leading-tight group-hover:text-gold">{p.title}</span><span className="mt-1 block text-[16px]"><Price pln={p.price} eur={p.priceEur} /></span></Link></li>)}</ul>
        </section>
      )}
      {!band && <p className="flex max-w-2xl items-start gap-3 text-[16px] leading-relaxed opacity-75"><Icon name="lock" className="mt-1 h-4 w-4 shrink-0" />{t("how")}</p>}
    </div>
  );
}
