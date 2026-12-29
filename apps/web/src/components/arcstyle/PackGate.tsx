"use client";
/** «The whole Matrix»: what the pack adds, and how to have it. Drawn only for who does not have it yet. */
import { useTranslations } from "next-intl";
import { Icon } from "@/components/icons/Icon";
import { useSiteUi } from "@/components/ui/SiteUi";
import { cn } from "@/lib/cn";
import type { Payment } from "@/lib/settings";
import { PACK_EVENT, useStyleOrders } from "./hooks";
import { StylePay } from "./StylePay";

export function PackGate({ payment, app, here, line, img }: { payment: Payment; app?: boolean; here: string; line: string; img?: string }) {
  const t = useTranslations("MatrixPack"), o = useStyleOrders(), f = useSiteUi().features as Record<string, boolean>;
  if (f.matrixPack === false || o.price?.pack.on === false || o.list.some((x) => x.kind === "pack" && x.status === "paid" && (!x.expires_at || new Date(x.expires_at) > new Date()))) return null;
  return (
    <section id="pack" className="scroll-mt-28">
      <div className={cn("grid items-center gap-10", img && "lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16")}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {img && <img src={img} alt="" loading="lazy" className="aspect-[4/5] w-full rounded-[24px] object-cover max-lg:hidden" />}
        <div>
          <h2 className="font-display text-[clamp(2.2rem,5.6vw,3.8rem)] leading-[1] text-balance">{t("title")}</h2>
          <p className="mt-4 max-w-2xl text-[18px] leading-relaxed">{t("lead")}</p>
          <ul className="mt-7 mb-8 grid gap-x-10 gap-y-3.5 sm:grid-cols-2">{(["occ", "top", "beauty", "programs", "years", "couple", "person"] as const).map((k) => <li key={k} className="flex items-start gap-3 text-[17px] leading-snug"><Icon name="check" className="mt-1 h-4 w-4 shrink-0 text-gold" />{t(k)}</li>)}</ul>
          <StylePay o={o} kind="pack" payment={payment} app={app} here={here} line={line} title={t("title")} button={t("buy")} onPaid={() => window.dispatchEvent(new Event(PACK_EVENT))} />
        </div>
      </div>
    </section>
  );
}
