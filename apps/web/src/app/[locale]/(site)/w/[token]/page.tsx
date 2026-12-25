import { Price } from "@/components/shop/Price";
import { eurOf } from "@/lib/money";
import { EmptyBox } from "@/components/ui/EmptyBox";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ExtrasHead } from "@/components/extras/ExtrasHead";
import { Link } from "@/i18n/navigation";
import { pieceNames } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";
import { createPublicClient } from "@/lib/supabase/public";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

type Item = { slug: string; title: string; price: number; image: string | null; status: string; year: number | null };

/** Someone's wishlist, opened from the private link they shared (only the first name is shown). */
export default async function SharedWishlist({ params }: { params: Promise<{ locale: string; token: string }> }) {
  const { locale, token } = await params;
  setRequestLocale(locale);
  const s = await getSettings();
  if (!s.features.wishlistShare || !/^[0-9a-f]{12,40}$/.test(token)) notFound();
  const { data } = await createPublicClient().rpc("shared_wishlist", { p_token: token });
  const w = data as { name: string; items: Item[] } | null;
  if (!w) notFound();
  const names = await pieceNames(locale);
  w.items = w.items.map((i) => ({ ...i, title: names.of(i.slug, i.title) }));
  const t = await getTranslations("Extras.wishShare");
  return (
    <div className="pb-24">
      <ExtrasHead icon="gift" kicker={t("pageKicker")} title={w.name ? t("pageTitle", { name: w.name }) : t("pageTitleAnon")} lead={t("pageLead")} />
      <section className="mx-auto grid max-w-[1200px] grid-cols-2 gap-x-6 gap-y-12 hov-x lg:grid-cols-3">
        {w.items.length === 0 && <EmptyBox className="col-span-full" icon="heart" title={t("empty")} />}
        {w.items.map((p) => (
          <Link key={p.slug} href={`/shop/${p.slug}`} className="group block">
            <div className="relative aspect-[3/4] overflow-hidden bg-ink/5">
              {p.image && <Image src={p.image} alt={p.title} fill sizes="(min-width:1024px) 33vw, 50vw" className="object-cover transition-transform duration-[1400ms] group-hover:scale-105" />}
              {p.status !== "available" && <span className="absolute top-3 left-3 bg-bg/90 px-3 py-1 text-[11px] tracking-[0.16em] uppercase">{t(p.status === "sold" ? "sold" : "reserved")}</span>}
            </div>
            <h2 className="mt-3 font-display text-xl leading-tight">{p.title}</h2>
            <p className="mt-1 font-mono text-sm"><Price pln={Number(p.price)} eur={eurOf(Number(p.price), null, s.fx.eur_pln)} />{p.year ? <span className="text-muted"> · {p.year}</span> : null}</p>
          </Link>
        ))}
      </section>
    </div>
  );
}
