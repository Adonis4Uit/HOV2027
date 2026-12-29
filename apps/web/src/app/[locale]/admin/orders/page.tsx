import { getFormatter, setRequestLocale } from "next-intl/server";
import { StatusBadge } from "@/components/account/ui";
import { getSettings } from "@/lib/settings";
import { AccountingCsv } from "@/components/admin/AccountingCsv";
import { NoAccess } from "@/components/admin/NoAccess";
import { btnGhost, Empty, PageHead } from "@/components/admin/ui";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { getAdmin } from "@/lib/admin";
import { cn } from "@/lib/cn";

const STATUSES = ["all", "pending", "paid", "shipped", "delivered", "cancelled", "refunded"];

export default async function AdminOrders({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ status?: string; q?: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { status = "all", q = "" } = await searchParams;
  const { supabase, d, allowed, role } = await getAdmin();
  if (!allowed("orders")) return <NoAccess text={d.common.noAccess} />;
  const fmt = await getFormatter(), st = await getSettings();
  let query = supabase.from("orders").select("id, number, email, status, total, currency, created_at, shipping_method, is_test, order_items(title)").order("created_at", { ascending: false }).limit(200);
  if (status !== "all") query = query.eq("status", status);
  if (q) query = /^\d+$/.test(q) ? query.eq("number", Number(q)) : query.ilike("email", `%${q.replace(/[%_]/g, "")}%`);
  const { data } = await query;
  return (
    <>
      <PageHead title={d.orders.title} lead={d.orders.lead} action={st.features.shopNotebook !== false && <Link href="/admin/orders/notebook" className={btnGhost}><Icon name="journal" className="h-4 w-4" /> {({ pl: "Notatnik sklepu", en: "The notebook of the shop", it: "Il quaderno del negozio" } as Record<string, string>)[locale] ?? "The notebook of the shop"}</Link>} />
      {/admin|shop_manager/.test(role) && <AccountingCsv eurRate={(await getSettings()).fx.eur_pln} />}
      <div className="rounded-xl border border-black/[0.06] bg-white dark:border-white/10 dark:bg-white/[0.03]">
        <div className="flex flex-col gap-3 border-b border-black/5 p-4 md:flex-row md:items-center md:justify-between dark:border-white/10">
          <div className="flex flex-wrap gap-1">
            {STATUSES.map((s) => (
              <Link key={s} href={`/admin/orders${s === "all" ? "" : `?status=${s}`}`} className={cn("inline-flex min-h-9 items-center rounded-full px-3 text-xs transition", status === s ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "text-black/60 hover:bg-black/5 dark:text-white/60")}>
                {s === "all" ? d.common.all : d.status[s as keyof typeof d.status]}
              </Link>
            ))}
          </div>
          <form className="md:w-72">
            {status !== "all" && <input type="hidden" name="status" value={status} />}
            <input name="q" defaultValue={q} placeholder={`${d.common.search} (#, email)`} className="h-10 w-full rounded-md border border-black/10 bg-white px-3 text-sm dark:border-white/15 dark:bg-white/5" />
          </form>
        </div>
        {!data?.length ? (
          <div className="p-6"><Empty>{d.common.none}</Empty></div>
        ) : (
          <>
          {/* Phones: one card per order, with state, date and total in sight. */}
          <ul className="divide-y divide-black/5 md:hidden dark:divide-white/10">
            {data.map((o) => (
              <li key={o.id}>
                <Link href={`/admin/orders/${o.id}`} className="block p-4 active:bg-black/[0.03] dark:active:bg-white/[0.04]">
                  <span className="flex items-center justify-between gap-3"><span className="font-mono text-sm">#{o.number}{o.is_test && <span className="ml-2 rounded bg-amber-400/25 px-1.5 py-0.5 font-sans text-[10px] font-semibold text-amber-700 uppercase dark:text-amber-300">Test</span>}</span><span className="font-mono text-[15px]">{fmt.number(Number(o.total), { style: "currency", currency: o.currency, maximumFractionDigits: 0 })}</span></span>
                  <span className="mt-1.5 block truncate text-sm">{o.email}</span>
                  <span className="mt-0.5 block truncate text-[13px] text-black/55 dark:text-white/55">{(o.order_items as { title: string }[]).map((i) => i.title).join(", ")}</span>
                  <span className="mt-2.5 flex items-center justify-between gap-3"><StatusBadge status={o.status} label={d.status[o.status as keyof typeof d.status]} /><span className="text-[13px] text-black/55 dark:text-white/55">{fmt.dateTime(new Date(o.created_at), { dateStyle: "medium" })}</span></span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="text-left text-[11px] tracking-[0.12em] text-black/45 uppercase dark:text-white/45">
                <tr><th className="px-4 py-3 font-medium">{d.orders.number}</th><th className="py-3 font-medium">{d.orders.customer}</th><th className="py-3 font-medium">{d.orders.items}</th><th className="py-3 font-medium">{d.common.status}</th><th className="py-3 font-medium">{d.common.date}</th><th className="px-4 py-3 text-right font-medium">{d.common.total}</th></tr>
              </thead>
              <tbody className="divide-y divide-black/5 dark:divide-white/10">
                {data.map((o) => (
                  <tr key={o.id} className="relative transition hover:bg-black/[0.02] dark:hover:bg-white/[0.03]">
                    <td className="px-4 py-3 font-mono"><Link href={`/admin/orders/${o.id}`} className="after:absolute after:inset-0 hover:text-[#B08D57]">#{o.number}</Link>{o.is_test && <span className="ml-2 rounded bg-amber-400/25 px-1.5 py-0.5 font-sans text-[9px] font-semibold tracking-[0.12em] text-amber-700 uppercase dark:text-amber-300">Test</span>}</td>
                    <td className="max-w-[220px] truncate py-3">{o.email}</td>
                    <td className="max-w-[260px] truncate py-3 text-black/60 dark:text-white/60">{(o.order_items as { title: string }[]).map((i) => i.title).join(", ")}</td>
                    <td className="py-3"><StatusBadge status={o.status} label={d.status[o.status as keyof typeof d.status]} /></td>
                    <td className="py-3 text-black/60 dark:text-white/60">{fmt.dateTime(new Date(o.created_at), { dateStyle: "medium" })}</td>
                    <td className="px-4 py-3 text-right font-mono">{fmt.number(Number(o.total), { style: "currency", currency: o.currency, maximumFractionDigits: 0 })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>
    </>
  );
}
