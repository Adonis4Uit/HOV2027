import { SIGNS } from "@hov/astro/zodiac";
import { getTranslations } from "next-intl/server";
import { Logo, Mark } from "@/components/brand/Logo";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { getSettings, type Contact } from "@/lib/settings";
import { labelOf, type FooterCol, type PaymentMethod } from "@/lib/site-structure";
import { NewsletterForm } from "./NewsletterForm";
import { linkAllowed, SECTIONS_DEFAULT, type Sections } from "@/lib/sections";
import { pageOn } from "@/lib/places";
import { PaymentMarks } from "./PaymentMarks";
import { SocialIcon, SOCIAL_NAMES } from "@/components/icons/SocialIcons";
import Image from "next/image";
import { getSiteImages } from "@/lib/site-media";
import { MoonGlyph } from "@/components/sky/MoonGlyph";
import { skyNow } from "@/lib/sky";
import { ComfortButton } from "./Comfort";
import { CookieSettingsButton } from "@/components/legal/LegalClient";
import { LEGAL_SLUGS, legalTemplate, asLang } from "@/lib/legal-docs";
import type { LegalSettings } from "@/lib/legal";

/** The twelve glyphs turning slowly around the house mark: the footer's signature. */
function ZodiacSeal() {
  return (
    <div className="relative h-36 w-36 md:h-44 md:w-44" aria-hidden>
      <svg viewBox="0 0 200 200" className="absolute inset-0 h-full w-full text-gold">
        <circle cx="100" cy="100" r="98" fill="none" stroke="currentColor" strokeWidth="0.6" className="hov-draw" pathLength={1} />
        <circle cx="100" cy="100" r="62" fill="none" stroke="currentColor" strokeWidth="0.4" strokeDasharray="1 5" opacity="0.7" />
      </svg>
      <div className="hov-orbit absolute inset-0">
        {SIGNS.map((s, i) => (
          <span
            key={s}
            className="absolute top-1/2 left-1/2 -mt-2.5 -ml-2.5 text-gold"
            style={{ transform: `rotate(${i * 30}deg) translateY(calc(-1 * var(--seal-r))) rotate(${-i * 30}deg)` }}
          >
            <Icon name={ZODIAC_ICONS[s]} className="h-5 w-5" />
          </span>
        ))}
      </div>
      <div className="absolute inset-0 flex items-center justify-center">
        <Mark className="h-12 w-auto text-ink md:h-14" />
      </div>
    </div>
  );
}

