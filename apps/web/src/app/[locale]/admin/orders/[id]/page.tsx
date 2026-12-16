import Image from "next/image";
import { notFound } from "next/navigation";
import { getFormatter, setRequestLocale } from "next-intl/server";
import { StatusBadge } from "@/components/account/ui";
import { NoAccess } from "@/components/admin/NoAccess";
import { OrderControls } from "@/components/admin/OrderControls";
import { Card, PageHead } from "@/components/admin/ui";
import { Link } from "@/i18n/navigation";
import { getAdmin } from "@/lib/admin";

export default async function AdminOrder({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const { supabase, d, allowed } = await getAdmin();
  if (!allowed("orders")) return <NoAccess text={d.common.noAccess} />;
  const fmt = await getFormatter();
  const { data: o } = await supabase.from("orders").select("*, order_items(*)").eq("id", id).maybeSingle();
  if (!o) notFound();
  const money = (n: number) => fmt.number(Number(n), { style: "currency", currency: o.currency, maximumFractionDigits: 0 });
  const a = (o.shipping_address ?? {}) as Record<string, string>;
  return (
    <>
      <Link href="/admin/orders" className="mb-5 inline-flex h-11 items-center gap-2 rounded-full border border-black/10 px-4 text-sm text-black/70 hover:bg-black/[0.04] hover:text-black dark:border-white/15 dark:text-white/70 dark:hover:bg-white/5"><span aria-hidden className="text-base">←</span> {d.orders.title}</Link>
      <PageHead title={`${d.orders.number} #${o.number}`} lead={fmt.dateTime(new Date(o.created_at), { dateStyle: "full", timeStyle: "short" })} action={<StatusBadge status={o.status} label={d.status[o.status as keyof typeof d.status]} />} />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          <Card title={d.orders.items}>
            <ul className="divide-y divide-black/5 dark:divide-white/10">
              {(o.order_items as { id: string; slug: string | null; title: string; price: number; image: string | null; product_id: string | null }[]).map((i) => (
                <li key={i.id} className="flex items-center gap-4 py-3">
                  <div className="relative h-16 w-12 overflow-hidden rounded bg-[#0C0B0D]">{i.image && <Image src={i.image} alt="" fill sizes="48px" className="object-cover" />}</div>
                  <div className="flex-1">{i.product_id ? <Link href={`/admin/products/${i.product_id}`} className="font-medium hover:text-[#B08D57]">{i.title}</Link> : i.title}</div>
                  <p className="font-mono">{money(i.price)}</p>
                </li>
              ))}
            </ul>
            <dl className="mt-4 space-y-1 border-t border-black/5 pt-4 text-sm dark:border-white/10">
              <div className="flex justify-between"><dt className="text-black/50 dark:text-white/50">Subtotal</dt><dd className="font-mono">{money(o.subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-black/50 dark:text-white/50">{d.orders.method}: {d.orders.methods[o.shipping_method as keyof typeof d.orders.methods] ?? o.shipping_method}</dt><dd className="font-mono">{money(o.shipping)}</dd></div>
              <div className="flex justify-between text-base font-medium"><dt>{d.common.total}</dt><dd className="font-mono">{money(o.total)}</dd></div>
              <p className="pt-2 text-xs text-black/50 dark:text-white/50">{d.orders.reference}: <span className="font-mono">HOV-{o.number}</span></p>
            </dl>
          </Card>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Card title={d.orders.customer}>
              <p className="font-medium">{a.name}</p>
              <p className="text-sm"><a href={`mailto:${o.email}`} className="hover:text-[#B08D57]">{o.email}</a></p>
              {a.phone && <p className="text-sm"><a href={`tel:${a.phone}`}>{a.phone}</a></p>}
            </Card>
            <Card title={d.orders.address}>
              <p className="text-sm leading-relaxed">{[a.line1, a.line2, `${a.postcode ?? ""} ${a.city ?? ""}`.trim(), a.country].filter(Boolean).map((l) => <span key={l} className="block">{l}</span>)}</p>
            </Card>
          </div>
          {o.deliver_on && (
            <Card title={({ pl: "Prezent: dostawa na dzień", en: "Gift: deliver on", it: "Regalo: consegna il giorno" } as Record<string, string>)[locale] ?? "Gift: deliver on"}>
              <p className="flex items-center gap-2 text-sm font-medium">🎁 {new Date(`${o.deliver_on}T12:00:00`).toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</p>
            </Card>
          )}
          {o.notes && <Card title={d.orders.notes}><p className="text-sm whitespace-pre-line">{o.notes}</p></Card>}
        </div>
        <Card className="h-fit xl:sticky xl:top-6">
          <OrderControls id={o.id} status={o.status} tracking={o.tracking ?? ""} notes={o.admin_notes ?? ""} d={{ setStatus: d.orders.setStatus, tracking: d.orders.tracking, adminNotes: d.orders.adminNotes, help: d.orders.statusHelp, save: d.common.save, saved: d.common.saved, status: d.status }} />
        </Card>
      </div>
    </>
  );
}
