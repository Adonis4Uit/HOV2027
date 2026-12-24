import { NextPages } from "@/components/ui/NextPages";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AuctionRoom } from "@/components/extras/AuctionRoom";
import { BackLink } from "@/components/ui/BackLink";
import { Link } from "@/i18n/navigation";
import { getSettings } from "@/lib/settings";
import { listAllProducts, pieceNames } from "@/lib/catalog";
import { createPublicClient } from "@/lib/supabase/public";

export const dynamic = "force-dynamic";

/** One flash auction: the piece, its story and the live room. */
export default async function AuctionPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  if (!(await getSettings("auction")).features.auction || !/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const t = await getTranslations("Extras.auction");
  const sb = createPublicClient();
  const { data: row } = await sb.from("auctions").select("id, title, image, note, product_id, status").eq("id", id).neq("status", "draft").maybeSingle();
  if (!row) notFound();
  // The auction has its own title: it follows the language only when it is the name of the piece.
  const names = await pieceNames(locale), a = { ...row, title: names.of(null, row.title) };
  const { data: p } = a.product_id ? await sb.from("products").select("slug, images, era, maker, size, fabric").eq("id", a.product_id).maybeSingle() : { data: null };
  const here = p ? (await listAllProducts(locale)).find((x) => x.slug === p.slug) : null;
  const img = a.image || p?.images?.[0] || null;
  const note = (a.note as Record<string, string> | null)?.[locale] || (a.note as Record<string, string> | null)?.en || "";
  return (
    <>
    <div className="mx-auto max-w-[1200px] hov-x pt-8">
      <BackLink href="/auctions">{t("back")}</BackLink>
      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-2">
        <div className="relative aspect-[4/5] overflow-hidden bg-ink/5">{img && <Image src={img} alt={a.title} fill priority sizes="(min-width:1024px) 50vw, 100vw" className="object-cover" />}</div>
        <div>
          <p className="text-[11px] tracking-[0.3em] text-gold uppercase">{t("kicker")}</p>
          <h1 className="mt-3 font-display hov-h1">{a.title}</h1>
          {p && <p className="mt-3 text-[11px] tracking-[0.24em] text-muted uppercase">{[p.era, p.maker, p.size, here?.fabric || p.fabric].filter(Boolean).join(" · ")}</p>}
          {note && <p className="mt-6 text-[15px] leading-relaxed whitespace-pre-line text-muted">{note}</p>}
          <div className="mt-8"><AuctionRoom id={a.id} /></div>
          {p?.slug && <Link href={`/shop/${p.slug}`} className="mt-6 inline-block text-[11px] tracking-[0.22em] uppercase underline underline-offset-4">{t("seePiece")}</Link>}
        </div>
      </div>
    </div>
      <NextPages page="auctions" />
    </>
  );
}
