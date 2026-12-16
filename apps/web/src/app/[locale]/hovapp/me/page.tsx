import { setRequestLocale } from "next-intl/server";
import { MeView } from "@/components/hovapp/MeView";
import { priceFormatter } from "@/lib/i18n-helpers";
import { READING_KINDS } from "@/lib/reading-kinds";
import { getSettings } from "@/lib/settings";
import { skyNow } from "@/lib/sky";

/** HOV app › Me. Prices come from Admin › Sections › HOV app and Admin › Settings (readings). */
export default async function AppMe({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings();
  const fmt = priceFormatter(locale, "PLN");
  const plans = {
    monthly: fmt.format(s.appPlans.monthly),
    yearly: fmt.format(s.appPlans.yearly),
    num: { monthly: s.appPlans.monthly, yearly: s.appPlans.yearly },
    packs: s.appPlans.packs.map((p) => ({ credits: p.credits, price: fmt.format(p.pln), pln: p.pln })),
    payments: s.appPlans.payments,
    welcome: s.appPlans.welcome,
    premiumCredits: s.appPlans.premiumCredits,
    costs: s.appPlans.costs,
  };
  const moonSign = skyNow(new Date()).planets.find((p) => p.body === "Moon")!.sign;
  const readings = READING_KINDS.map((k) => ({ kind: k, price: fmt.format(s.readingPrices[k].PLN) }));
  return <MeView moonSign={moonSign} plans={plans} readings={readings} pay={{ iban: s.payment.iban, holder: s.payment.holder, blik: s.payment.blik_phone, note: s.payment.note }} />;
}
