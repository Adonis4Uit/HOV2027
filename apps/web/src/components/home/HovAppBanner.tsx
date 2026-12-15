import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

/** The last band of the home page: a door into the HOV APP (on/off and picture: Admin › HOV APP; words: Admin › Texts › HovApp). */
export async function HovAppBanner({ image }: { image?: string }) {
  const t = await getTranslations("HovApp");
  return (
    <section className="px-4 pb-16 sm:px-6 sm:pb-24">
      <div className="relative mx-auto max-w-[1440px] overflow-hidden rounded-[28px] bg-[#170b16] text-[#F3ECE0]">
        {image ? (
          <Image src={image} alt="" fill sizes="100vw" className="object-cover opacity-45" />
        ) : (
          <div aria-hidden className="absolute inset-0 bg-[radial-gradient(120%_90%_at_82%_18%,#5b1f47_0%,transparent_55%),radial-gradient(90%_80%_at_8%_100%,#6E1F2B_0%,transparent_60%)]" />
        )}
        <div aria-hidden className="absolute -top-16 -right-10 font-display text-[19rem] leading-none text-[#C6A15B]/15 select-none">♀</div>
        <div className="relative flex flex-col gap-8 px-7 py-12 sm:px-14 sm:py-16 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-xl">
            <p className="text-[10px] tracking-[0.34em] text-[#C6A15B] uppercase">{t("bannerEyebrow")}</p>
            <h2 className="mt-4 font-display text-4xl leading-[1.05] sm:text-5xl">{t("bannerTitle")}</h2>
            <p className="mt-5 text-[15px] leading-relaxed text-[#F3ECE0]/75">{t("bannerText")}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/hovapp" className="inline-flex h-12 items-center rounded-full bg-[#C6A15B] px-8 text-[11px] tracking-[0.26em] text-[#170b16] uppercase transition-transform hover:scale-[1.03]">{t("bannerCta")}</Link>
            <Link href="/fitting" className="inline-flex h-12 items-center rounded-full border border-[#F3ECE0]/35 px-8 text-[11px] tracking-[0.26em] uppercase transition-colors hover:border-[#C6A15B] hover:text-[#C6A15B]">{t("bannerFitting")}</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