export async function SiteFooter({ shopEnabled = true, contact, paymentMethods = [], columns, locale, sections = SECTIONS_DEFAULT, legal }: { shopEnabled?: boolean; contact: Contact; paymentMethods?: PaymentMethod[]; columns: FooterCol[]; locale: string; sections?: Sections; legal?: LegalSettings }) {
  const tl = await getTranslations("Legal");
  const socials = (["instagram", "tiktok", "facebook", "pinterest"] as const).map((n) => [n, contact[n]] as const).filter(([, url]) => url);
  const t = await getTranslations("Footer");
  const tc = await getTranslations("Comfort");
  const tcn = await getTranslations("ClientNews");
  const { clientNews, features, placeOff } = await getSettings(), news = clientNews.on;
  const [ta, tsg] = await Promise.all([getTranslations("Astrology"), getTranslations("Signs")]);
  const sky = skyNow();
  const tp = ta.raw("phases") as string[];
  const venusSign = sky.planets.find((p) => p.body === "Venus")!.sign as Parameters<typeof tsg>[0];
  const newsletterImg = (await getSiteImages()).pages.newsletter;
  const tr = (k: string) => t(k as Parameters<typeof t>[0]);
  const cols = columns
    .filter((c) => c.visible !== false && (shopEnabled || !c.shopOnly))
    .map((c) => ({
      title: labelOf({ key: c.key, label: c.title }, locale, tr),
      links: c.links.filter((x) => x.visible !== false && (shopEnabled || !x.shopOnly) && linkAllowed(x.href, sections) && pageOn(x.href, features, placeOff)).map((x) => [x.href, labelOf(x, locale, tr)] as const),
    }))
    .filter((c) => c.links.length);
  return (
    <footer className="mt-12 border-t border-hairline md:mt-12 lg:mt-16">
      <div className={`mx-auto grid max-w-[1440px] grid-cols-12 gap-x-6 gap-y-12 px-6 ${sections.newsletter ? "pt-0" : "pt-10"} pb-14 sm:pt-10 md:pt-10 md:pb-16 lg:pt-12 lg:pb-20`}>
        <div className="col-span-12 lg:col-span-4">
          {sections.newsletter && (
            <div className="relative isolate hov-bleed hov-x overflow-hidden py-8 sm:mx-0 sm:p-8">
              <div aria-hidden className="absolute inset-0 -z-10 bg-[#0C0B0D]">
                <Image src={newsletterImg} alt="" fill sizes="(min-width: 1024px) 34vw, 100vw" className="object-cover opacity-55" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0C0B0D] via-[#0C0B0D]/60 to-[#0C0B0D]/20" />
              </div>
              <div className="text-[#EDE6DA] [&_form]:border-[#EDE6DA]/60 [&_input]:text-[#EDE6DA] [&_input]:placeholder:text-[#EDE6DA]/50">
                <p className="font-display text-3xl leading-tight md:text-4xl">{t("newsletterTitle")}</p>
                <NewsletterForm />
                <p className="mt-4 max-w-md text-xs text-[#EDE6DA]/60">{t("newsletterNote")}</p>
              </div>
            </div>
          )}
        </div>
        <div className="col-span-12 grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-4 lg:col-span-7 lg:col-start-6" data-stagger>
          {cols.map((c) => (
            <div key={c.title}>
              <p className="mb-5 text-[11px] tracking-[0.28em] text-muted uppercase">{c.title}</p>
              <ul className="space-y-3 text-sm">
                {c.links.map(([href, label]) => (
                  <li key={href + label}>
                    <Link href={href} prefetch={false} {...(/^https?:/.test(href) ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="group inline-flex items-center gap-2 transition-colors hover:text-gold">
                      <span className="h-px w-0 bg-gold transition-all duration-500 group-hover:w-3" />
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Signature: a turning zodiac seal, the logo at reading size, and a gold rule that draws itself. */}
      <div className="mx-auto max-w-[1440px] hov-x">
        <div className="relative flex flex-col items-center gap-8 border-t border-hairline py-16 md:flex-row md:justify-between md:gap-12 md:py-20" data-reveal="rise">
          <div className="order-2 max-w-xs text-center md:order-1 md:text-left">
            <p className="font-display text-2xl leading-snug italic">{t("motto")}</p>
            <p className="mt-3 font-mono text-[11px] tracking-[0.19em] text-muted uppercase">{t("place")}</p>
          </div>
          <div className="order-1 flex flex-col items-center gap-6 md:order-2">
            <ZodiacSeal />
            <Logo className="h-9 w-auto text-ink md:h-11" />
          </div>
          <div className="order-3 flex flex-col items-center gap-3 text-center md:max-w-xs md:items-end md:text-right">
            <div className="flex flex-wrap justify-center gap-2.5 md:justify-end">
              {socials.map(([n, url]) => (
                <a key={n} href={url} target="_blank" rel="noopener noreferrer" aria-label={SOCIAL_NAMES[n]} title={SOCIAL_NAMES[n]} className="group flex h-11 w-11 items-center justify-center rounded-full border border-hairline transition-all duration-500 hover:-translate-y-0.5 hover:border-gold hover:bg-gold hover:text-bg">
                  <SocialIcon network={n} className="h-[18px] w-[18px] transition-transform duration-500 group-hover:scale-110" />
                </a>
              ))}
            </div>
            {sections.social !== false && <Link href="/social" prefetch={false} className="text-[11px] tracking-[0.22em] text-muted uppercase hover:text-gold">@houseofvenus.pl · Social →</Link>}
            {contact.email && <a href={`mailto:${contact.email}`} className="text-sm transition-colors hover:text-gold">{contact.email}</a>}
            {contact.phone && <a href={`tel:${contact.phone.replace(/\s/g, "")}`} className="font-mono text-xs text-muted hover:text-ink">{contact.phone}</a>}
            <p className="font-mono text-[11px] tracking-[0.19em] text-muted uppercase">{contact.address || t("signature")}</p>
            {news && <Link href="/whats-new" prefetch={false} className="text-sm transition-colors hover:text-gold">{tcn("title")} →</Link>}
            {sections.comfort !== false && (
              <ComfortButton
                className="mt-2"
                labels={{ open: tc("open"), title: tc("title"), lead: tc("lead"), size: tc("size"), sizes: tc.raw("sizes") as string[], contrast: tc("contrast"), motion: tc("motion"), readable: tc("readable"), links: tc("links"), spacing: tc("spacing"), reset: tc("reset"), close: tc("close"), note: tc("note") }}
              />
            )}
            {sections.astrology !== false && (
              <Link href="/astrology#moon" prefetch={false} className="mt-2 inline-flex items-center gap-2 rounded-full border border-hairline px-3 py-1.5 text-[11px] tracking-[0.13em] text-muted uppercase transition-colors hover:border-gold hover:text-ink">
                <MoonGlyph angle={sky.moon.angle} className="h-4 w-4" /> {tp[sky.moon.step]} · ♀ {tsg(venusSign)}
              </Link>
            )}
          </div>
        </div>
      </div>
      {legal?.footerLinks !== false && (
        <nav aria-label={tl("legalCol")} className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-hairline hov-x py-5 text-[11px] tracking-[0.12em] text-muted uppercase lg:justify-start">
          <Link href="/documents" prefetch={false} className="text-ink hover:text-gold">{tl("docs")}</Link>
          {LEGAL_SLUGS.filter((k) => k !== "withdrawal" || legal?.withdrawal.footer !== false).map((k) => (
            <Link key={k} href={`/${k}`} prefetch={false} className="hover:text-gold">{legalTemplate(k).title[asLang(locale)]}</Link>
          ))}
          {legal?.cookies.on !== false && <CookieSettingsButton label={tl("cookieSettings")} className="inline-flex items-center gap-1.5 uppercase tracking-[0.12em] text-gold hover:text-ink" />}
        </nav>
      )}
      <div className="mx-auto flex max-w-[1440px] flex-col items-center justify-between gap-4 border-t border-hairline hov-x py-6 lg:flex-row">
        <span className="text-center font-mono text-[11px] tracking-wider text-muted uppercase lg:text-left">
          © {new Date().getFullYear()} {contact.company || "House of Venus"} · houseofvenus.pl
          {contact.legal_visible !== false && (contact.nip || contact.regon) && (
            <span className="mt-1 block normal-case tracking-normal">
              {contact.nip && <>NIP {contact.nip}</>}
              {contact.nip && contact.regon && " · "}
              {contact.regon && <>REGON {contact.regon}</>}
              {contact.address && <> · {contact.address}</>}
            </span>
          )}
        </span>
        {shopEnabled && paymentMethods.some((m) => m.visible !== false) && (
          <PaymentMarks methods={paymentMethods} label={t("payments")} />
        )}
        <span className="font-mono text-[11px] tracking-wider text-muted uppercase">{t("shipsTo")}</span>
      </div>
    </footer>
  );
}
