import { getTranslations } from "next-intl/server";
import { MostSavedRoom } from "@/components/journal/MostSavedRoom";
import { Link } from "@/i18n/navigation";
import type { MostSaved } from "@/lib/most-saved";
import { getUiMedia } from "@/lib/site-media";
import { mediaPic } from "@/lib/tile-pics";

/** N102 G on the first page of the Journal: what the others saved this week, then the two rooms: ask the editors, the dictionary of labels. */
export async function JournalRooms({ saved, ask, labels, shop }: { saved: MostSaved | null; ask: boolean; labels: boolean; shop: boolean }) {
  const [t, a, b, ui] = await Promise.all([getTranslations("MostSaved"), getTranslations("AskEditors"), getTranslations("LabelRoom"), getUiMedia()]);
  const doors = [ask && { href: "/journal/ask", pic: "tile.askeditor", t: a("title"), x: a("lead") }, labels && { href: "/journal/labels", pic: "tile.labels", t: b("title"), x: b("lead") }].filter((x) => !!x);
  return (
    <>
      {saved && saved.articles.length + saved.pieces.length > 0 && (
        <section className="mx-auto mt-24 max-w-[1440px] hov-x md:mt-32">
          <div className="mb-9 flex flex-wrap items-end justify-between gap-x-8 gap-y-3"><h2 className="font-display text-[clamp(2.2rem,5.6vw,3.7rem)] leading-[0.98]">{t("title")}</h2><Link href="/journal/loved" className="inline-flex min-h-11 items-center text-[17px] underline decoration-gold underline-offset-[7px]">{t("all")}</Link></div>
          <MostSavedRoom d={saved} band shop={shop} />
        </section>
      )}
      {doors.length > 0 && (
        <section className="mx-auto mt-24 grid max-w-[1440px] gap-6 hov-x md:mt-32 md:grid-cols-2">
          {doors.map((x) => { const src = mediaPic(ui, x.pic); return (
            <Link key={x.href} href={x.href} className="group relative flex min-h-[380px] flex-col justify-end overflow-hidden rounded-[26px] bg-[#1A0D16] p-6 text-[#F3E9DD] sm:min-h-[460px] sm:p-10">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {src && <img src={src} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1600ms] ease-[var(--hov-ease)] group-hover:scale-[1.04]" />}
              <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#14100D] via-[#14100D]/65 to-transparent" />
              <span className="relative block"><span className="block font-display text-[clamp(2.1rem,4.6vw,3.2rem)] leading-[1] text-balance">{x.t}</span><span className="mt-3 block max-w-md text-[17px] leading-relaxed text-white/85">{x.x}</span></span>
            </Link>); })}
        </section>
      )}
    </>
  );
}
