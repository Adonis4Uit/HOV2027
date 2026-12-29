import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import { Price } from "@/components/shop/Price";
import { Link } from "@/i18n/navigation";
import { productBySlug, productBySlugAll } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import { sayL3 } from "@/lib/l3";
import { productImage } from "@/lib/media";
import type { MonthPiece } from "@/lib/piece-month";
import { taleOf } from "@/lib/tale";
import { PieceTale } from "./PieceTale";

export const monthName = (id: string, loc: string) => new Date(`${id}-15T12:00:00Z`).toLocaleDateString(loc, { month: "long", year: "numeric", timeZone: "UTC" });
/** H41: one piece told slowly: the opening, its chapters, the four photos, and at the end the way to it. */
export async function MonthStory({ m, past, app }: { m: MonthPiece; past: MonthPiece[]; app?: boolean }) {
  const t = await getTranslations("PieceMonth"), loc = await getLocale(), p = await productBySlugAll(m.slug, loc), tale = m.tale && p ? taleOf(p.slug, p.tale) : [], base = app ? "/hovapp/piece-month" : "/shop/month", img = p ? productImage(p) : undefined, X = app ? "px-5 sm:px-8" : "hov-x";
  return (
    <article>
      <header className={cn("relative isolate overflow-hidden bg-[#1b0f12] text-[#F6EDE0]", app ? "-mx-4 rounded-[28px] sm:mx-0" : "")}>
        <div className={cn("relative", app ? "h-[30rem]" : "h-[clamp(34rem,86svh,56rem)]")}>{m.cover && <Image src={m.cover} alt="" fill priority sizes="100vw" className="hov-desk-zoom object-cover object-[22%_50%] md:object-[50%_50%]" />}<div aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,rgba(27,15,18,.1)_20%,rgba(27,15,18,.55)_56%,#1b0f12)] md:bg-[linear-gradient(90deg,rgba(27,15,18,0)_34%,rgba(27,15,18,.62)_70%)]" />
          <div className={cn("absolute inset-0 mx-auto flex max-w-[1440px] flex-col justify-end pb-10 md:justify-center md:pb-0", X)}><div className="md:ml-auto md:w-[54%] lg:w-[46%]"><p className="hov-rise text-[17px] text-[#E8C27A] first-letter:uppercase">{t("of", { m: monthName(m.id, loc) })}</p><h1 className={cn("hov-rise mt-3 font-display leading-[1] text-balance", app ? "text-[clamp(2.2rem,9.5vw,3.4rem)]" : "text-[clamp(2.4rem,6vw,5rem)]")}>{sayL3(m.title, loc)}</h1><p className="hov-rise mt-5 max-w-xl text-[17.5px] leading-relaxed text-white/88 [animation-delay:120ms]">{sayL3(m.lead, loc)}</p></div></div></div>
      </header>
      <div className={cn("mx-auto max-w-[1240px] pt-16 md:pt-28", !app && "hov-x")}>
        <div className="space-y-20 md:space-y-32">{m.parts.map((x, i) => (
          <section key={i} className="grid items-center gap-x-[7vw] gap-y-8 md:grid-cols-2">
            {x.img && <div data-reveal="up" className={cn("relative aspect-[4/5] overflow-hidden rounded-[26px] bg-surface", i % 2 === 1 && "md:order-2")}><Image src={x.img} alt="" fill sizes="(min-width:768px) 44vw, 92vw" className="object-cover" /></div>}
            <div className={cn("min-w-0", !x.img && "md:col-span-2 md:mx-auto md:max-w-2xl")}><h2 className="font-display text-[clamp(1.9rem,4.4vw,3.1rem)] leading-[1.04] text-balance">{sayL3(x.title, loc)}</h2><div className="mt-5 space-y-5 text-[18px] leading-[1.75]">{sayL3(x.text, loc).split(/\n{2,}/).map((y, k) => <p key={k}>{y}</p>)}</div></div>
          </section>))}</div>
        {sayL3(m.line, loc) && <p className="mx-auto my-20 max-w-4xl text-center font-display text-[clamp(2rem,6vw,4.2rem)] leading-[1.08] text-balance italic md:my-32">{sayL3(m.line, loc)}</p>}
      </div>
      {tale.length > 1 && <PieceTale tale={tale} title={p!.title} bare />}
      {p && <section className={cn("mx-auto max-w-[1240px] pt-16 md:pt-24", !app && "hov-x")}><Link href={`/shop/${p.slug}`} className="group grid items-center gap-6 overflow-hidden rounded-[28px] bg-surface p-5 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-10 sm:p-7">{img && <div className="relative aspect-[3/4] overflow-hidden rounded-[18px]"><Image src={img} alt={p.title} fill sizes="(min-width:640px) 192px, 90vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.03]" /></div>}<div className="min-w-0"><h2 className="font-display text-[clamp(1.8rem,4vw,2.8rem)] leading-tight">{p.title}</h2><p className="mt-2 text-[17px] text-muted">{[p.fabric, p.size, p.condition].filter(Boolean).join(", ")}</p><p className="mt-4 text-[1.3rem] tabular-nums">{p.sold ? t("sold") : <Price pln={p.price} eur={p.priceEur} />}</p><span className="mt-6 inline-flex min-h-13 items-center rounded-full bg-ink px-7 text-[16.5px] text-bg transition-colors group-hover:bg-plum">{t(p.sold ? "seeSold" : "see")}</span></div></Link></section>}
      {past.length > 0 && <nav aria-label={t("past")} className={cn("mx-auto max-w-[1240px] pt-16 md:pt-24", !app && "hov-x")}><h2 className="font-display text-[1.9rem] leading-tight">{t("past")}</h2><ul className="mt-5 divide-y divide-hairline border-y border-hairline">{past.map((x) => <li key={x.id}><Link href={`${base}?m=${x.id}`} className="flex min-h-16 flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-4 hover:text-gold"><span className="font-display text-[1.35rem] leading-tight">{sayL3(x.title, loc)}</span><span className="text-[16px] text-muted">{monthName(x.id, loc)}</span></Link></li>)}</ul></nav>}
    </article>
  );
}
/** The invitation in the shop. */
export async function MonthBanner({ m, className }: { m: MonthPiece; className?: string }) {
  const t = await getTranslations("PieceMonth"), loc = await getLocale(), p = await productBySlug(m.slug, loc); if (!p) return null;
  return (
    <section className={className}><Link href="/shop/month" className="group relative isolate block overflow-hidden rounded-[28px] bg-[#1b0f12] text-[#F6EDE0]"><div className="relative h-72 md:absolute md:inset-0 md:h-auto">{m.cover && <Image src={m.cover} alt="" fill sizes="(min-width:1440px) 1360px, 100vw" className="object-cover object-[16%_40%] transition-transform duration-[1400ms] group-hover:scale-[1.02] md:object-[50%_45%]" />}<div aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,rgba(27,15,18,0)_45%,#1b0f12)] md:bg-[linear-gradient(90deg,rgba(27,15,18,0)_36%,rgba(27,15,18,.66)_72%)]" /></div>
      <div className="relative -mt-6 p-6 pt-0 sm:p-9 sm:pt-0 md:mt-0 md:ml-auto md:w-[52%] md:p-14"><p className="text-[16.5px] text-[#E8C27A] first-letter:uppercase">{t("of", { m: monthName(m.id, loc) })}</p><h2 className="mt-2 font-display text-[clamp(1.9rem,4.6vw,3.4rem)] leading-[1.03] text-balance">{sayL3(m.title, loc)}</h2><span className="mt-6 inline-flex min-h-12 items-center rounded-full border border-[#E8C27A]/70 px-6 text-[16px] transition-colors group-hover:bg-[#E8C27A] group-hover:text-[#1b0f12]">{t("read")}</span></div></Link></section>
  );
}
