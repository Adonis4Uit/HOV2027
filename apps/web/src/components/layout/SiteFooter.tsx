import { SIGNS } from "@hov/astro/zodiac";
import { getTranslations } from "next-intl/server";
import { Logo, Mark } from "@/components/brand/Logo";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import type { Contact } from "@/lib/settings";
import { labelOf, type FooterCol, type PaymentMethod } from "@/lib/site-structure";
import { NewsletterForm } from "./NewsletterForm";
import { linkAllowed, SECTIONS_DEFAULT, type Sections } from "@/lib/sections";
import { PaymentMarks } from "./PaymentMarks";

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

export async function SiteFooter({ shopEnabled = true, contact, paymentMethods = [], columns, locale, sections = SECTIONS_DEFAULT }: { shopEnabled?: boolean; contact: Contact; paymentMethods?: PaymentMethod[]; columns: FooterCol[]; locale: string; sections?: Sections }) {
  const socials = [
    ["Instagram", contact.instagram],
    ["Pinterest", contact.pinterest],
    ["TikTok", contact.tiktok],
    ["Facebook", contact.facebook],
  ].filter(([, url]) => url);
  const t = await getTranslations("Footer");
  const tr = (k: string) => t(k as Parameters<typeof t>[0]);
  const cols = columns
    .filter((c) => c.visible !== false && (shopEnabled || !c.shopOnly))
    .map((c) => ({
      title: labelOf({ key: c.key, label: c.title }, locale, tr),
      links: c.links.filter((x) => x.visible !== false && (shopEnabled || !x.shopOnly) && linkAllowed(x.href, sections)).map((x) => [x.href, labelOf(x, locale, tr)] as const),
    }))
    .filter((c) => c.links.length);
  return (
    <footer className="mt-32 border-t border-hairline">
      <div className="mx-auto grid max-w-[1440px] grid-cols-12 gap-x-6 gap-y-14 px-6 py-20">
        <div className="col-span-12 lg:col-span-4">
          {sections.newsletter && (
            <>
              <p className="font-display text-3xl leading-tight md:text-4xl">{t("newsletterTitle")}</p>
              <NewsletterForm />
              <p className="mt-4 max-w-md text-xs text-muted">{t("newsletterNote")}</p>
            </>
          )}
        </div>
        <div className="col-span-12 grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-4 lg:col-span-7 lg:col-start-6" data-stagger>
          {cols.map((c) => (
            <div key={c.title}>
              <p className="mb-5 text-[11px] tracking-[0.28em] text-muted uppercase">{c.title}</p>
              <ul className="space-y-3 text-sm">
                {c.links.map(([href, label]) => (
                  <li key={href + label}>
                    <Link href={href} {...(/^https?:/.test(href) ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="group inline-flex items-center gap-2 transition-colors hover:text-gold">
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
      <div className="mx-auto max-w-[1440px] px-6">
        <div className="relative flex flex-col items-center gap-8 border-t border-hairline py-16 md:flex-row md:justify-between md:gap-12 md:py-20" data-reveal="rise">
          <div className="order-2 max-w-xs text-center md:order-1 md:text-left">
            <p className="font-display text-2xl leading-snug italic">{t("motto")}</p>
            <p className="mt-3 font-mono text-[10px] tracking-[0.24em] text-muted uppercase">{t("place")}</p>
          </div>
          <div className="order-1 flex flex-col items-center gap-6 md:order-2">
            <ZodiacSeal />
            <Logo className="h-9 w-auto text-ink md:h-11" />
          </div>
          <div className="order-3 flex flex-col items-center gap-3 text-center md:max-w-xs md:items-end md:text-right">
            <div className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-[11px] tracking-[0.24em] uppercase md:justify-end">
              {socials.map(([name, url]) => (
                <a key={name} href={url} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-gold">{name}</a>
              ))}
            </div>
            {contact.email && <a href={`mailto:${contact.email}`} className="text-sm transition-colors hover:text-gold">{contact.email}</a>}
            {contact.phone && <a href={`tel:${contact.phone.replace(/\s/g, "")}`} className="font-mono text-xs text-muted hover:text-ink">{contact.phone}</a>}
            <p className="font-mono text-[10px] tracking-[0.24em] text-muted uppercase">{contact.address || t("signature")}</p>
          </div>
        </div>
      </div>
      <div className="mx-auto flex max-w-[1440px] flex-col items-center justify-between gap-4 border-t border-hairline px-6 py-6 lg:flex-row">
        <span className="text-center font-mono text-[10px] tracking-wider text-muted uppercase lg:text-left">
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
        <span className="font-mono text-[10px] tracking-wider text-muted uppercase">{t("shipsTo")}</span>
      </div>
    </footer>
  );
}
