"use client";
/** «The whole Matrix»: what the pack adds, and how to have it. Who has it already finds the way to the page that opens it all (`/matrix/complete`). */
import { useTranslations } from "next-intl";
import { GOLD_BTN } from "@/components/cycles/kit";
import { Icon } from "@/components/icons/Icon";
import { Price } from "@/components/shop/Price";
import { useSiteUi } from "@/components/ui/SiteUi";
import { Link, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import type { Payment } from "@/lib/settings";
import { PACK_EVENT, type StyleOrders, useStyleOrders } from "./hooks";
import { StylePay } from "./StylePay";

const DARK = "relative overflow-hidden rounded-[28px] border border-[#C9A46A]/70 text-[#F3E9DD] shadow-[0_24px_70px_-30px_rgba(0,0,0,.7)]", GLOW = { background: "radial-gradient(110% 100% at 90% 0%, #5a3a12 0%, #1b1012 58%)" };
export const packPage = (app?: boolean) => (app ? "/hovapp/matrix-complete" : "/matrix/complete");
const hasIt = (o: StyleOrders) => o.list.some((x) => x.kind === "pack" && x.status === "paid" && (!x.expires_at || new Date(x.expires_at) > new Date()));
const useOn = (o: StyleOrders) => (useSiteUi().features as Record<string, boolean>).matrixPack !== false && o.price?.pack.on !== false;

/** The strip right under the opening of the pages of the Matrix: the price at once, or the door for who has paid. */
export function PackBar({ app }: { app?: boolean }) {
  const t = useTranslations("MatrixPack"), o = useStyleOrders(), on = useOn(o), p = o.price?.pack, mine = hasIt(o);
  if (!on || !p || !o.ready) return null;
  return (
    <Link href={packPage(app)} className={cn(DARK, "hov-two-in group flex flex-wrap items-center gap-x-8 gap-y-4 px-6 py-5 sm:px-8")} style={GLOW}>
      <span className="min-w-0 flex-1 basis-64"><span className="block font-display text-[clamp(1.6rem,4vw,2.2rem)] leading-tight">{t(mine ? "openT" : "barT")}</span><span className="mt-1 block text-[16px] leading-snug text-white/80">{t(mine ? "openX" : "barX")}</span></span>
      {!mine && <span className="font-display text-[2.3rem] leading-none text-[#E8CB8F] tabular-nums"><Price pln={p.pln} eur={p.eur} /></span>}
      <span className={cn(GOLD_BTN, "gap-3 max-sm:w-full max-sm:justify-center")}>{t(mine ? "openGo" : "barGo")}<Icon name="arrow" className="h-4 w-4" /></span>
    </Link>
  );
}

export function PackGate({ payment, app, here, img, quiet }: { payment: Payment; app?: boolean; here: string; line: string; img?: string; /** On the page of the pack itself: nothing for who has it. */ quiet?: boolean }) {
  const t = useTranslations("MatrixPack"), o = useStyleOrders(), on = useOn(o), router = useRouter();
  if (!on) return null;
  if (hasIt(o)) return quiet ? null : (
    <section id="pack" className={cn(DARK, "scroll-mt-28 p-7 sm:p-10")} style={GLOW}>
      <h2 className="font-display text-[clamp(2rem,5vw,3.2rem)] leading-[1.02] text-balance">{t("openT")}</h2><p className="mt-3 max-w-2xl text-[18px] leading-relaxed text-white/85">{t("openX")}</p>
      <Link href={packPage(app)} className={cn(GOLD_BTN, "mt-6 gap-3")}>{t("openGo")}<Icon name="arrow" className="h-4 w-4" /></Link>
    </section>
  );
  return (
    <section id="pack" data-theme="dark" className={cn(DARK, "scroll-mt-28")} style={GLOW}>
      <div className={cn("grid items-stretch", img && !app && "lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]")}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {img && !app && <img src={img} alt="" loading="lazy" className="h-full min-h-[480px] w-full object-cover max-lg:hidden" />}
        <div className="p-6 sm:p-10 lg:p-12">
          <h2 className="font-display text-[clamp(2.4rem,6.4vw,4.2rem)] leading-[0.98] text-balance">{t("title")}</h2>
          <p className="mt-4 max-w-2xl text-[18px] leading-relaxed text-white/85">{t("lead")}</p>
          <ul className="mt-7 mb-8 grid gap-x-10 gap-y-3.5 sm:grid-cols-2">{(["person", "years", "programs", "couple", "occ", "top", "beauty"] as const).map((k) => <li key={k} className="flex items-start gap-3 text-[17px] leading-snug"><Icon name="check" className="mt-1 h-4 w-4 shrink-0 text-[#E8CB8F]" />{t(k)}</li>)}</ul>
          <StylePay o={o} kind="pack" payment={payment} app={app} here={here} line="border-[#C9A46A]/60 bg-black/25" title={t("title")} button={t("buy")} onPaid={() => { window.dispatchEvent(new Event(PACK_EVENT)); router.push(`${packPage(app)}?opened=1`); }} />
          <p className="mt-4 text-[16px] text-white/75">{t("once")}</p>
        </div>
      </div>
    </section>
  );
}
