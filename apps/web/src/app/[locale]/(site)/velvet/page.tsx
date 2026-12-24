import { Price } from "@/components/shop/Price";
import { HeroBackSlot } from "@/components/ui/PageHero";
import { NextPages } from "@/components/ui/NextPages";
import { ShopClosed } from "@/components/shop/ShopClosed";
import type { Metadata } from "next";
import Image from "next/image";
import { cookies } from "next/headers";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AddToBag } from "@/components/bag/AddToBag";
import { HoldButton } from "@/components/shop/HoldButton";
import { CosmicBackdrop } from "@/components/ui/CosmicBackdrop";
import { VelvetCode } from "@/components/velvet/VelvetCode";
import { isRoped, listAllProducts, ropeOpen } from "@/lib/catalog";
import { signNames } from "@/lib/i18n-helpers";
import { productImage } from "@/lib/media";
import { getSettings } from "@/lib/settings";
import { getSession } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Velvet" });
  return { title: `${t("title")} · House of Venus`, robots: { index: false } };
}

/** The Velvet Rope: hidden pieces, opened by a code or by the member's own Venus. */
export default async function VelvetPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!(await getSettings()).shopEnabled) return <ShopClosed />;
  const t = await getTranslations("Velvet");
  const [{ profile }, jar, settings, all, { signsIn }] = await Promise.all([getSession(), cookies(), getSettings(), listAllProducts(locale), signNames()]);
  const codes = (jar.get("hov_velvet")?.value ?? "").split(",").filter(Boolean);
  const venus = (profile?.venus_sign as string | null) ?? null;
  const roped = all.filter((p) => isRoped(p) && !p.sold);
  const open = roped.filter((p) => ropeOpen(p, codes, venus));
  const closed = roped.length - open.length;

  return (
    <>
      <header className="relative overflow-hidden bg-[#0C0B0D] text-[#EDE6DA]">
        <CosmicBackdrop wheel="center" tone="plum" />
        <HeroBackSlot />
        <div className="relative mx-auto max-w-[1200px] hov-x pt-10 pb-20 text-center md:pt-16">
          <span aria-hidden className="hov-velvet-rope mx-auto mb-10 block h-px w-56" />
          <p className="hov-rise text-[11px] tracking-[0.32em] text-[#C9A46A] uppercase">{t("kicker")}</p>
          <h1 className="mt-6 font-display hov-h1-cover">
            <span className="hov-mask"><span>{t("title1")}</span></span>{" "}
            <span className="hov-mask [--d:160ms]"><em className="font-normal text-[#C9A46A]">{t("title2")}</em></span>
          </h1>
          <p className="hov-rise mx-auto mt-8 max-w-2xl text-[16px] leading-relaxed text-[#EDE6DA]/70 [animation-delay:300ms]">{t("lead")}</p>
          <VelvetCode />
          <p className="mt-16 text-xs text-[#EDE6DA]/50">
            {venus ? t("byVenus", { sign: signsIn[venus as keyof typeof signsIn] ?? venus }) : t("signInHint")}
          </p>
        </div>
      </header>

      <section className="mx-auto max-w-[1440px] hov-x py-16 md:py-24">
        {open.length ? (
          <div className="grid grid-cols-1 gap-x-8 gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
            {open.map((p, i) => {
              const img = productImage(p);
              return (
                <article key={p.slug} className="hov-rise" style={{ animationDelay: `${i * 90}ms` }}>
                  <div className="relative aspect-[3/4] overflow-hidden bg-[#0C0B0D]">
                    {img && <Image src={img} alt={p.title} fill sizes="(min-width: 1024px) 33vw, 100vw" placeholder={typeof img === "string" ? "empty" : "blur"} className="object-cover transition-transform duration-[1.6s] ease-[var(--hov-ease)] hover:scale-105" />}
                    <span className="absolute top-4 left-4 bg-[#0C0B0D]/80 px-3 py-1.5 font-mono text-[10px] tracking-[0.24em] text-[#C9A46A] uppercase">{t("badge")}</span>
                  </div>
                  <p className="mt-5 text-[11px] tracking-[0.24em] text-muted uppercase">{p.era} · {p.origin} · {p.size}</p>
                  <h2 className="mt-2 font-display text-3xl">{p.title}</h2>
                  <p className="mt-1 font-mono text-sm"><Price pln={p.price} eur={p.priceEur} /></p>
                  {p.note && <p className="mt-3 text-sm text-muted italic">{p.note}</p>}
                  <div className="mt-5">
                    <AddToBag state={p.reserved ? "reserved" : "available"} item={{ id: p.id ?? p.slug, slug: p.slug, title: p.title, price: p.price, priceEur: p.priceEur, image: typeof img === "string" ? img : (img?.src ?? null), meta: `${p.era} · ${p.origin} · ${p.size}` }} />
                    {p.id && !p.reserved && settings.hold.enabled && <HoldButton productId={p.id} hours={settings.hold.hours} />}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <p className="mx-auto max-w-lg text-center font-display text-3xl leading-snug italic">{roped.length ? t("allClosed") : t("empty")}</p>
        )}
        {open.length > 0 && closed > 0 && <p className="mt-16 text-center text-sm text-muted">{t("moreClosed", { n: closed })}</p>}
      </section>
      <NextPages page="velvet" here="/velvet" tight />
    </>
  );
}
