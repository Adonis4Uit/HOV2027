import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { SIGNS } from "@hov/astro/zodiac";
import { Link } from "@/i18n/navigation";
import { heroBtn, heroBtnGhost } from "@/components/ui/PageHero";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { SearchField } from "@/components/search/SearchPalette";
import { getSiteImages } from "@/lib/site-media";

export default async function NotFound() {
  const t = await getTranslations("NotFound");
  const ts = await getTranslations("Signs");
  const img = (await getSiteImages()).pages.mirror;
  const sign = SIGNS[new Date().getDate() % 12]!;
  return (
    <section data-lost className="relative isolate overflow-hidden bg-[#0C0B0D] text-[#EDE6DA]">
      <div aria-hidden className="absolute inset-0 -z-10">
        <Image src={img} alt="" fill preload sizes="100vw" className="hov-kenburns object-cover opacity-60" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(12,11,13,.35),rgba(12,11,13,.92)_75%)]" />
      </div>
      <div className="mx-auto flex min-h-[78svh] max-w-[900px] flex-col items-center justify-center hov-x py-24 text-center">
        <p className="hov-rise font-mono text-[11px] tracking-[0.4em] text-[#C9A46A]">404 · {t("kicker")}</p>
        <h1 className="mt-6 font-display text-[clamp(3rem,9vw,7rem)] leading-[0.9] tracking-[-0.03em]">
          <span className="hov-mask"><span>{t("title1")}</span></span>{" "}
          <span className="hov-mask [--d:160ms]"><em className="font-normal text-[#C9A46A]">{t("title2")}</em></span>
        </h1>
        <p className="hov-rise mt-7 max-w-xl text-[16px] leading-relaxed text-[#EDE6DA]/75 [animation-delay:300ms]">{t("lead")}</p>
        <SearchField className="hov-rise mt-10 max-w-lg border-[#EDE6DA]/30 text-[#EDE6DA] hover:border-[#C9A46A] [animation-delay:360ms]" />
        <div className="hov-rise mt-8 flex flex-wrap justify-center gap-3 [animation-delay:420ms]">
          <Link href="/" className={heroBtn}>{t("home")}</Link>
          <Link href="/venus" className={heroBtnGhost}>{t("venus")}</Link>
          <Link href="/journal" className={heroBtnGhost}>{t("journal")}</Link>
        </div>
        <Link href={`/venus/${sign}`} className="hov-rise group mt-14 flex items-center gap-4 border-t border-[#EDE6DA]/15 pt-6 text-left [animation-delay:560ms]">
          <SignGlyph sign={sign} className="h-12 w-12 text-[#C9A46A] transition-transform duration-500 group-hover:rotate-12" />
          <span>
            <span className="block text-[11px] tracking-[0.24em] text-[#EDE6DA]/50 uppercase">{t("detour")}</span>
            <span className="font-display text-2xl">{t("detourSign", { sign: ts(sign) })} →</span>
          </span>
        </Link>
      </div>
    </section>
  );
}
