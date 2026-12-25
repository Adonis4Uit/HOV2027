import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Logo } from "@/components/brand/Logo";
import { SocialIcon, SOCIAL_NAMES, type SocialNetwork } from "@/components/icons/SocialIcons";
import { Icon, type IconName } from "@/components/icons/Icon";
import { Price } from "@/components/shop/Price";
import { Link } from "@/i18n/navigation";
import { coverOf, listArticles, tr } from "@/lib/articles";
import { available, isRoped } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import { sayL3 } from "@/lib/l3";
import { productImage } from "@/lib/media";
import { pageMeta } from "@/lib/page-meta";
import { linkAllowed } from "@/lib/sections";
import { getSettings } from "@/lib/settings";

export const revalidate = 60;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, t = await getTranslations({ locale, namespace: "LinksPage" });
  return pageMeta(`${t("metaTitle")} · House of Venus`, t("metaDescription"), locale);
}

/** C44 (25/12): where the link of the Instagram profile leads (houseofvenus.pl/ig). Buttons and order: Admin › Social. */
export default async function LinksPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const s = await getSettings();
  if (s.features.linksPage === false) notFound();
  const cfg = s.linksPage, items = cfg.items.filter((x) => x.on);
  const [t, pieces, articles] = await Promise.all([
    getTranslations("LinksPage"),
    items.some((x) => x.kind === "pieces") && s.shopEnabled ? available(locale) : [],
    items.some((x) => x.kind === "article") && s.sections.journal !== false ? listArticles(1) : [],
  ]);
  const fresh = pieces.filter((p) => !p.reserved && !isRoped(p) && productImage(p)).sort((a, b) => Date.parse(b.addedAt ?? "") - Date.parse(a.addedAt ?? "") || 0).slice(0, 4), art = articles[0];
  const nets = (["instagram", "tiktok", "pinterest", "facebook"] as SocialNetwork[]).filter((n, i, a) => { const u = s.contact[n as "tiktok"]; return u && a.findIndex((m) => s.contact[m as "tiktok"] === u) === i; });
  const say = (x: (typeof items)[number]) => sayL3(x.label, locale) || (x.text ? t(`i.${x.text}` as "i.shop") : "");
  return (
    <div className="relative isolate overflow-hidden bg-[#0C0B0D] text-[#EDE6DA]">
      <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-[46rem] bg-[radial-gradient(60%_50%_at_50%_0%,rgba(201,164,106,.28),transparent_70%),radial-gradient(50%_40%_at_85%_30%,rgba(110,35,64,.55),transparent_70%)]" />
      <div className="mx-auto w-full max-w-[520px] px-5 pt-14 pb-20 sm:pt-20">
        <div className="flex flex-col items-center text-center">
          <Logo className="h-9 w-auto text-[#EDE6DA]" />
          <h1 className="mt-7 font-display text-[2.35rem] leading-[1.05] text-balance">{sayL3(cfg.title, locale) || t("title")}</h1>
          <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-[#EDE6DA]/75">{sayL3(cfg.note, locale) || t("note")}</p>
        </div>
        <ul className="mt-10 space-y-3.5">
          {items.map((x) => {
            if (x.kind === "pieces") return fresh.length ? (
              <li key={x.id} className="py-2">
                <p className="mb-3 text-center text-[14px] text-[#EDE6DA]/75">{say(x)}</p>
                <ul className={cn("grid gap-2.5", fresh.length > 2 ? "grid-cols-2" : fresh.length === 2 ? "grid-cols-2" : "")}>
                  {fresh.slice(0, fresh.length === 3 ? 2 : 4).map((p) => (
                    <li key={p.slug}>
                      <Link href={`/shop/${p.slug}`} className="group relative block aspect-[4/5] overflow-hidden rounded-2xl">
                        <Image src={productImage(p)!} alt={p.title} fill sizes="(min-width: 520px) 240px, 45vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />
                        <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-3.5 pt-12 pb-3">
                          <span className="line-clamp-2 block font-display text-[1.15rem] leading-tight">{p.title}</span>
                          <span className="mt-1 block font-mono text-[13px] text-[#E9D3A6]"><Price pln={p.price} eur={p.priceEur} /></span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </li>
            ) : null;
            if (x.kind === "article") return art ? (
              <li key={x.id}>
                <Link href={`/journal/${art.slug}`} className="group flex items-center gap-4 rounded-2xl border border-[#C9A46A]/35 bg-white/[0.04] p-3 pr-5 transition-colors hover:border-[#C9A46A]">
                  {coverOf(art) && <Image src={coverOf(art)!} alt="" width={96} height={96} className="h-20 w-20 shrink-0 rounded-xl object-cover" />}
                  <span className="min-w-0"><span className="block text-[13px] text-[#C9A46A]">{say(x)}</span><span className="mt-1 line-clamp-2 block font-display text-[1.25rem] leading-tight">{tr(art.title, locale)}</span></span>
                </Link>
              </li>
            ) : null;
            const href = x.href ?? "", out = /^https:/.test(href), text = say(x);
            if (!href || !text || (!out && (!linkAllowed(href.split(/[?#]/)[0]!, s.sections) || (!s.shopEnabled && /^\/(shop|drops|auctions)(\/|$)/.test(href))))) return null;
            const cls = cn("flex min-h-[3.75rem] items-center gap-4 rounded-full border px-6 text-[16px] transition-all duration-300 hover:-translate-y-0.5", x.star ? "border-transparent bg-gradient-to-r from-[#E9D3A6] via-[#C9A46A] to-[#B08D57] font-medium text-[#1A1512]" : "border-[#C9A46A]/45 bg-white/[0.04] hover:border-[#C9A46A] hover:bg-white/[0.09]");
            const body = <><Icon name={(x.icon ?? "star") as IconName} className={cn("h-5 w-5 shrink-0", !x.star && "text-[#C9A46A]")} /><span className="flex-1 text-center leading-snug text-balance">{text}</span><Icon name={out ? "external" : "arrow"} className="h-4 w-4 shrink-0 opacity-70" /></>;
            return <li key={x.id}>{out ? <a href={href} target="_blank" rel="noopener noreferrer" className={cls}>{body}</a> : <Link href={href} className={cls}>{body}</Link>}</li>;
          })}
        </ul>
        {!!nets.length && <div className="mt-12 flex justify-center gap-3">{nets.map((n) => <a key={n} href={s.contact[n as "tiktok"]} target="_blank" rel="noopener noreferrer" aria-label={SOCIAL_NAMES[n]} className="flex h-12 w-12 items-center justify-center rounded-full border border-[#C9A46A]/45 text-[#E9D3A6] transition-colors hover:bg-[#C9A46A] hover:text-[#1A1512]"><SocialIcon network={n} className="h-5 w-5" /></a>)}</div>}
      </div>
    </div>
  );
}
