import { PackPhotos } from "@/components/account/PackPhotos";
import { EmptyBox } from "@/components/ui/EmptyBox";
import { Icon } from "@/components/icons/Icon";
import Image from "next/image";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { CancelOrderButton } from "@/components/account/CancelOrderButton";
import { Returns } from "@/components/account/Returns";
import { StatusBadge } from "@/components/account/ui";
import { TestPay } from "@/components/sim/TestPay";
import { Link } from "@/i18n/navigation";
import { getSession } from "@/lib/supabase/server";
import { getUiMedia } from "@/lib/site-media";
import { pieceNames } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";
import { OrderTimeline } from "@/components/extras/OrderTimeline";
import { OrderPdfButton } from "@/components/account/OrderPdfButton";

const STEPS = ["pending", "paid", "shipped", "delivered"] as const;

type Order = {
  id: string; number: number; status: string; total: number; subtotal: number; shipping: number; currency: string; created_at: string;
  tracking: string | null; shipping_method: string | null; deliver_on: string | null; packing?: unknown;
  order_items: { id: string; slug: string | null; title: string; price: number; image: string | null }[];
};

export default async function OrdersPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { supabase, user } = await getSession();
  const t = await getTranslations("Account");
  const fmt = await getFormatter();
  const { data } = await supabase
    .from("orders")
    .select("id, number, status, total, subtotal, shipping, currency, created_at, tracking, shipping_method, deliver_on, packing, order_items(id, slug, title, price, image)")
    // The staff may read every order: here only their own.
    .eq("user_id", user?.id ?? "")
    .order("created_at", { ascending: false });
  const names = await pieceNames(locale), orders = ((data ?? []) as Order[]).map((o) => ({ ...o, order_items: o.order_items.map((i) => ({ ...i, title: names.of(i.slug, i.title) })) }));
  const mail = (await getSettings()).contact.email;
  const money = (n: number, c: string) => fmt.number(Number(n), { style: "currency", currency: c, maximumFractionDigits: 0 });
  const st0 = await getSettings("acc-orders"), packed = st0.features.packSheet !== false, steps = st0.features.returnSteps !== false, form = st0.legal.withdrawal.on, tr = await getTranslations("PieceReturns");
  const returns = steps ? <Returns address={[st0.contact.company || "House of Venus", st0.contact.address].filter(Boolean).join("\n")} form={form} /> : null;
  if (!orders.length)
    return (
      <div className="space-y-12">
        <EmptyBox image={(await getUiMedia())["empty.orders"]!} title={t("orders.empty")} href="/shop" cta={t("orders.browse")} />
        {returns}
      </div>
    );
  const legend = ["pending", "paid", "shipped", "delivered", "cancelled", "refunded"] as const;
  const tl = await getTranslations("Legal");
  const st = await getSettings();
  const pdfL = { pdf: t("orders.pdf"), title: t("orders.pdfTitle"), pieces: t("orders.pdfPieces"), subtotal: t("orders.subtotal"), shipping: t("orders.shipping"), total: t("orders.total"), status: t("orders.pdfStatus"), method: t("orders.pdfMethod"), tracking: t("orders.tracking"), note: t("orders.pdfNote"), footer: [st.contact.company || "House of Venus", st.contact.nip ? `NIP ${st.contact.nip}` : "", "houseofvenus.pl"].filter(Boolean).join(" · ") };
  return (
    <div className="space-y-6">
    {form && !steps && (
      <Link href="/withdrawal" className="flex items-center justify-between gap-3 rounded-2xl border border-hairline px-5 py-4 text-sm transition-colors hover:border-gold">
        <span className="flex items-center gap-3"><Icon name="arrow" className="h-4 w-4 rotate-180 text-gold" />{tl("w.open")}</span>
        <span className="text-[11px] tracking-[0.16em] text-muted uppercase">{t("orders.days14")}</span>
      </Link>
    )}
    {/* What each state means (also in the e-mails sent at every change). */}
    <details className="group rounded-2xl border border-hairline px-5 py-4 open:pb-5">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[11px] tracking-[0.24em] uppercase">
        {t("orders.legendTitle")}
        <span aria-hidden className="text-gold transition-transform group-open:rotate-45">＋</span>
      </summary>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {legend.map((st) => (
          <li key={st} className="flex items-start gap-3 text-sm leading-relaxed">
            <span className="mt-0.5 shrink-0"><StatusBadge status={st} label={t(`status.${st}`)} /></span>
            <span className="text-muted">{t(`orders.legend.${st}`)}</span>
          </li>
        ))}
      </ul>
    </details>
    <ul className="space-y-6">
      {orders.map((o) => (
        <li key={o.id} id={`o-${o.number}`} className="scroll-mt-28 overflow-hidden rounded-2xl border border-hairline">
          <header className="flex flex-wrap items-center justify-between gap-4 border-b border-hairline bg-ink/[0.02] px-6 py-4">
            <div className="flex items-center gap-4">
              <p className="font-mono text-sm">#{o.number}</p>
              <StatusBadge status={o.status} label={t(`status.${o.status}`)} />
            </div>
            <p className="text-xs text-muted">{fmt.dateTime(new Date(o.created_at), { dateStyle: "long" })}</p>
          </header>
          {!["cancelled", "refunded"].includes(o.status) && <OrderTimeline status={o.status} deliverOn={o.deliver_on} labels={Object.fromEntries(STEPS.map((st) => [st, t(`status.${st}`)]))} />}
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
              {o.tracking && (
                <p className="pt-2 text-xs text-muted">
                  {t("orders.tracking")}: <span className="font-mono text-ink">{o.tracking}</span>
                  {!/^https?:/.test(o.tracking) && (
                    <a href={`https://parcelsapp.com/${locale === "pl" ? "pl" : locale === "it" ? "it" : "en"}/tracking/${encodeURIComponent(o.tracking)}`} target="_blank" rel="noopener noreferrer" className="mt-1 block text-gold underline-offset-4 hover:underline">{t("orders.track")} ↗</a>
                  )}
                </p>
              )}
              <div className="flex flex-wrap gap-x-4 gap-y-1 pt-3 text-xs">
                <Link href="/help" className="text-muted underline-offset-4 hover:text-ink hover:underline">{t("orders.help")}</Link>
                {form && steps && ["shipped", "delivered"].includes(o.status) && <Link href={`/withdrawal?order=HOV-${o.number}&items=${encodeURIComponent(o.order_items.map((i) => i.title).join("; ").slice(0, 600))}`} className="text-muted underline-offset-4 hover:text-ink hover:underline">{tr("start")}</Link>}
                {mail && <a href={`mailto:${mail}?subject=${encodeURIComponent(`House of Venus #${o.number}`)}`} className="text-muted underline-offset-4 hover:text-ink hover:underline">{t("orders.write")}</a>}
                <OrderPdfButton lang={locale} L={pdfL} o={{ number: o.number, date: fmt.dateTime(new Date(o.created_at), { dateStyle: "long" }), status: t(`status.${o.status}`), method: o.shipping_method, tracking: o.tracking, items: o.order_items.map((i) => ({ title: i.title, price: money(i.price, o.currency) })), subtotal: money(o.subtotal, o.currency), shipping: money(o.shipping, o.currency), total: money(o.total, o.currency) }} />
              </div>
              {o.status === "pending" && (
                <div className="space-y-3 pt-4">
                  <p className="text-xs leading-relaxed text-muted">{t("orders.pendingNote")}</p>
                  <CancelOrderButton id={o.id} />
                  <TestPay kind="order" id={o.id} title={`HOV-${o.number}`} />
                </div>
              )}
            </dl>
          </div>
          {packed && !!o.packing && <PackPhotos packing={o.packing} />}
        </li>
      ))}
    </ul>
    {returns && <div className="pt-8">{returns}</div>}
    </div>
  );
}
