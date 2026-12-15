import { getTranslations } from "next-intl/server";
import { Mark } from "@/components/brand/Logo";
import { Link } from "@/i18n/navigation";

/** Shown in place of the boutique when the admin switches the shop off. */
export async function ShopClosed() {
  const t = await getTranslations("Shop.closed");
  return (
    <section className="mx-auto flex min-h-[70svh] max-w-2xl flex-col items-center justify-center px-6 py-24 text-center">
      <Mark className="h-16 w-auto text-gold" />
      <p className="mt-10 text-[11px] tracking-[0.32em] text-muted uppercase">{t("kicker")}</p>
      <h1 className="mt-6 font-display text-[clamp(2.4rem,6vw,4.4rem)] leading-[0.95]"><span className="hov-mask"><span>{t("title")}</span></span></h1>
      <p className="hov-rise mt-6 text-[15px] leading-relaxed text-muted">{t("lead")}</p>
      <div className="hov-rise mt-10 flex flex-wrap justify-center gap-4 [animation-delay:200ms]">
        <Link href="/matrix" className="inline-flex h-12 items-center bg-ink px-8 text-[11px] tracking-[0.24em] text-bg uppercase hover:bg-plum">{t("matrix")}</Link>
        <Link href="/journal" className="inline-flex h-12 items-center border border-ink px-8 text-[11px] tracking-[0.24em] uppercase hover:bg-ink hover:text-bg">{t("journal")}</Link>
      </div>
    </section>
  );
}
