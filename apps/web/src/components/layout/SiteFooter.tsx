import { getTranslations } from "next-intl/server";
import { Logo } from "@/components/brand/Logo";
import { Link } from "@/i18n/navigation";

export async function SiteFooter() {
  const t = await getTranslations("Footer");
  const cols = [
    { title: t("boutique"), links: [["/shop", t("shopAll")], ["/shop/sold", t("sold")], ["/drops", t("drops")], ["/gift", t("gift")]] },
    { title: t("house"), links: [["/venus", t("guide")], ["/journal", t("journal")], ["/sourcing", t("sourcing")], ["/about", t("about")]] },
    { title: t("care"), links: [["/shipping", t("shipping")], ["/returns", t("returns")], ["/privacy", t("privacy")], ["/terms", t("terms")]] },
  ] as const;
  return (
    <footer className="mt-32 border-t border-hairline">
      <div className="mx-auto grid max-w-[1440px] grid-cols-12 gap-x-6 gap-y-16 px-6 py-20">
        <div className="col-span-12 md:col-span-5">
          <p className="font-display text-3xl leading-tight md:text-4xl">{t("newsletterTitle")}</p>
          <form className="mt-8 flex max-w-md border-b border-ink">
            <input
              type="email"
              required
              placeholder={t("email")}
              className="h-12 flex-1 bg-transparent text-sm placeholder:text-muted focus:outline-none"
            />
            <button type="submit" className="text-[11px] tracking-[0.28em] uppercase">
              {t("subscribe")}
            </button>
          </form>
          <p className="mt-4 max-w-md text-xs text-muted">{t("newsletterNote")}</p>
        </div>
        {cols.map((c) => (
          <div key={c.title} className="col-span-6 md:col-span-2 md:first-of-type:col-start-7">
            <p className="mb-5 text-[11px] tracking-[0.28em] text-muted uppercase">{c.title}</p>
            <ul className="space-y-3 text-sm">
              {c.links.map(([href, label]) => (
                <li key={href}>
                  <Link href={href} className="hover:text-muted">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      {/* The full logo set across the page width: the house signs off every page. */}
      <div className="mx-auto max-w-[1440px] px-6 pb-10">
        <Logo className="hov-reveal-up h-auto w-full text-ink" />
      </div>
      <div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-2 border-t border-hairline px-6 py-6 font-mono text-[10px] tracking-wider text-muted uppercase sm:flex-row">
        <span>© {new Date().getFullYear()} House of Venus · houseofvenus.pl</span>
        <span>{t("shipsTo")}</span>
      </div>
    </footer>
  );
}
