import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getUiMedia } from "@/lib/site-media";

/** A reading as a present: the order opens with someone else's birth data, the e-mail stays the buyer's. */
export async function GiftReading() {
  const t = await getTranslations("GiftReading");
  const ui = await getUiMedia();
  const img = ui["decor.voucher"];
  return (
    <section className="mx-auto max-w-[1440px] hov-x py-20 md:py-28">
      <div className="grid overflow-hidden rounded-3xl bg-[#0C0B0D] text-[#EDE6DA] md:grid-cols-2">
        <div className="relative min-h-[260px] md:min-h-[420px]">
          {img && <Image src={img} alt="" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />}
          <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#0C0B0D] via-transparent to-transparent md:bg-gradient-to-r md:from-transparent md:to-[#0C0B0D]" />
        </div>
        <div className="flex flex-col justify-center p-8 md:p-14">
          <p className="text-[11px] tracking-[0.32em] text-[#C9A46A] uppercase">{t("kicker")}</p>
          <h2 className="mt-4 font-display text-[clamp(2.2rem,4.4vw,3.8rem)] leading-[0.95]">{t("title")}</h2>
          <p className="mt-5 max-w-md text-[15px] leading-relaxed text-[#EDE6DA]/75">{t("lead")}</p>
          <ol className="mt-8 space-y-3 text-sm text-[#EDE6DA]/80">
            {(t.raw("steps") as string[]).map((s, i) => (
              <li key={i} className="flex gap-4"><span className="font-mono text-[11px] text-[#C9A46A]">0{i + 1}</span>{s}</li>
            ))}
          </ol>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link href="/readings?for=other&kind=complete#order" className="inline-flex h-12 items-center bg-[#EDE6DA] px-7 text-[11px] tracking-[0.26em] text-[#0C0B0D] uppercase transition-colors hover:bg-[#C9A46A]">{t("cta")}</Link>
            <Link href="/readings" className="inline-flex h-12 items-center border border-[#EDE6DA]/40 px-7 text-[11px] tracking-[0.26em] uppercase transition-colors hover:border-[#C9A46A] hover:text-[#C9A46A]">{t("all")}</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
