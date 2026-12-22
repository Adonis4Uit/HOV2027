import { EmptyBox } from "@/components/ui/EmptyBox";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { MemoryBox } from "@/components/account/MemoryBox";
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
      <EmptyBox icon="reading" title={t("readingsEmpty")} href="/readings" cta={t("readingsDiscover")} />
    );
  // The box of memories: readings already open and finished reports, newest first.
  const box = settings.features.memoryBox !== false;
  const { data: reps } = box ? await supabase.from("gen_orders").select("id, product, title, created_at").eq("user_id", user?.id ?? "").eq("status", "ready").order("created_at", { ascending: false }).limit(9) : { data: null };
  const day = (d: string) => fmt.dateTime(new Date(d), { dateStyle: "medium" });
  const letters = [
    ...data.filter((r) => r.status === "paid").map((r) => ({ id: r.id as string, title: tr(`${r.kind}.title`), at: r.created_at as string, href: `/readings/view/${r.id}` })),
    ...(reps ?? []).map((r) => ({ id: r.id as string, title: (r.title as string | null) || t("nav.reports"), at: r.created_at as string, href: `/account/reports/${r.id}` })),
  ].sort((a, b) => b.at.localeCompare(a.at)).map(({ at, ...l }) => ({ ...l, date: day(at) }));
  const tm = await getTranslations("Scenes2.memory");
  return (
    <>
    {box && letters.length > 0 && <MemoryBox letters={letters} labels={{ title: tm("title"), lead: tm("lead"), open: tm("open"), back: tm("back") }} />}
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
    </>
  );
}
