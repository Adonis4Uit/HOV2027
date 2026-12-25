import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { arcanumFace } from "@/lib/tarot";

/** D6 on the page of the gifts: three cards of the deck and the way to the voucher. */
export async function VoucherBand() {
  const t = await getTranslations("Voucher");
  return (
    <section className="mx-auto max-w-[1440px] hov-x pt-20 md:pt-28">
      <Link href="/gifts/voucher" className="group grid items-center gap-10 overflow-hidden rounded-[28px] bg-[radial-gradient(110%_120%_at_90%_0%,#4b1b36_0%,#1a0f16_60%)] px-7 py-12 text-[#F3E9DD] sm:px-12 md:grid-cols-[minmax(0,1fr)_minmax(0,.9fr)] md:py-16">
        <span className="min-w-0"><span className="block font-display text-[clamp(2.2rem,4.6vw,3.8rem)] leading-[0.98] text-balance">{t("link")}</span><span className="mt-5 block max-w-md text-[17.5px] leading-relaxed text-white/80">{t("linkLead")}</span><span className="mt-7 inline-flex min-h-14 items-center rounded-full bg-[#C9A46A] px-9 text-[17px] text-[#1A0A14]">{t("chooseCard")}</span></span>
        <span aria-hidden className="relative mx-auto flex h-[250px] w-full max-w-[380px] items-center justify-center sm:h-[300px]">{[6, 17, 19].map((n, i) => <span key={n} className="absolute aspect-[2/3] h-[82%] overflow-hidden rounded-[10px] bg-[#F3EEE6] shadow-[0_24px_50px_-20px_rgba(0,0,0,.9)] ring-1 ring-[#C9A46A]/60 transition-transform duration-700 ease-out group-hover:-translate-y-2" style={{ transform: `translateX(${(i - 1) * 58}%) rotate(${(i - 1) * 9}deg)`, zIndex: i === 1 ? 2 : 1 }}><Image src={arcanumFace(n)} alt="" fill sizes="200px" className="object-cover" /></span>)}</span>
      </Link>
    </section>
  );
}
