import { setRequestLocale } from "next-intl/server";
import { MeView } from "@/components/hovapp/MeView";
import { priceFormatter } from "@/lib/i18n-helpers";
import { eurOf } from "@/lib/money";
import { READING_KINDS } from "@/lib/reading-kinds";
import { getSettings } from "@/lib/settings";
import { skyNow } from "@/lib/sky";

/** HOV app › Me. Prices come from Admin › Sections › HOV app and Admin › Settings (readings). */
export default async function AppMe({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings("app-me");
  const fmt = priceFormatter(locale, "PLN");
  const fe = priceFormatter(locale, "EUR");
  const rate = s.fx.eur_pln;
  const ap = s.appPlans;
  const eurM = eurOf(ap.monthly, ap.monthlyEur, rate);
  const eurY = eurOf(ap.yearly, ap.yearlyEur, rate);
  const plans = {
    monthly: fmt.format(s.appPlans.monthly),
    yearly: fmt.format(s.appPlans.yearly),
    num: { monthly: s.appPlans.monthly, yearly: s.appPlans.yearly },
    packs: s.appPlans.packs.map((p) => ({ credits: p.credits, price: fmt.format(p.pln), pln: p.pln })),
    payments: s.appPlans.payments,
    welcome: s.appPlans.welcome,
    premiumCredits: s.appPlans.premiumCredits,
    reportsPerMonth: s.features.appReports !== false ? s.appPlans.reportsPerMonth : 0,
    costs: s.appPlans.costs,
    geo: s.features.geoCurrency !== false,
    eur: { monthly: fe.format(eurM), yearly: fe.format(eurY), num: { monthly: eurM, yearly: eurY }, packs: ap.packs.map((p) => { const e = eurOf(p.pln, p.eur, rate); return { credits: p.credits, price: fe.format(e), amount: e }; }) },
  };
  const moonSign = skyNow(new Date()).planets.find((p) => p.body === "Moon")!.sign;
  const readings = READING_KINDS.map((k) => ({ kind: k, price: fmt.format(s.readingPrices[k].PLN), priceEur: fe.format(eurOf(s.readingPrices[k].PLN, s.readingPrices[k].EURfix, rate)) }));
  return <MeView contact={{ address: [s.contact.company || "House of Venus", s.contact.address].filter(Boolean).join("\n"), withdrawal: s.legal.withdrawal.on }} memberLook={s.memberLook} at={new Date().toISOString()} moonSign={moonSign} plans={plans} readings={readings} pay={{ iban: s.payment.iban, holder: s.payment.holder, blik: s.payment.blik_phone, note: s.payment.note }} />;
}
