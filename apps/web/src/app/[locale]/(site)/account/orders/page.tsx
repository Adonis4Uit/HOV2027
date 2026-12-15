import Image from "next/image";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { CancelOrderButton } from "@/components/account/CancelOrderButton";
import { StatusBadge } from "@/components/account/ui";
import { Link } from "@/i18n/navigation";
import { getSession } from "@/lib/supabase/server";
import { getUiMedia } from "@/lib/site-media";

type Order = {
  id: string; number: number; status: string; total: number; subtotal: number; shipping: number; currency: string; created_at: string;
  tracking: string | null; shipping_method: string | null;
  order_items: { id: string; slug: string | null; title: string; price: number; image: string | null }[];
};

export default async function OrdersPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { supabase } = await getSession();
  const t = await getTranslations("Account");
  const fmt = await getFormatter();
  const { data } = await supabase
    .from("orders")
    .select("id, number, status, total, subtotal, shipping, currency, created_at, tracking, shipping_method, order_items(id, slug, title, price, image)")
    .order("created_at", { ascending: false });
  const orders = (data ?? []) as Order[];
  const money = (n: number, c: string) => fmt.number(Number(n), { style: "currency", currency: c, maximumFractionDigits: 0 });
  if (!orders.length)
    return (
      <div className="border border-dashed border-hairline p-12 text-center">
        <span className="relative mx-auto mb-6 block h-40 w-40 overflow-hidden rounded-full ring-1 ring-hairline"><Image src={(await getUiMedia())["empty.orders"]!} alt="" fill sizes="160px" className="object-cover" /></span>
        <p className="font-display text-2xl italic">{t("orders.empty")}</p>
        <Link href="/shop" className="mt-6 inline-block border-b border-ink pb-1 text-[11px] tracking-[0.24em] uppercase">{t("orders.browse")}</Link>
      </div>
    );
  return (
    <ul className="space-y-6">
      {orders.map((o) => (
        <li key={o.id} className="border border-hairline">
          <header className="flex flex-wrap items-center justify-between gap-4 border-b border-hairline bg-ink/[0.02] px-6 py-4">
            <div className="flex items-center gap-4">
              <p className="font-mono text-sm">#{o.number}</p>
              <StatusBadge status={o.status} label={t(`status.${o.status}`)} />
            </div>
            <p className="text-xs text-muted">{fmt.dateTime(new Date(o.created_at), { dateStyle: "long" })}</p>
          </header>
          <div className="grid grid-cols-1 gap-6 p-6 md:grid-cols-[1fr_240px]">
            <ul className="space-y-4">
              {o.order_items.map((i) => (
                <li key={i.id} className="flex items-center gap-4">
                  <div className="relative aspect-[3/4] w-14 shrink-0 overflow-hidden bg-[#0C0B0D]">
                    {i.image && <Image src={i.image} alt="" fill sizes="56px" className="object-cover" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    {i.slug ? <Link href={`/shop/${i.slug}`} className="font-display text-lg hover:text-gold">{i.title}</Link> : <p className="font-display text-lg">{i.title}</p>}
                  </div>
                  <p className="font-mono text-sm">{money(i.price, o.currency)}</p>
                </li>
              ))}
            </ul>
            <dl className="space-y-2 text-sm md:border-l md:border-hairline md:pl-6">
              <div className="flex justify-between"><dt className="text-muted">{t("orders.subtotal")}</dt><dd className="font-mono">{money(o.subtotal, o.currency)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">{t("orders.shipping")}</dt><dd className="font-mono">{money(o.shipping, o.currency)}</dd></div>
              <div className="flex justify-between border-t border-hairline pt-2 font-medium"><dt>{t("orders.total")}</dt><dd className="font-mono">{money(o.total, o.currency)}</dd></div>
              {o.tracking && <p className="pt-2 text-xs text-muted">{t("orders.tracking")}: <span className="font-mono text-ink">{o.tracking}</span></p>}
              {o.status === "pending" && (
                <div className="space-y-3 pt-4">
                  <p className="text-xs leading-relaxed text-muted">{t("orders.pendingNote")}</p>
                  <CancelOrderButton id={o.id} />
                </div>
              )}
            </dl>
          </div>
        </li>
      ))}
    </ul>
  );
}
