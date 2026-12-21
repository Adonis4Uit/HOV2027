import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Countdown } from "@/components/home/Countdown";
import { Link } from "@/i18n/navigation";
import { getSettings } from "@/lib/settings";
import { createPublicClient } from "@/lib/supabase/public";

/** Flash auction banner (Venus Plus › flash): a live auction that ends within 24 hours, with its countdown. */
export async function FlashAuction({ locale, className }: { locale: string; className?: string }) {
  if (!(await getSettings()).plus.tools.flash) return null;
  const now = new Date();
  const { data } = await createPublicClient().from("auctions").select("id, title, image, start_price, currency, ends_at, status").eq("status", "live").gt("ends_at", now.toISOString()).lt("ends_at", new Date(now.getTime() + 864e5).toISOString()).order("ends_at").limit(1);
  const a = (data ?? [])[0] as { id: string; title: string; image: string | null; start_price: number; currency: string; ends_at: string } | undefined;
  if (!a) return null;
  const t = await getTranslations("FlashAuction");
  const fmt = new Intl.NumberFormat(locale, { style: "currency", currency: a.currency || "PLN", maximumFractionDigits: 0 });
  return (
    <section className={className}>
      <Link href={`/auctions/${a.id}`} className="group flex items-center gap-4 overflow-hidden rounded-[24px] border border-[#B4442F]/50 bg-[#B4442F]/10 p-3 pr-5 transition hover:border-[#B4442F]">
        <span className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-[#0C0B0D]">{a.image && <Image src={a.image} alt="" fill sizes="80px" className="object-cover" />}</span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2 text-[10px] tracking-[0.24em] text-[#B4442F] uppercase dark:text-[#E07A4E]"><span className="h-2 w-2 animate-ping rounded-full bg-current" /> {t("kicker")}</span>
          <span className="mt-1 block truncate font-display text-xl leading-tight">{a.title}</span>
          <span className="mt-0.5 block text-[12px] text-muted">{t("from", { price: fmt.format(a.start_price) })} · <Countdown to={a.ends_at} units={{ d: "d", h: "h", m: "m", s: "s" }} compact /></span>
        </span>
        <span className="hidden shrink-0 text-[10px] tracking-[0.22em] uppercase group-hover:text-[#B4442F] sm:block">{t("cta")} →</span>
      </Link>
    </section>
  );
}
