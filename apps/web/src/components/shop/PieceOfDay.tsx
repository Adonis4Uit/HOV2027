import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Countdown } from "@/components/home/Countdown";
import { Link } from "@/i18n/navigation";
import { productBySlug } from "@/lib/catalog";
import { priceFormatter } from "@/lib/i18n-helpers";
import { productImage } from "@/lib/media";
import { createPublicClient } from "@/lib/supabase/public";

/** «Piece of the day» (Admin › Venus Lab): one piece discounted until midnight, chosen every night by the database. */
export async function PieceOfDay({ locale, className }: { locale: string; className?: string }) {
  const { data } = await createPublicClient().from("site_settings").select("key, value").in("key", ["piece_day", "piece_day_current"]);
  const m = Object.fromEntries((data ?? []).map((r: { key: string; value: unknown }) => [r.key, r.value])) as { piece_day?: { on?: boolean }; piece_day_current?: { slug?: string; until?: string; percent?: number } };
  const cur = m.piece_day_current;
  if (!m.piece_day?.on || !cur?.slug || !cur.until || Date.parse(cur.until) < Date.now()) return null;
  const p = await productBySlug(cur.slug);
  if (!p || p.sold || p.reserved) return null;
  const t = await getTranslations("PieceDay");
  const price = priceFormatter(locale);
  const im = productImage(p);
  return (
    <section className={className}>
      <Link href={`/shop/${p.slug}`} className="group relative grid overflow-hidden rounded-[28px] bg-[#0F0C16] text-[#F3ECE0] sm:grid-cols-[minmax(0,260px)_1fr]">
        <span className="relative block aspect-[4/3] overflow-hidden sm:aspect-auto sm:min-h-[260px]">{im && <Image src={im} alt={p.title} fill sizes="(min-width:640px) 260px, 100vw" className="object-cover transition duration-[1.2s] group-hover:scale-105" />}</span>
        <span className="relative flex flex-col justify-center gap-3 p-6 md:p-10">
          <span aria-hidden className="absolute -top-20 -right-20 h-64 w-64 rounded-full bg-[#C6A15B]/15 blur-3xl" />
          <span className="relative inline-flex w-fit items-center gap-2 rounded-full bg-[#C6A15B] px-3 py-1 text-[10px] tracking-[0.24em] text-[#0F0C16] uppercase">★ {t("kicker")} · −{cur.percent ?? ""}%</span>
          <span className="relative font-display text-[clamp(1.8rem,4vw,2.8rem)] leading-[1.02]">{p.title}</span>
          <span className="relative flex flex-wrap items-baseline gap-3"><span className="font-display text-3xl text-[#C6A15B]">{price.format(p.price)}</span>{p.was && <span className="text-white/50 line-through">{price.format(p.was)}</span>}</span>
          <span className="relative text-[12px] tracking-[0.14em] text-white/70 uppercase">{t("ends")} <Countdown to={cur.until} units={{ d: "d", h: "h", m: "m", s: "s" }} /></span>
          <span className="relative mt-2 text-[11px] tracking-[0.22em] uppercase group-hover:text-[#C6A15B]">{t("cta")} →</span>
        </span>
      </Link>
    </section>
  );
}
