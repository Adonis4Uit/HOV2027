import { Icon } from "@/components/icons/Icon";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getFormatter, setRequestLocale } from "next-intl/server";
import { StatusBadge } from "@/components/account/ui";
import { NoAccess } from "@/components/admin/NoAccess";
import { normalizeReplies } from "@/lib/reply-templates";
import { LearnReply } from "@/components/admin/LearnReply";
import { ReplyBox } from "@/components/admin/ReplyBox";
import { PackSheet } from "@/components/admin/PackSheet";
import { packKind } from "@/lib/packing";
import { OrderControls } from "@/components/admin/OrderControls";
import { Card, PageHead } from "@/components/admin/ui";
import { Link } from "@/i18n/navigation";
import { getAdmin } from "@/lib/admin";
import { OrderPdfButton } from "@/components/account/OrderPdfButton";
import { getSettings } from "@/lib/settings";
import { cleanSource, sourceName, type Touch } from "@/lib/source";

export default async function AdminOrder({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const { supabase, d, allowed, role } = await getAdmin();
  if (!allowed("orders")) return <NoAccess text={d.common.noAccess} />;
  const fmt = await getFormatter();
  const { data: o } = await supabase.from("orders").select("*, order_items(*)").eq("id", id).maybeSingle();
  if (!o) notFound();
  const money = (n: number) => fmt.number(Number(n), { style: "currency", currency: o.currency, maximumFractionDigits: 0 });
  const a = (o.shipping_address ?? {}) as Record<string, string>;
  const W = (m: Record<string, string>) => m[locale] ?? m.en!;
  const set = await getSettings(), c = set.contact;
  // Where the client came from (C45), if she said yes to the statistics.
  const from = set.features.saleSource !== false ? cleanSource(((await supabase.from("order_sources" as never).select("data").eq("order_id", id).maybeSingle()).data as { data?: unknown } | null)?.data) : null;
  const touch = (x: Touch) => [sourceName(x.s, locale), x.c, x.p, x.d && fmt.dateTime(new Date(`${x.d}T12:00:00`), { day: "numeric", month: "long" })].filter(Boolean).join(" · ");
  // Ready answers: in the client's own language, filled in with this order.
  const [{ data: rt }, { data: who }] = await Promise.all([supabase.from("site_settings").select("value").eq("key", "reply_templates").maybeSingle(), o.user_id ? supabase.from("profiles").select("locale").eq("id", o.user_id).maybeSingle() : Promise.resolve({ data: null })]);
  const items = (o.order_items as { title: string; price: number }[]).map((i) => ({ title: i.title, price: money(i.price) }));
  const pdfO = { number: o.number as number, date: fmt.dateTime(new Date(o.created_at), { dateStyle: "long" }), status: d.status[o.status as keyof typeof d.status] ?? o.status, method: (d.orders.methods[o.shipping_method as keyof typeof d.orders.methods] as string | undefined) ?? o.shipping_method, tracking: o.tracking, items, subtotal: money(o.subtotal), shipping: money(o.shipping), total: money(o.total) };
  const pdfL = { pdf: W({ pl: "PDF zamówienia", en: "Order PDF", it: "PDF ordine" }), title: W({ pl: "Zamówienie", en: "Order", it: "Ordine" }), pieces: d.orders.items, subtotal: "Subtotal", shipping: d.orders.method, total: d.common.total, status: W({ pl: "Stan", en: "Status", it: "Stato" }), method: d.orders.method, tracking: d.orders.tracking, note: "", footer: [c.company || "House of Venus", c.nip ? `NIP ${c.nip}` : "", "houseofvenus.pl"].filter(Boolean).join(" · ") };
  const slip = [`## ${d.orders.customer}`, [a.name, o.email, a.phone].filter(Boolean).join("\n"), `## ${d.orders.address}`, [a.line1, a.line2, `${a.postcode ?? ""} ${a.city ?? ""}`.trim(), a.country].filter(Boolean).join("\n"), o.notes ? `## ${d.orders.notes}\n\n${o.notes}` : ""].filter(Boolean).join("\n\n");
  const pdfBtn = "inline-flex h-10 items-center gap-2 rounded-full border border-black/10 px-4 text-sm hover:bg-black/[0.04] dark:border-white/15 dark:hover:bg-white/5 disabled:opacity-50";
  const packOn = set.features.packSheet !== false && ["paid", "shipped", "delivered"].includes(o.status), lines = o.order_items as { title: string; product_id: string | null }[], ids = lines.map((i) => i.product_id).filter((x): x is string => !!x);
  const [{ data: cats }, { data: pk }] = packOn ? await Promise.all([ids.length ? supabase.from("products").select("id, category").in("id", ids) : Promise.resolve({ data: [] as { id: string; category: string }[] }), supabase.from("site_settings").select("value").eq("key", "packing").maybeSingle()]) : [{ data: null }, { data: null }];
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
              <div className="flex justify-between"><dt className="text-black/50 dark:text-white/50">{W({ pl: "Suma rzeczy", en: "Subtotal", it: "Subtotale" })}</dt><dd className="font-mono">{money(o.subtotal)}</dd></div>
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
              <p className="flex items-center gap-2 text-sm font-medium"><Icon name="gift" className="h-4 w-4" />{new Date(`${o.deliver_on}T12:00:00`).toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</p>
            </Card>
          )}
          {from && (
            <Card title={W({ pl: "Co przyniosło to zamówienie", en: "What brought this order", it: "Che cosa ha portato questo ordine" })}>
              <dl className="grid gap-4 text-sm sm:grid-cols-3">
                {[[W({ pl: "Pierwsza wizyta", en: "First visit", it: "Prima visita" }), touch(from.f)], [W({ pl: "Ostatnia przed zakupem", en: "Last before buying", it: "Ultima prima di comprare" }), touch(from.l)], [W({ pl: "Dni wizyt", en: "Days of visits", it: "Giorni di visite" }), String(from.n)]].map(([k, v]) => <div key={k}><dt className="text-[13px] text-black/55 dark:text-white/55">{k}</dt><dd className="mt-1 break-words">{v}</dd></div>)}
              </dl>
            </Card>
          )}
          {o.notes && <Card title={d.orders.notes}><p className="text-sm whitespace-pre-line">{o.notes}</p></Card>}
          {packOn && <PackSheet order={o.id} initial={(o as { packing?: unknown }).packing} items={lines.map((i) => ({ title: i.title, kind: packKind(cats?.find((c) => c.id === i.product_id)?.category, i.title) }))} cfg={pk?.value} canEdit={role === "admin"} />}
          {/* The answers have the wide column; status, tracking and notes come first on the right. */}
          <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
            {set.features.replyMemory !== false && <Card title={W({ pl: "Odpowiedz w trzech słowach", en: "Answer with three words", it: "Rispondi con tre parole" })}><LearnReply source={`order-${o.number}`} question={o.notes ?? ""} email={o.email} name={(a.name ?? "").trim().split(" ")[0] ?? ""} lang={(who as { locale?: string } | null)?.locale ?? "pl"} subject={`House of Venus · #${o.number}`} /></Card>}
            <ReplyBox initial={normalizeReplies(rt?.value)} email={o.email} lang={(who as { locale?: string } | null)?.locale ?? "pl"} canEdit={role === "admin"} vars={{ name: (a.name ?? "").trim().split(" ")[0] ?? "", number: `#${o.number}`, total: money(o.total), tracking: o.tracking ?? "" }} />
          </div>
        </div>
        <div className="h-fit space-y-4 xl:sticky xl:top-[calc(var(--admin-top,0px)+1.5rem)]">
        <Card>
          <OrderControls id={o.id} status={o.status} tracking={o.tracking ?? ""} notes={o.admin_notes ?? ""} d={{ setStatus: d.orders.setStatus, tracking: d.orders.tracking, adminNotes: d.orders.adminNotes, help: d.orders.statusHelp, save: d.common.save, saved: d.common.saved, status: d.status }} />
        </Card>
        <Card title="PDF">
          <div className="flex flex-wrap gap-2">
            <OrderPdfButton lang={locale} o={pdfO} L={pdfL} className={pdfBtn} />
            <OrderPdfButton lang={locale} o={pdfO} L={{ ...pdfL, pdf: W({ pl: "List przewozowy (do paczki)", en: "Packing slip", it: "Distinta per il pacco" }), title: W({ pl: "List przewozowy", en: "Packing slip", it: "Distinta" }) }} extra={slip} file="packing-slip" className={pdfBtn} />
          </div>
        </Card>
        </div>
      </div>
    </>
  );
}
