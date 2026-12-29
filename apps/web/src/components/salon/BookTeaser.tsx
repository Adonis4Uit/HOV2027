import { getFormatter, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { clubBooks, monthDate } from "@/lib/book-club";
import { getSettings } from "@/lib/settings";
import { getUiMedia } from "@/lib/site-media";
import { mediaPic } from "@/lib/tile-pics";
import { pageOn } from "@/lib/places";

/** H50: the book of the month on the first page of the Salon. */
export async function BookTeaser({ locale }: { locale: string }) {
  const s = await getSettings("salon"); if (!pageOn("/salon/books", s.features, s.placeOff)) return null;
  const [t, fmt, ui] = await Promise.all([getTranslations("BookClub"), getFormatter(), getUiMedia()]), b = clubBooks(s.bookClub, locale, 1)[0]; if (!b) return null;
  const src = mediaPic(ui, "tile.bookclub");
  return (
    <section className="mx-auto max-w-[1440px] hov-x pt-14 md:pt-20">
      <Link href="/salon/books" className="group grid overflow-hidden rounded-[26px] bg-[#14100D] text-[#F3E9DD] md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <span className="block aspect-[4/3] overflow-hidden md:aspect-auto md:min-h-[400px]">{src && <img src={src} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-[1600ms] ease-[var(--hov-ease)] group-hover:scale-[1.03]" />}</span>
        <span className="flex flex-col justify-center p-6 pt-8 sm:p-10 lg:p-14"><span className="block text-[16.5px] text-[#E7CB93]">{t("title")}, {fmt.dateTime(monthDate(b.month), { month: "long", timeZone: "UTC" })}</span><span className="mt-3 block font-display text-[clamp(2.2rem,5.4vw,4.2rem)] leading-[1] text-balance">{b.title}</span><span className="mt-3 block text-[17px] opacity-80">{b.author}</span>{b.q[0] && <span className="mt-6 block max-w-xl text-[18px] leading-relaxed">{b.q[0]}</span>}</span>
      </Link>
    </section>
  );
}
