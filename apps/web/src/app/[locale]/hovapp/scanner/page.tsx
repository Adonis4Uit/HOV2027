import { lightImg } from "@/lib/light-img";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getUiMedia } from "@/lib/site-media";

export const revalidate = 300;
const CARDS = [
  { key: "self", href: "/hovapp/self", badge: "✦ Selfie", img: "app.self", scan: true },
  { key: "wardrobe", href: "/hovapp/scanner/wardrobe", badge: "✦ Foto", img: "app.wardrobe", scan: true },
  { key: "fitting", href: "/hovapp/fitting", badge: "✦ 3D", img: "app.fitting", scan: false },
] as const;

/** HOV app › Scanner: the choice. Scan yourself (face and figure), scan a piece of your wardrobe, or step into the fitting room. */
export default async function AppScanner({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, media] = await Promise.all([getTranslations("HovApp.scanner"), getUiMedia()]);
  return (
    <div className="space-y-8">
      <header className="text-center">
        <p className="text-[11px] tracking-[0.24em] text-[color:var(--app-gold)] uppercase">{t("kicker")}</p>
        <h1 className="mt-2 font-display text-[clamp(2.4rem,8vw,3.6rem)] leading-[0.95]">{t("chooseTitle")}</h1>
        <p className="mx-auto mt-3 max-w-md text-sm text-[color:var(--app-ink)]/65">{t("chooseLead")}</p>
      </header>
      <div className="grid gap-4">
        {CARDS.map((c, i) => (
          <Link key={c.key} href={c.href} className="group relative block min-h-[15.5rem] overflow-hidden rounded-[2rem] border border-white/10 bg-[color:var(--app-panel)] transition-transform duration-500 hover:-translate-y-0.5 hover:border-[color:var(--app-gold)]/60 sm:min-h-[17rem]" style={{ animation: `hov-app-in .7s ${i * 110}ms backwards` }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img {...lightImg(media[c.img], 390)} alt="" loading={i ? "lazy" : "eager"} className="absolute inset-0 h-full w-full object-cover opacity-90 transition-transform duration-[1400ms] ease-out group-hover:scale-[1.06]" />
            <span aria-hidden className="absolute inset-0 bg-[linear-gradient(100deg,rgb(var(--app-deep)/.94)_0%,rgb(var(--app-deep)/.72)_42%,rgb(var(--app-deep)/.1)_100%)]" />
            {c.scan && <span aria-hidden className="pointer-events-none absolute inset-x-0 h-20 animate-[hov-scanline_3.4s_ease-in-out_infinite] bg-[linear-gradient(180deg,transparent,rgb(var(--app-halo)/.35)_85%,var(--app-glow))] mix-blend-screen" style={{ animationDelay: `${i * 0.9}s` }} />}
            <span className="relative flex h-full min-h-[15.5rem] max-w-[19rem] flex-col justify-end p-6 sm:min-h-[17rem] sm:p-8">
              <span className="self-start rounded-full border border-[color:var(--app-gold)]/60 bg-black/30 px-2.5 py-1 text-[11px] tracking-[0.11em] text-[color:var(--app-glow)] uppercase backdrop-blur">{c.badge}</span>
              <span className="mt-3 block font-display text-[1.9rem] leading-[1.02] sm:text-4xl">{t(`${c.key}.title`)}</span>
              <span className="mt-2 block text-sm leading-relaxed text-[color:var(--app-ink)]/75">{t(`${c.key}.text`)}</span>
              <span className="mt-4 inline-flex items-center gap-2 text-[11px] tracking-[0.19em] text-[color:var(--app-gold)] uppercase">{t(`${c.key}.open`)} <span className="transition-transform duration-300 group-hover:translate-x-1">→</span></span>
            </span>
          </Link>
        ))}
      </div>
      <p className="text-center text-[11px] text-[color:var(--app-ink)]/45">{t("privacy")}</p>
    </div>
  );
}
