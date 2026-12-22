import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { PaymentInstructions } from "@/components/account/PaymentInstructions";
import { StatusBadge } from "@/components/account/ui";
import { TestPay } from "@/components/sim/TestPay";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { getSettings } from "@/lib/settings";
import { getSession } from "@/lib/supabase/server";

export default async function MyReadingsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { supabase, user } = await getSession();
  const t = await getTranslations("Account");
  const tr = await getTranslations("Readings.kinds");
  const fmt = await getFormatter();
  const settings = await getSettings();
  const { data } = await supabase.from("readings").select("id, number, kind, status, price, currency, created_at").eq("user_id", user?.id ?? "").order("created_at", { ascending: false });
  if (!data?.length)
    return (
      <div className="border border-dashed border-hairline p-12 text-center">
        <Icon name="reading" className="mx-auto h-8 w-8 text-gold" />
        <p className="mt-6 font-display text-2xl italic">{t("readingsEmpty")}</p>
        <Link href="/readings" className="mt-6 inline-block border-b border-ink pb-1 text-[11px] tracking-[0.24em] uppercase">{t("readingsDiscover")}</Link>
      </div>
    );
  return (
    <ul className="space-y-4">
      {data.map((r) => {
        const amount = fmt.number(Number(r.price), { style: "currency", currency: r.currency, maximumFractionDigits: 0 });
        return (
          <li key={r.id} className="border border-hairline p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-[10px] tracking-[0.24em] text-muted uppercase">#{r.number} · {fmt.dateTime(new Date(r.created_at), { dateStyle: "medium" })}</p>
                <p className="mt-1 font-display text-2xl">{tr(`${r.kind}.title`)}</p>
              </div>
              <div className="flex items-center gap-4">
                <StatusBadge status={r.status} label={t(`status.${r.status}`)} />
                {r.status === "paid" && (
                  <Link href={`/readings/view/${r.id}`} className="inline-flex h-11 items-center gap-2 bg-ink px-5 text-[11px] tracking-[0.24em] text-bg uppercase hover:bg-plum">
                    <Icon name="eye" className="h-4 w-4" /> {t("openReading")}
                  </Link>
                )}
              </div>
            </div>
            {r.status === "pending" && (
              <div className="mt-5">
                <PaymentInstructions payment={settings.payment} reference={`HOV-R${r.number}`} amount={amount} />
                <TestPay kind="reading" id={r.id} title={`HOV-R${r.number}`} className="mt-4" />
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
