import Image from "next/image";
import { TiltCard } from "@/components/ui/TiltCard";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { TicketActions, VoucherTicket } from "@/components/gifts/Voucher";
import { PrintButton } from "@/components/ui/PrintButton";
import { Link } from "@/i18n/navigation";
import { getSiteImages } from "@/lib/site-media";
import { getSession } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false } };

type Gift = { code?: string; value?: number; from?: string; to?: string; sign?: string; card?: string; message?: string; ends_at?: string | null; used?: boolean; active?: boolean };

/** The gift voucher card (idea 15): who gives it, to whom, the amount, the message and the code, in the sign's theme. */
export default async function GiftCardPage({ params }: { params: Promise<{ locale: string; code: string }> }) {
  const { locale, code } = await params;
  setRequestLocale(locale);
  const { supabase } = await getSession();
  // /gift/demo: a sample card to see how it looks (Admin › Lab Test). Its code is not a real voucher.
  const demo = code === "demo";
  const { data } = code === "demo-card" ? { data: { code: "DEMO", value: 300, from: "House of Venus", to: "Venus", card: "17", active: true } } : demo ? { data: { code: "DEMO", value: 300, from: "House of Venus", to: "Venus", sign: "libra", active: true } } : await supabase.rpc("gift_card" as never, { p_code: decodeURIComponent(code) } as never);
  const g = (data ?? {}) as Gift;
  if (!g.code) notFound();
  const [t, ts, fmt, img] = await Promise.all([getTranslations("GiftCard"), getTranslations("SignsIn"), getFormatter(), getSiteImages()]);
  const sign = g.sign && g.sign in img.emblems ? g.sign : null;
  const amount = fmt.number(Number(g.value ?? 0), { style: "currency", currency: "PLN", maximumFractionDigits: 0 });
  const state = demo ? "Demo" : g.used ? t("used") : !g.active ? t("off") : g.ends_at && Date.parse(g.ends_at) < Date.now() ? t("expired") : null;
  // D6: with a card of the tarot the voucher is the illustrated ticket.
  const card = Number(g.card);
  if (card >= 1 && card <= 22) return (
    <section className="mx-auto max-w-[1040px] hov-x py-12 md:py-20">
      <h1 className="sr-only">{t("kicker")}</h1>
      <VoucherTicket d={{ card, value: Number(g.value ?? 0), to: g.to, from: g.from, message: g.message, code: g.code, until: g.ends_at }} />
      <TicketActions state={state} />
    </section>
  );
  return (
    <section className="mx-auto max-w-[880px] hov-x py-12 md:py-20">
      <div data-print-area className="relative overflow-hidden rounded-[28px] border border-[#C6A15B]/40 bg-[#0F0C16] p-8 text-[#EDE6DA] shadow-2xl md:p-14 print:rounded-none print:shadow-none">
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(198,161,91,0.22),transparent_60%),radial-gradient(ellipse_at_bottom_left,rgba(110,35,64,0.35),transparent_55%)]" />
        <div className="absolute inset-3 rounded-[22px] border border-[#C6A15B]/25 print:rounded-none" aria-hidden />
        <div className="relative grid gap-10 md:grid-cols-[1fr_220px] md:items-center">
          <div>
            <p className="font-display text-[13px] tracking-[0.42em] uppercase">House of Venus</p>
            <p className="mt-3 text-[11px] tracking-[0.36em] text-[#C6A15B] uppercase">{t("kicker")}</p>
            <h1 className="mt-8 font-display text-[clamp(2.6rem,7vw,4.6rem)] leading-[0.95]">{amount}</h1>
            <dl className="mt-8 grid grid-cols-2 gap-6 text-sm">
              <div><dt className="text-[11px] tracking-[0.24em] text-[#EDE6DA]/55 uppercase">{t("to")}</dt><dd className="mt-1 font-display text-2xl italic">{g.to}</dd></div>
              <div><dt className="text-[11px] tracking-[0.24em] text-[#EDE6DA]/55 uppercase">{t("from")}</dt><dd className="mt-1 font-display text-2xl italic">{g.from}</dd></div>
              {sign && <div className="col-span-2"><dt className="text-[11px] tracking-[0.24em] text-[#EDE6DA]/55 uppercase">{t("sign")}</dt><dd className="mt-1 text-[#C6A15B]">{t("venusIn", { sign: ts(sign as "aries") })}</dd></div>}
            </dl>
            {g.message && <p className="mt-8 max-w-md border-l border-[#C6A15B]/50 pl-5 font-display text-xl leading-snug italic whitespace-pre-line">{g.message}</p>}
          </div>
          {sign && (
            <TiltCard glare={false} className="mx-auto aspect-square w-[200px] md:w-full">
              <Image src={img.emblems[sign]!} alt="" fill sizes="220px" className="object-contain drop-shadow-[0_0_30px_rgba(198,161,91,0.35)]" />
            </TiltCard>
          )}
        </div>
        <div className="relative mt-10 flex flex-wrap items-end justify-between gap-4 border-t border-[#C6A15B]/25 pt-6">
          <div>
            <p className="text-[11px] tracking-[0.24em] text-[#EDE6DA]/55 uppercase">{t("code")}</p>
            <p className="mt-1 font-mono text-2xl tracking-[0.2em] text-[#C6A15B]">{g.code}</p>
          </div>
          <p className="max-w-xs text-xs leading-relaxed text-[#EDE6DA]/60">
            {t("how")}{g.ends_at ? ` ${t("until", { date: fmt.dateTime(new Date(g.ends_at), { dateStyle: "long" }) })}` : ""}
          </p>
        </div>
        {state && <p className="relative mt-6 rounded-full bg-white/10 px-4 py-2 text-center text-xs tracking-[0.2em] uppercase">{state}</p>}
      </div>
      <div className="mt-8 flex flex-wrap gap-3" data-print-hide>
        <PrintButton />
        <Link href="/shop" className="inline-flex h-11 items-center rounded-full bg-ink px-6 text-[11px] tracking-[0.2em] text-bg uppercase hover:bg-plum">{t("shop")}</Link>
      </div>
    </section>
  );
}
