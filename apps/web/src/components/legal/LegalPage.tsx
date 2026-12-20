import { getFormatter, getTranslations } from "next-intl/server";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { cookieRows, pickL3, type CookieCat } from "@/lib/legal";
import { catName } from "@/lib/legal";
import { LEGAL_ICON, LEGAL_SLUGS, legalTemplate, asLang, type LegalSlug } from "@/lib/legal-docs";
import { getLegalDoc } from "@/lib/legal-page";
import { Markdown } from "@/lib/markdown";
import { getPage } from "@/lib/pages";
import { getMediaOverrides } from "@/lib/site-media";
import { getSettings } from "@/lib/settings";
import { CookieSettingsButton, PrintButton } from "./LegalClient";
import { WithdrawalForm } from "./WithdrawalForm";

const LANG_NAME = { pl: "Polski", en: "English", it: "Italiano" } as const;

/** One legal document: title, date, PDF in three languages, the text, the cookie table or the withdrawal form, and the other documents. */
export async function LegalPage({ slug, locale }: { slug: LegalSlug; locale: string }) {
  const [doc, t, fmt, media, st] = await Promise.all([getLegalDoc(slug, locale), getTranslations("Legal"), getFormatter(), getMediaOverrides(), getSettings()]);
  const banner = st.features.legalBanner !== false ? media["page.legal"] || "/gen/hero/legal.jpg" : null;
  const s = doc.settings;
  const L = asLang(locale);
  const parts = doc.body.split("{{cookie_table}}");
  const titles = await Promise.all(LEGAL_SLUGS.map(async (k) => (await getPage(k))?.title?.[L] || legalTemplate(k).title[L]));
  return (
    <>
    {banner && (
      <div className="hov-legal-banner relative mx-auto h-[clamp(180px,30vw,340px)] max-w-[1440px] overflow-hidden" data-noprint aria-hidden>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={banner} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className={`absolute inset-0 bg-gradient-to-b ${s.legal.bannerTone === "dark" ? "from-black/45 via-black/40" : s.legal.bannerTone === "light" ? "from-white/25 via-white/15" : "from-black/10 via-black/10"} to-[var(--color-bg,#0C0B0D)]`} />
      </div>
    )}
    <article className={`${s.legal.pdfColor === "bw" ? "hov-print-bw " : ""}mx-auto max-w-[820px] px-6 pb-24 ${banner ? "-mt-10 pt-0 md:-mt-16" : "pt-14 md:pt-20"} relative`}>
      <p className="hov-rise text-[11px] tracking-[0.32em] text-muted uppercase">{t("kicker")}</p>
      <h1 className="mt-5 font-display text-[clamp(2.4rem,6vw,4.4rem)] leading-[0.98] tracking-[-0.02em]">
        <span className="hov-mask"><span>{doc.title}</span></span>
      </h1>
      <p className="mt-5 font-mono text-[10px] tracking-[0.24em] text-muted uppercase">{t("updated")}: {fmt.dateTime(new Date(doc.updated), { dateStyle: "long" })}</p>

      {s.legal.pdfButtons && (
        <div className="hov-rise mt-7 flex flex-wrap items-center gap-2 [animation-delay:120ms]" data-noprint>
          {(["pl", "en", "it"] as const).flatMap((l) => (s.legal.pdfColor === "ask" ? [false, true] : [null]).map((bw) => ({ l, bw }))).map(({ l, bw }) => (
            <a key={l + String(bw)} href={`/api/legal-pdf/${slug}?lang=${l}&dl=1${bw === true ? "&bw=1" : bw === false ? "&bw=0" : ""}`} className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-[11px] tracking-[0.14em] uppercase transition-colors ${l === L ? "border-gold bg-gold/10 text-ink" : "border-hairline text-muted hover:border-gold hover:text-ink"}`}>
              <Icon name="upload" className="h-3.5 w-3.5 rotate-180" /> PDF · {LANG_NAME[l]}{bw === true ? ` · ${{ pl: "cz-b", en: "B/W", it: "B/N" }[L]}` : bw === false ? ` · ${{ pl: "kolor", en: "colour", it: "colori" }[L]}` : ""}
            </a>
          ))}
          <PrintButton label={t("print")} />
        </div>
      )}

      <div className="hov-rise mt-8 text-[16px] leading-[1.8] [animation-delay:200ms]">
        {parts.map((p, i) => (
          <div key={i}>
            <Markdown source={p} />
            {i < parts.length - 1 && <CookieTable locale={L} rows={cookieRows(s.legal)} labels={{ necessary: catName(s.legal, "necessary", L), preferences: catName(s.legal, "preferences", L), analytics: catName(s.legal, "analytics", L), external: catName(s.legal, "external", L), marketing: catName(s.legal, "marketing", L) }} />}
          </div>
        ))}
      </div>

      {slug === "cookies" && <div className="mt-10" data-noprint><CookieSettingsButton label={t("changeCookies")} /></div>}
      {slug === "withdrawal" && s.legal.withdrawal.on && <div className="mt-12" data-noprint><WithdrawalForm /></div>}
      {L !== "pl" && <p className="mt-12 text-xs text-muted italic">{t("binding")}</p>}

      <nav className="mt-16 border-t border-hairline pt-8" data-noprint aria-label={t("docs")}>
        <p className="text-[11px] tracking-[0.28em] text-muted uppercase">{t("docs")}</p>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2">
          {LEGAL_SLUGS.map((k, i) => (
            <li key={k}>
              <Link href={`/${k}`} aria-current={k === slug ? "page" : undefined} className={`flex min-h-12 items-center gap-3 rounded-2xl border px-4 py-2.5 text-sm transition-colors ${k === slug ? "border-gold bg-gold/5" : "border-hairline hover:border-gold"}`}>
                <Icon name={LEGAL_ICON[k]} className="h-4 w-4 shrink-0 text-gold" />
                <span className="min-w-0 flex-1 truncate">{titles[i]}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </article>
    </>
  );
}

function CookieTable({ rows, locale, labels }: { rows: ReturnType<typeof cookieRows>; locale: string; labels: Record<CookieCat, string> }) {
  const cats: CookieCat[] = ["necessary", "preferences", "analytics", "external", "marketing"];
  return (
    <div className="mt-6 space-y-6">
      {cats.filter((c) => rows.some((r) => r.cat === c)).map((c) => (
        <div key={c} className="overflow-hidden rounded-2xl border border-hairline">
          <p className="bg-surface px-4 py-2.5 text-[11px] tracking-[0.2em] text-gold uppercase">{labels[c]}</p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-[13px] leading-snug">
              <tbody>
                {rows.filter((r) => r.cat === c).map((r) => (
                  <tr key={r.name} className="border-t border-hairline align-top">
                    <td className="w-[28%] px-4 py-2.5 font-mono text-[12px]">{r.name}</td>
                    <td className="w-[22%] px-4 py-2.5 text-muted">{r.provider}</td>
                    <td className="px-4 py-2.5">{pickL3(r.purpose, locale)}</td>
                    <td className="w-[16%] px-4 py-2.5 text-muted">{pickL3(r.duration, locale)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </div>
  );
}
