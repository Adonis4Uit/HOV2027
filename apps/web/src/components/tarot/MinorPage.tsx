import { MyCardNote } from "@/components/tarot/CardNotebook";
import { ClassicMeaning } from "@/components/tarot/ClassicMeaning";
import { Price } from "@/components/shop/Price";
import Image from "next/image";
import { getFormatter, getTranslations } from "next-intl/server";
import { ELEMENT_ICONS, Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { PageTitle } from "@/components/ui/InnerHead";
import { NextPages } from "@/components/ui/NextPages";
import { Link } from "@/i18n/navigation";
import { available } from "@/lib/catalog";
import { signNames } from "@/lib/i18n-helpers";
import { productImage } from "@/lib/media";
import { minorName, minorSky, minorSlug, SUIT, SUITS, type Suit } from "@/lib/minor";
import { CardOpen } from "./CardSigns";
import { CardZoom } from "./CardZoom";
import { minorCard, minorFaces } from "@/lib/minor-server";
import { getSettings } from "@/lib/settings";
import { pickLang } from "@/lib/tarot";
import { MinorGallery } from "./MinorGallery";

/** One minor arcanum: the card, what it says, the wardrobe, the trap, its ten degrees of sky and the pieces of its signs. */
export async function MinorPage({ suit, rank, locale }: { suit: Suit; rank: number; locale: string }) {
  const lang = pickLang(locale);
  const [c, faces, t, tb, tc, { signs }, fmt, settings] = await Promise.all([minorCard(suit, rank, lang), minorFaces(lang), getTranslations("MinorArcana"), getTranslations("Astrology.bodies"), getTranslations("Calculator.elements"), signNames(), getFormatter(), getSettings()]);
  const S = SUIT[suit];
  const sky = minorSky(suit, rank);
  const want = sky ? [sky.sign, ...S.signs] : S.signs;
  const score = (v: string[]) => { const i = want.findIndex((x) => v.includes(x)); return i < 0 ? 9 : i; };
  const pieces = settings.shopEnabled ? [...(await available(locale))].filter((p) => score(p.venus) < 9).sort((a, b) => score(a.venus) - score(b.venus)).slice(0, 4) : [];
  // The neighbours in the suit; after the King comes the Ace of the next suit.
  const i = SUITS.indexOf(suit) * 14 + rank - 1;
  const at = (n: number) => { const k = (n + 56) % 56; const s = SUITS[Math.floor(k / 14)]!, r = (k % 14) + 1; return { href: `/tarot/${minorSlug(s, r)}`, name: minorName(s, r)[lang] }; };
  const prev = at(i - 1), next = at(i + 1);
  const day = (d: Date) => fmt.dateTime(d, { day: "numeric", month: "long", timeZone: "UTC" });
  const lead = Object.fromEntries(SUITS.map((s) => [s, t(`suit.${s}`)])) as Record<Suit, string>;
  const field = (label: string, text: string) => (
    <div className="border-t border-hairline pt-4">
      <p className="text-[11px] tracking-[0.21em] text-gold uppercase">{label}</p>
      <p className="mt-2 text-[15px] leading-relaxed">{text}</p>
    </div>
  );
  const h2 = "font-display text-[clamp(1.8rem,4vw,2.6rem)] leading-none";
  return (
    <div>
      <section className="relative overflow-hidden bg-[#0F0C16] text-[#F3ECE0]">
        <div aria-hidden className="absolute inset-0 opacity-70" style={{ background: `radial-gradient(55% 70% at 75% 30%, ${S.glow}, transparent 70%)` }} />
        <div className="hov-x relative mx-auto grid max-w-[1200px] items-center gap-10 pt-6 pb-12 md:grid-cols-[1fr_minmax(0,290px)] md:pt-8 md:pb-16">
          <div className="min-w-0">
            <PageTitle tone="dark" up={["tarot", { href: "/tarot/library#minor", label: t("short") }]} kicker={<><Icon name={ELEMENT_ICONS[S.element]} className="h-4 w-4" /> {S.name[lang]} · {tc(S.element)}</>} title={c.name} />
            <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-white/85">{c.meaning}</p>
            <p className="mt-6 flex flex-wrap gap-2">{c.keywords.map((w) => <span key={w} className="rounded-full border border-white/20 px-3 py-1.5 text-[12px]">{w}</span>)}</p>
            <div className="mt-6 flex items-center gap-2" aria-hidden>{S.palette.map((x) => <span key={x} className="h-9 w-9 rounded-full ring-1 ring-white/20" style={{ background: x }} />)}</div>
          </div>
          <div className="relative mx-auto w-52 overflow-hidden rounded-xl bg-[#F3EEE6] shadow-[0_40px_80px_-30px_rgba(0,0,0,.9)] ring-1 ring-[#C6A15B]/40 md:w-full" style={{ aspectRatio: 2 / 3 }}>
            <CardZoom src={c.image} name={c.name} />
            <CardOpen n={22 + SUITS.indexOf(suit) * 14 + rank} name={c.name} deck="venus" />
          </div>
        </div>
      </section>

      <div className="hov-x mx-auto max-w-[1200px] space-y-14 pt-14">
        <ClassicMeaning n={22 + SUITS.indexOf(suit) * 14 + rank} lang={lang} />
        <MyCardNote n={22 + SUITS.indexOf(suit) * 14 + rank} />
        <section className="grid gap-6 md:grid-cols-2">
          {field(t("style"), c.style)}
          {field(t("shadow"), c.shadow)}
        </section>
        <section className="rounded-[28px] border border-hairline p-6 md:p-10">
          <p className="text-[11px] tracking-[0.21em] text-gold uppercase">{t("sky")}</p>
          {sky ? (
            <>
              <p className="mt-3 flex items-center gap-3 font-display text-2xl leading-tight"><Icon name={ZODIAC_ICONS[sky.sign]} className="h-6 w-6 shrink-0 text-gold" /> <span className="min-w-0">{tb(sky.planet)} · {signs[sky.sign]} {sky.from}°–{sky.from + 10}°</span></p>
              <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-muted">{t("skyDays", { from: day(sky.days[0]), to: day(sky.days[1]) })}</p>
            </>
          ) : (
            <>
              <p className="mt-3 flex flex-wrap items-center gap-3 font-display text-2xl leading-tight">{S.signs.map((s) => <span key={s} className="inline-flex items-center gap-2"><Icon name={ZODIAC_ICONS[s]} className="h-6 w-6 text-gold" /> {signs[s]}</span>)}</p>
              <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-muted">{t(rank === 1 ? "skyAce" : "skyCourt", { element: tc(S.element) })}</p>
            </>
          )}
          <div className="mt-5 flex flex-wrap gap-2">
            {(sky ? [sky.sign] : S.signs).map((s) => <Link key={s} href={`/venus/${s}`} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-hairline px-4 text-[13px] hover:border-gold"><Icon name={ZODIAC_ICONS[s]} className="h-4 w-4 text-gold" /> {t("venusOf", { sign: signs[s] })}</Link>)}
          </div>
        </section>
        {pieces.length > 0 && (
          <section>
            <h2 className={h2}>{t("pieces")}</h2>
            <ul className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
              {pieces.map((p) => {
                const im = productImage(p);
                return (
                  <li key={p.slug}>
                    <Link href={`/shop/${p.slug}`} className="group block">
                      <span className="relative block aspect-[3/4] overflow-hidden rounded-xl bg-[#0C0B0D]">{im && <Image src={im} alt={p.title} fill sizes="(min-width:768px) 25vw, 50vw" className="object-cover transition duration-700 group-hover:scale-105" />}</span>
                      <span className="mt-2 block truncate text-sm">{p.title}</span>
                      <span className="block text-xs text-muted"><Price pln={p.price} eur={p.priceEur} /></span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
        <nav className="grid grid-cols-2 gap-3 border-t border-hairline pt-8">
          <Link href={prev.href} className="inline-flex min-h-12 items-center gap-2 rounded-full border border-hairline px-4 text-[13px] leading-tight hover:border-gold"><span aria-hidden>←</span> {prev.name}</Link>
          <Link href={next.href} className="inline-flex min-h-12 items-center justify-end gap-2 rounded-full border border-hairline px-4 text-right text-[13px] leading-tight hover:border-gold">{next.name} <span aria-hidden>→</span></Link>
        </nav>
        <section>
          <h2 className={h2}>{t("all")}</h2>
          <div className="mt-6"><MinorGallery cards={faces} lang={lang} lead={lead} first={suit} current={c.slug} /></div>
        </section>
        <p className="max-w-2xl text-xs leading-relaxed text-muted">{t("credit")}</p>
      </div>
      <NextPages page="tarot" />
    </div>
  );
}
