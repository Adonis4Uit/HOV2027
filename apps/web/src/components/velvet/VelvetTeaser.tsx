import { getTranslations } from "next-intl/server";
import { CosmicBackdrop } from "@/components/ui/CosmicBackdrop";
import { Link } from "@/i18n/navigation";
import type { Product } from "@/lib/catalog";

/** What a roped piece shows to the public: a curtain, the era, and the way in. */
export async function VelvetTeaser({ product: p }: { product: Product }) {
  const t = await getTranslations("Velvet");
  return (
    <section className="relative overflow-hidden bg-[#0C0B0D] text-[#EDE6DA]">
      <CosmicBackdrop wheel="center" />
      <div className="relative mx-auto flex min-h-[70vh] max-w-2xl flex-col items-center justify-center px-6 py-24 text-center">
        <span aria-hidden className="hov-velvet-rope mb-10 block h-px w-48" />
        <p className="text-[11px] tracking-[0.32em] text-[#C9A46A] uppercase">{t("kicker")}</p>
        <h1 className="mt-6 font-display text-[clamp(2.6rem,7vw,5rem)] leading-[0.95]">{t("teaserTitle")}</h1>
        <p className="mt-6 font-mono text-xs tracking-[0.2em] text-[#EDE6DA]/60 uppercase">{p.era} · {p.origin}</p>
        <p className="mt-6 max-w-md text-[15px] leading-relaxed text-[#EDE6DA]/70">{t("teaserLead")}</p>
        <Link href="/velvet" className="mt-10 border border-[#C9A46A] px-8 py-4 text-[11px] tracking-[0.28em] text-[#C9A46A] uppercase transition-colors hover:bg-[#C9A46A] hover:text-[#0C0B0D]">{t("enter")}</Link>
      </div>
    </section>
  );
}
