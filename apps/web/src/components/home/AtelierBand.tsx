import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Icon } from "@/components/icons/Icon";
import { Button } from "@/components/ui/Button";
import { getSiteImages, ph } from "@/lib/site-media";

/** Three atelier images in a staggered row with a quiet parallax, and the promise in one line. */
export async function AtelierBand() {
  const t = await getTranslations("Home.atelier");
  const { atelier } = await getSiteImages();
  const imgs = [atelier.repair, atelier.archive, atelier.packaging];
  return (
    <section className="mx-auto max-w-[1440px] hov-x pt-32">
      <div className="grid grid-cols-12 items-end gap-6">
        <div className="col-span-12 md:col-span-5">
          <p className="flex items-center gap-3 text-[11px] tracking-[0.32em] text-muted uppercase">
            <Icon name="atelier" className="h-4 w-4 text-gold" /> {t("kicker")}
          </p>
          <h2 className="mt-4 font-display text-[clamp(2.4rem,4.4vw,4rem)] leading-[1]" data-reveal="mask">{t("title")}</h2>
        </div>
        <div className="col-span-12 flex flex-col items-start gap-6 md:col-span-5 md:col-start-8">
          <p className="text-[15px] leading-relaxed text-muted" data-reveal>{t("lead")}</p>
          <Button href="/atelier" variant="link">{t("cta")} <span aria-hidden>→</span></Button>
        </div>
      </div>
      <div className="mt-14 grid grid-cols-3 gap-3 md:gap-6">
        {imgs.map((src, i) => (
          <div key={i} className={i === 1 ? "md:translate-y-16" : ""}>
            <div className="relative aspect-[4/5] overflow-hidden bg-[#0C0B0D]" data-reveal="curtain" style={{ ["--rd" as string]: `${i * 120}ms` }}>
              <Image src={src} alt="" fill placeholder={ph(src)} sizes="33vw" className="scale-110 object-cover" data-parallax={String(0.05 + i * 0.03)} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
