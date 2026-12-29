import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import { cn } from "@/lib/cn";
import { sayTale, type Tale } from "@/lib/tale";

/** H35: a piece told in four photos. On a phone they slide under the finger, on a wide screen they lie one beside the other like prints on a table. */
export async function PieceTale({ tale, title, bare }: { tale: Tale[]; title: string; /** Without its own heading, inside another page. */ bare?: boolean }) {
  const t = await getTranslations("PieceTale"), loc = await getLocale();
  if (tale.length < 2) return null;
  return (
    <section aria-label={t("title")} className={cn("overflow-hidden", !bare && "pt-20 md:pt-28")}>
      {!bare && <header className="mx-auto max-w-[1440px] hov-x"><h2 className="font-display text-[clamp(2rem,5.4vw,3.6rem)] leading-[1.02] text-balance">{t("title")}</h2><p className="mt-3 max-w-2xl text-[17.5px] leading-relaxed text-muted">{t("lead")}</p></header>}
      <ol className="mx-auto mt-9 flex max-w-[1440px] snap-x snap-mandatory gap-4 overflow-x-auto hov-x pb-4 [scrollbar-width:none] md:mt-12 md:grid md:snap-none md:grid-cols-4 md:gap-6 md:overflow-visible">
        {tale.map((x, i) => (
          <li key={x.k} data-reveal="up" className={cn("w-[78%] shrink-0 snap-center sm:w-[46%] md:w-auto", i % 2 === 1 && "md:pt-14")}>
            <figure><div className="relative aspect-[4/5] overflow-hidden rounded-[22px] bg-surface"><Image src={x.img} alt={`${title}: ${t(`k.${x.k}`)}`} fill sizes="(min-width:768px) 25vw, 78vw" className="object-cover transition-transform duration-[1200ms] hover:scale-[1.035]" /></div>
              <figcaption className="mt-4"><span className="font-display text-[1.45rem] leading-tight">{t(`k.${x.k}`)}</span>{sayTale(x, loc) && <span className="mt-1.5 block text-[16.5px] leading-relaxed text-muted">{sayTale(x, loc)}</span>}</figcaption></figure>
          </li>
        ))}
      </ol>
    </section>
  );
}
