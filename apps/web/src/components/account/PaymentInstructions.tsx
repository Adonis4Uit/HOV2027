import { getTranslations } from "next-intl/server";
import type { Payment } from "@/lib/settings";

/** How to pay for a pending order or reading until online payments go live. */
export async function PaymentInstructions({ payment, reference, amount }: { payment: Payment; reference: string; amount: string }) {
  const t = await getTranslations("Checkout.pay");
  return (
    <div className="space-y-2 border-l-2 border-gold bg-gold/5 p-4 text-sm">
      <p className="text-[10px] tracking-[0.24em] text-muted uppercase">{t("title")}</p>
      <p>{t("amount")}: <span className="font-mono">{amount}</span></p>
      <p>{t("reference")}: <span className="font-mono">{reference}</span></p>
      {payment.iban ? (
        <p>{t("transfer")}: <span className="font-mono">{payment.iban}</span> · {payment.holder}</p>
      ) : (
        <p className="text-muted">{t("soon")}</p>
      )}
      {payment.blik_phone && <p>{t("blik")}: <span className="font-mono">{payment.blik_phone}</span></p>}
      {payment.note && <p className="text-muted">{payment.note}</p>}
    </div>
  );
}
