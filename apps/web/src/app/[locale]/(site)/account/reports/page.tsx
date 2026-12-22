import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { gl, type GenOrder } from "@/lib/gen";
import { getSettings } from "@/lib/settings";
import { getSession } from "@/lib/supabase/server";

/** Account › Reports: the reports the AI wrote for the member (gen_orders). */
export default async function MyReports({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { supabase, user } = await getSession();
  const t = await getTranslations("Reports");
  const fmt = await getFormatter();
  const g = (await getSettings()).gen;
  const { data } = await supabase.from("gen_orders").select("id, number, product, status, price, currency, credits, method, title, created_at, gift").eq("user_id", user?.id ?? "").order("created_at", { ascending: false });
  const rows = (data as GenOrder[] | null) ?? [];
  if (!rows.length)
    return (
      <div className="border border-dashed border-hairline p-12 text-center">
        <Icon name="journal" className="mx-auto h-8 w-8 text-gold" />
        <p className="mt-6 font-display text-2xl italic">{t("empty")}</p>
        <Link href="/reports" className="mt-6 inline-block border-b border-ink pb-1 text-[11px] tracking-[0.24em] uppercase">{t("discover")}</Link>
      </div>
    );
  return (
    <ul className="space-y-4">
      {rows.map((r) => {
        const p = g.products[r.product];
        return (
          <li key={r.id}>
            <Link href={`/account/reports/${r.id}`} className="group flex items-center justify-between gap-4 border border-hairline p-4 transition-colors hover:border-gold sm:p-5">
              <div className="flex min-w-0 items-center gap-4">
                {p?.icon ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.icon} alt="" className="h-14 w-14 shrink-0 rounded-xl object-cover" />
                ) : <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-gold text-gold"><Icon name="journal" className="h-6 w-6" /></span>}
                <div className="min-w-0">
                  <p className="text-[10px] tracking-[0.24em] text-muted uppercase">#{r.number} · {fmt.dateTime(new Date(r.created_at), { dateStyle: "medium" })}</p>
                  <p className="mt-1 font-display text-xl leading-tight text-balance">{r.title || gl(p?.title, locale) || r.product}</p>
                  <p className={`mt-1.5 text-xs ${r.status === "ready" ? "text-gold" : "text-muted"}`}>{t(`st.${r.status}` as "st.ready")}</p>
                </div>
              </div>
              <span aria-hidden className="shrink-0 text-muted group-hover:text-gold">→</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
