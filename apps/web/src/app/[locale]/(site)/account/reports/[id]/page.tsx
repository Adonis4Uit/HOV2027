import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { PaymentInstructions } from "@/components/account/PaymentInstructions";
import { Icon } from "@/components/icons/Icon";
import { ReportView } from "@/components/reports/ReportView";
import { Link } from "@/i18n/navigation";
import { gl, type GenOrder } from "@/lib/gen";
import { getSettings } from "@/lib/settings";
import { getSession } from "@/lib/supabase/server";
import { getUiMedia } from "@/lib/site-media";
import { signNames } from "@/lib/i18n-helpers";

/** One report of the member: payment details while pending, then the text written by the AI. */
export default async function MyReport({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const { supabase } = await getSession();
  const t = await getTranslations("Reports");
  const fmt = await getFormatter();
  const s = await getSettings();
  const { data } = await supabase.from("gen_orders").select("*").eq("id", id).maybeSingle();
  const o = data as GenOrder | null;
  if (!o) notFound();
  const p = s.gen.products[o.product];
  const [ui, { signs }] = await Promise.all([getUiMedia(), signNames()]);
  return (
    <div className="space-y-6">
      <Link href="/account/reports" className="inline-flex items-center gap-2 text-[11px] tracking-[0.2em] text-muted uppercase hover:text-ink"><Icon name="arrow" className="h-4 w-4 rotate-180" />{t("back")}</Link>
      {o.status === "pending" && (
        <PaymentInstructions payment={s.payment} reference={`HOV-AI${o.number}`} amount={fmt.number(Number(o.price), { style: "currency", currency: o.currency, maximumFractionDigits: 0 })} />
      )}
      <ReportView id={o.id} initial={o} kicker={gl(p?.title, locale) || t("kicker")} aiLabel={s.legal.aiLabel} banner={ui["report.banner"]} signs={signs} />
    </div>
  );
}
