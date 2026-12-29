import { EmptyBox } from "@/components/ui/EmptyBox";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { MemoryBox } from "@/components/account/MemoryBox";
import { PaymentInstructions } from "@/components/account/PaymentInstructions";
import { StatusBadge } from "@/components/account/ui";
import { PointsPay } from "@/components/pay/PointsPay";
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
  const tg = await getTranslations("Readings");
  const fmt = await getFormatter();
  const settings = await getSettings("acc-readings");
  const { data } = await supabase.from("readings").select("id, number, kind, status, price, currency, created_at").eq("user_id", user?.id ?? "").order("created_at", { ascending: false });
  // The box of memories: readings already open and finished reports, newest first.
  const box = settings.features.memoryBox !== false;
  const { data: reps } = box ? await supabase.from("gen_orders").select("id, product, title, created_at").eq("user_id", user?.id ?? "").eq("status", "ready").order("created_at", { ascending: false }).limit(300) : { data: null };
  const day = (d: string) => fmt.dateTime(new Date(d), { dateStyle: "medium" });
  const letters = [
    ...(data ?? []).filter((r) => r.status === "paid").map((r) => ({ id: r.id as string, kind: "reading" as const, title: tr(`${r.kind}.title`), at: r.created_at as string, href: `/readings/view/${r.id}` })),
    ...(reps ?? []).map((r) => ({ id: r.id as string, kind: "report" as const, title: (r.title as string | null) || t("nav.reports"), at: r.created_at as string, href: `/account/reports/${r.id}` })),
  ].sort((a, b) => b.at.localeCompare(a.at)).map(({ at, ...l }) => ({ ...l, date: day(at) }));
  const tm = await getTranslations("Scenes2.memory");
  const memories = box && letters.length > 0 ? <MemoryBox letters={letters} /> : null;
  if (!data?.length) return <>{memories}<EmptyBox icon="reading" title={t("readingsEmpty")} href="/readings" cta={t("readingsDiscover")} /></>;
  const ICON = { astral: "venus", matrix: "star", numerology: "reading", complete: "sun", tarot: "tarot" } as const;
  return (
    <>
    {memories}
    <div className="mb-6 flex items-center gap-4" role="presentation"><span aria-hidden className="h-px flex-1 bg-[linear-gradient(90deg,transparent,var(--color-gold))]" /><h2 className="flex items-center gap-3 font-display text-2xl"><span aria-hidden className="text-sm text-gold">✦</span>{tm("list")}<span aria-hidden className="text-sm text-gold">✦</span></h2><span aria-hidden className="h-px flex-1 bg-[linear-gradient(90deg,var(--color-gold),transparent)]" /></div>
    <ul className="space-y-4">
      {data.map((r) => {
        const amount = fmt.number(Number(r.price), { style: "currency", currency: r.currency, maximumFractionDigits: 0 });
        return (
          <li key={r.id} className="relative overflow-hidden rounded-2xl border border-hairline bg-[linear-gradient(120deg,color-mix(in_srgb,var(--color-gold)_9%,transparent),transparent_55%)] p-5 transition-colors hover:border-gold/60 sm:p-6">
            <span aria-hidden className="absolute inset-y-0 left-0 w-1 bg-[linear-gradient(var(--color-gold),var(--color-plum))]" />
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4 pl-1">
              <div className="flex min-w-0 flex-1 basis-60 items-center gap-4">
                <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full border border-gold/60 bg-[radial-gradient(circle_at_35%_30%,color-mix(in_srgb,var(--color-gold)_28%,transparent),transparent_70%)] text-gold"><Icon name={ICON[r.kind as keyof typeof ICON] ?? "reading"} className="h-6 w-6" /></span>
                <div className="min-w-0">
                  <p className="font-display text-xl leading-tight text-balance sm:text-2xl">{tr(`${r.kind}.title`)}</p>
                  <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted"><span>#{r.number} · {fmt.dateTime(new Date(r.created_at), { dateStyle: "medium" })}</span>{r.status === "paid" && Number(r.price) === 0 ? <span className="text-[15px] text-ink">{tg("giftLine")}</span> : <StatusBadge status={r.status} label={t(`status.${r.status}`)} />}</p>
                </div>
              </div>
              {r.status === "paid" && (
                <Link href={`/readings/view/${r.id}`} className="inline-flex h-11 items-center gap-2 bg-ink px-5 text-[11px] tracking-[0.24em] text-bg uppercase hover:bg-plum">
                  <Icon name="eye" className="h-4 w-4" /> {t("openReading")}
                </Link>
              )}
            </div>
            {r.status === "pending" && (
              <div className="mt-5">
                <PaymentInstructions payment={settings.payment} reference={`HOV-R${r.number}`} amount={amount} />
                <PointsPay kind="reading" id={r.id} pln={Number(settings.readingPrices[r.kind as keyof typeof settings.readingPrices]?.PLN ?? 0)} item={r.kind} uid={user?.id} to={`/readings/view/${r.id}`} className="mt-4" />
                <TestPay kind="reading" id={r.id} title={`HOV-R${r.number}`} to={`/readings/view/${r.id}`} className="mt-4" />
              </div>
            )}
          </li>
        );
      })}
    </ul>
    </>
  );
}
