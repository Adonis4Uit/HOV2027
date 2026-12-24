"use client";
// Account › My Venus, also in the HOV APP (owner, 24/12/2026): everything about the member's own Venus in one place, from the birth data already saved. Clothes, colours,
// fabrics, pairings, what she already owns that agrees, pieces of the shop, beauty, love, when Venus comes back; each part leads to its full page.
import { SIGNS, ELEMENT_OF, type Sign } from "@hov/astro/zodiac";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { AddTime } from "@/components/birth/AddTime";
import { Pic } from "@/components/closet/ClosetForm";
import { Icon, type IconName } from "@/components/icons/Icon";
import { SignGlyph } from "@/components/ui/SignGlyph";
import { useSiteUi } from "@/components/ui/SiteUi";
import { Link } from "@/i18n/navigation";
import { venusFit, type ClosetItem } from "@/lib/closet";
import { cn } from "@/lib/cn";
import { lightImg, lightUrl } from "@/lib/light-img";
import { pageOn } from "@/lib/places";
import type { Visit } from "@/lib/sky";
import { supabaseBrowser } from "@/lib/supabase/client";
import { swatchStyle, type LocalTraits } from "@/lib/venus-traits";

export type VenusPiece = { slug: string; title: string; image: string | null };
export type MyVenusData = { signs: Record<string, string>; signsIn: Record<string, string>; shop: boolean; /** «Date night» is on. */ night: boolean; by: Partial<Record<Sign, { traits: LocalTraits; pics: { look: string; portrait: string; still: string }; pieces: VenusPiece[]; visit: Visit }>> };
/** The member's Venus. `rising` only when the time and the place of birth are known. */
export type Me = { sign: Sign; degree: number | null; rising: Sign | null; date: string; time: string; city: string };
// Chaldean rulers of the decans, from 0° Aries.
const RULERS = ["Mars", "Sun", "Venus", "Mercury", "Moon", "Saturn", "Jupiter"] as const;

export function MyVenusRoom({ data, me, app }: { data: MyVenusData; me: Me; app?: boolean }) {
  const t = useTranslations("MyVenus"), ts = useTranslations("Sheet"), tr = useTranslations("SignRitual"), tp = useTranslations("SignPage"), tst = useTranslations("Style"), td = useTranslations("SignDeep"), tg = useTranslations("GuideSigns"), tf = useTranslations("Perfume"), tc = useTranslations("Decans"), tb = useTranslations("Astrology.bodies");
  const loc = useLocale(), { user } = useAuth(), ui = useSiteUi(), s = me.sign, x = data.by[s], [closet, setCloset] = useState<ClosetItem[] | null>(null), [pal, setPal] = useState<string[]>([]);
  const on = (href: string) => pageOn(href, ui.features ?? {}, ui.placeOff), closetOn = on(app ? "/hovapp/closet" : "/account/closet"), sheetOn = on(app ? "/hovapp/sheet" : "/venus/style");
  useEffect(() => {
    if (!user || !closetOn) return;
    void supabaseBrowser().from("closet_items" as never).select("*").order("created_at", { ascending: false }).then(({ data: d }) => setCloset((d as unknown as ClosetItem[] | null) ?? []));
    void supabaseBrowser().from("profiles").select("palette" as "id").eq("id", user.id).maybeSingle().then(({ data: d }) => setPal((d as { palette?: string[] } | null)?.palette ?? []));
  }, [user, closetOn]);
  const colours = useMemo(() => x?.traits.colours.map((c) => c.hex) ?? [], [x]);
  const mine = useMemo(() => (closet ?? []).map((c) => ({ c, f: venusFit(c, s, colours) })).filter((y) => y.f.score > 1).sort((a, b) => b.f.score - a.f.score), [closet, s, colours]);
  if (!x) return null;
  const tt = x.traits, house = me.rising ? ((SIGNS.indexOf(s) - SIGNS.indexOf(me.rising) + 12) % 12) + 1 : 0, dec = me.degree == null ? 0 : Math.min(3, Math.floor(me.degree / 10) + 1), ruler = dec ? RULERS[(SIGNS.indexOf(s) * 3 + dec - 1) % 7]! : null;
  const say = (k: string) => ts(`signs.${s}.${k}` as "signs.aries.patterns"), cap = (v: string) => v.charAt(0).toLocaleUpperCase(loc) + v.slice(1), day = (iso: string) => new Date(iso).toLocaleDateString(loc, { day: "numeric", month: "long", year: "numeric" });
  const signHref = app ? `/hovapp/venus/${s}` : `/venus/${s}`, sheetHref = app ? "/hovapp/sheet" : `/venus/style?sign=${s}${house ? `&house=${house}` : ""}`, closetHref = app ? "/hovapp/closet" : "/account/closet";
  const passport = `/calculator?d=${me.date}${me.time ? `&t=${me.time}` : ""}${me.city ? `&c=${me.city}` : ""}`;
  const pool = tt.pool ?? tt.colours, pieces = say("pieces").split(",").map((v) => v.trim()).filter(Boolean);
  const pairs = tt.mixes.map((m) => m.map((i) => pool[i]).filter((c): c is NonNullable<typeof c> => !!c)).filter((m) => m.length > 1).slice(0, 3);
  const line = app ? "border-white/15" : "border-hairline", box = cn("rounded-[22px] border p-5 sm:p-7", line), h2 = "font-display text-[clamp(1.9rem,5.4vw,2.9rem)] leading-[1]", cta = "mt-5 inline-flex min-h-12 items-center gap-2.5 text-[16px] text-gold underline underline-offset-[6px]", small = "text-[14px] opacity-70";
  const nav: [string, string][] = [["wear", t("nav.wear")], ["pairs", t("nav.pairs")], ...(closetOn ? [["mine", t("nav.mine")] as [string, string]] : []), ...(x.pieces.length ? [["shop", t("nav.shop")] as [string, string]] : []), ["beauty", t("nav.beauty")], ["love", t("nav.love")], ["sky", t("nav.sky")]];
  const Rows = ({ rows }: { rows: [IconName, string, string][] }) => <dl className="mt-5 grid gap-x-10 gap-y-5 sm:grid-cols-2">{rows.map(([ic, k, v]) => <div key={k} className="flex min-w-0 gap-3.5"><Icon name={ic} className="mt-1 h-5 w-5 shrink-0 text-gold" /><div className="min-w-0"><dt className={small}>{k}</dt><dd className="mt-0.5 text-[16.5px] leading-relaxed">{cap(v)}</dd></div></div>)}</dl>;

  return (
    <div className="space-y-14 md:space-y-20">
      <section className="relative overflow-hidden rounded-[26px] bg-[#160d14] text-[#F3E9DD]">
        <div className="grid md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <div className="relative aspect-[4/5] max-h-[72svh] w-full md:aspect-auto md:max-h-none md:min-h-[540px]"><img {...lightImg(x.pics.portrait, 640)} alt="" className="absolute inset-0 h-full w-full object-cover object-[50%_20%]" /><span aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#160d14] via-transparent to-transparent md:bg-gradient-to-l" /></div>
          <div className="relative -mt-28 p-6 sm:p-9 md:mt-0 md:flex md:flex-col md:justify-center md:py-12">
            <SignGlyph sign={s} large className="h-12 w-12 text-[#D9B36A]" />
            <h2 className="mt-4 font-display text-[clamp(2.7rem,9vw,4.6rem)] leading-[0.95]">{t("title", { sign: data.signsIn[s] ?? "" })}</h2>
            <p className="mt-4 text-[16px] text-white/75">{[me.degree != null && `${Math.floor(me.degree)}°`, dec > 0 && t("decan", { n: dec }), house > 0 && ts("houseN", { n: house })].filter(Boolean).join(" · ")}</p>
            <p className="mt-5 font-display text-2xl text-[#E8CB8F] italic">{tst(`${s}.archetype`)}</p>
            <p className="mt-2 max-w-md text-[17px] leading-relaxed text-white/85">{tst(`${s}.essence`)}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              {sheetOn && <Link href={sheetHref} className="inline-flex min-h-12 items-center rounded-full bg-[#C9A46A] px-6 text-[16px] text-[#1A0A14] hover:bg-[#d8b67e]">{t("toSheet")}</Link>}
              <Link href={signHref} className="inline-flex min-h-12 items-center rounded-full border border-white/30 px-6 text-[16px] hover:border-[#C9A46A]">{t("toSign")}</Link>
            </div>
          </div>
        </div>
        <nav aria-label={t("inside")} className="flex flex-wrap gap-2 border-t border-white/10 p-4 sm:px-9">{nav.map(([id, n]) => <a key={id} href={`#mv-${id}`} className="inline-flex min-h-11 items-center rounded-full border border-white/20 px-4 text-[15px] hover:border-[#C9A46A]">{n}</a>)}</nav>
      </section>

      <section id="mv-wear" className="scroll-mt-32">
        <h2 className={h2}>{t("wearT")}</h2>
        <p className="mt-3 max-w-2xl text-[17px] leading-relaxed opacity-80">{tt.quote}</p>
        <ul className="mt-6 grid grid-cols-3 gap-3 sm:grid-cols-6">{tt.colours.slice(0, 6).map((c, i) => <li key={c.hex + i} className="min-w-0"><span className={cn("block h-24 rounded-2xl border sm:h-28", line)} style={swatchStyle(c)} /><span className="mt-2 block text-[14px] leading-tight">{c.name || c.hex}</span></li>)}</ul>
        <ul className="mt-7 flex flex-wrap gap-x-5 gap-y-4">{tt.fabrics.slice(0, 6).map((f, i) => <li key={i} className="w-[5rem] text-center"><span className={cn("mx-auto block h-16 w-16 rounded-full border bg-cover bg-center", line)} style={{ backgroundColor: f.hex, backgroundImage: f.img ? `url("${lightUrl(f.img, 128)}")` : undefined }} /><span className="mt-2 block text-[14px] leading-tight">{f.name}</span></li>)}</ul>
        <div className={cn(box, "mt-8 pt-1 sm:pt-3")}>
          <Rows rows={[["shop", ts("pieces"), say("pieces")], ["venus", t("silhouette"), tg(`${s}.silhouettes` as "aries.silhouettes")], ["matrix", ts("patterns"), say("patterns")], ["atelier", ts("shoes"), say("shoes")], ["star", ts("jewels"), say("jewels")], ["drops", tp("stone"), tr(`${s}.stone` as "aries.stone")]]} />
          <div className={cn("mt-7 grid gap-6 border-t pt-6 sm:grid-cols-2", line)}>{(["do", "avoid"] as const).map((k) => <div key={k}><h3 className="font-display text-2xl">{td(k)}</h3><ul className="mt-2 space-y-2 text-[16px] leading-relaxed">{(td.raw(`elements.${ELEMENT_OF[s]}.${k}` as "elements.fire.do") as string[]).map((v) => <li key={v} className="flex gap-3"><span aria-hidden className={k === "do" ? "text-gold" : "opacity-50"}>{k === "do" ? "✓" : "–"}</span>{v}</li>)}</ul></div>)}</div>
        </div>
      </section>

      <section id="mv-pairs" className="scroll-mt-32">
        <h2 className={h2}>{t("pairsT")}</h2>
        <p className="mt-3 max-w-2xl text-[16px] leading-relaxed opacity-75">{t("pairsX")}</p>
        <ul className="mt-6 grid gap-4 sm:grid-cols-3">{pairs.map((m, i) => { const f = tt.fabrics[i % tt.fabrics.length], piece = pieces[i % pieces.length]; return (
          <li key={i} className={cn("overflow-hidden rounded-[22px] border", line)}>
            <span className="flex h-36 sm:h-44">{m.map((c, j) => <span key={j} className={j ? "flex-1" : "flex-[1.6]"} style={swatchStyle(c)} />)}</span>
            <div className="p-5"><p className="font-display text-[22px] leading-tight">{cap(piece ?? "")}</p><p className="mt-2 text-[15px] leading-relaxed opacity-80">{m.map((c) => c.name).filter(Boolean).join(" + ")}</p>{f && <p className={cn(small, "mt-2 leading-snug")}>{t("beside", { f: f.name })}</p>}</div>
          </li>
        ); })}</ul>
        {pal.length > 0 && <div className="mt-7"><h3 className="text-[16px] font-medium">{t("ownPalette")}</h3><ul className="mt-3 flex flex-wrap gap-2.5">{pal.map((c) => { const near = venusFit({ venus: [], colors: [c], fabric: null }, s, colours).score > 0; return <li key={c} className={cn("flex min-h-11 items-center gap-2.5 rounded-full border pr-4 pl-1.5 text-[14px]", near ? "border-gold" : line)}><span className="h-8 w-8 rounded-full border border-current/15" style={{ background: c }} />{near ? t("agrees") : t("accent")}</li>; })}</ul></div>}
      </section>

      {closetOn && (
        <section id="mv-mine" className="scroll-mt-32">
          <h2 className={h2}>{t("mineT")}</h2>
          {closet === null ? (user ? <div className="mt-6 h-48 animate-pulse rounded-[22px] bg-current/[0.05]" aria-busy /> : <p className="mt-3 max-w-xl text-[16px] leading-relaxed opacity-80">{t("mineGuest")}</p>) : !mine.length ? <p className="mt-3 max-w-xl text-[17px] leading-relaxed opacity-80">{closet.length ? t("mineNone", { n: closet.length }) : t("mineEmpty")}</p> : <>
            <p className="mt-3 max-w-2xl text-[16px] leading-relaxed opacity-75">{t("mineX", { n: mine.length, all: closet.length })}</p>
            <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">{mine.slice(0, 8).map(({ c, f }) => <li key={c.id} className="min-w-0"><Pic x={c} className="aspect-[3/4]" /><p className="mt-2 text-[16px] leading-snug">{c.name}</p><p className={cn(small, "mt-0.5 leading-snug")}>{f.why.map((w) => t(`why.${w}`)).join(" · ")}</p></li>)}</ul>
          </>}
          <Link href={closetHref} className={cta}>{closet?.length ? t("toCloset") : t("addPiece")}<Icon name="arrow" className="h-4 w-4" /></Link>
        </section>
      )}

      {x.pieces.length > 0 && (
        <section id="mv-shop" className="scroll-mt-32" data-shop-only>
          <h2 className={h2}>{t("shopT", { sign: data.signsIn[s] ?? "" })}</h2>
          <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3">{x.pieces.map((p) => <li key={p.slug} className="min-w-0"><Link href={`/shop/${p.slug}`} className="group block"><span className="relative block aspect-[4/5] overflow-hidden rounded-2xl bg-current/[0.05]">{/* eslint-disable-next-line @next/next/no-img-element */}{p.image && <img {...lightImg(p.image, 320)} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" />}</span><span className="mt-2.5 block text-[16px] leading-snug">{p.title}</span></Link></li>)}</ul>
          <Link href={`/shop?venus=${s}`} className={cta}>{t("toShop")}<Icon name="arrow" className="h-4 w-4" /></Link>
        </section>
      )}

      <section id="mv-beauty" className="scroll-mt-32">
        <h2 className={h2}>{t("beautyT")}</h2>
        <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className={box}><p className="font-display text-[22px] leading-snug">{tr(`${s}.beauty` as "aries.beauty")}</p><Rows rows={[["eye", ts("makeup"), say("makeup")], ["drops", ts("nails"), say("nails")], ["moon", ts("hair"), say("hair")], ["star", tf("notes"), `${tf(`signs.${s}.family` as "signs.aries.family")}: ${tf(`signs.${s}.notes` as "signs.aries.notes")}`]]} /></div>
          <div className="flex flex-col justify-center rounded-[22px] bg-[#7A1E4E] p-6 text-[#FBEFE6] sm:p-8"><p className="text-[14px] text-white/75">{t("bodyT")}</p><p className="mt-3 font-display text-[26px] leading-snug">{tr(`${s}.focus` as "aries.focus")}</p></div>
        </div>
      </section>

      <section id="mv-love" className="scroll-mt-32">
        <h2 className={h2}>{t("loveT")}</h2>
        <p className="mt-4 max-w-2xl font-display text-[clamp(1.5rem,4vw,2.1rem)] leading-snug italic">{tr(`${s}.love` as "aries.love")}</p>
        {!app && <div className="flex flex-wrap gap-x-8"><Link href="/venus#compat" className={cta}>{t("toTwo")}<Icon name="arrow" className="h-4 w-4" /></Link>{data.night && <Link href="/date-night" className={cta}>{t("toNight")}<Icon name="arrow" className="h-4 w-4" /></Link>}</div>}
      </section>

      <section id="mv-sky" className="scroll-mt-32">
        <h2 className={h2}>{t("skyT")}</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div className={box}><h3 className="font-display text-2xl leading-tight">{x.visit.here ? t("here", { sign: data.signsIn[s] ?? "" }) : t("back")}</h3><p className="mt-3 text-[16.5px] leading-relaxed">{x.visit.here ? (x.visit.leave ? t("hereX", { date: day(x.visit.leave) }) : "") : x.visit.enter ? (x.visit.leave ? t("backX", { from: day(x.visit.enter), to: day(x.visit.leave) }) : day(x.visit.enter)) : ""}</p></div>
          {ruler && <div className={box}><h3 className="font-display text-2xl leading-tight">{cap(t("decan", { n: dec }))} · {tb(ruler)}</h3><p className="mt-3 text-[16.5px] leading-relaxed">{tc(`ruler.${ruler}` as "ruler.Venus")}</p></div>}
          {house > 0 ? (
            <div className={cn(box, "md:col-span-2")}><h3 className="font-display text-2xl leading-tight">{cap(ts("houseN", { n: house }))}: {ts(`houses.${house}.area` as "houses.1.area")}</h3><p className="mt-3 max-w-2xl text-[16.5px] leading-relaxed">{ts(`houses.${house}.adds` as "houses.1.adds")}</p><Rows rows={[["star", ts("when"), ts(`houses.${house}.when` as "houses.1.when")], ["heart", ts("tip"), ts(`houses.${house}.tip` as "houses.1.tip")]]} /></div>
          ) : (
            <div className={cn(box, "md:col-span-2")}><h3 className="font-display text-2xl leading-tight">{t("noTimeT")}</h3><p className="mt-3 max-w-2xl text-[16.5px] leading-relaxed">{t("noTimeX")}</p><p className="mt-3 max-w-2xl text-[15px] leading-relaxed opacity-75">{t("noTimeWhere")}</p><AddTime date={me.date} dark={app} /></div>
          )}
        </div>
      </section>

      <section>
        <h2 className={h2}>{t("moreT")}</h2>
        <ul className={cn("mt-5 border-b", line)}>{([...(app ? [] : [[passport, "calculator", t("links.passport")], ["/account/passports", "star", t("links.passports")]]), ...(on(app ? "/hovapp/portrait" : "/portrait") ? [[app ? "/hovapp/portrait" : "/portrait", "ascendant", t("links.portrait")]] : []), ...(on(app ? "/hovapp/venus/looks" : "/venus/looks") ? [[`${signHref}/looks`, "shop", t("links.looks")]] : []), ...(on(app ? "/hovapp/venus/beauty" : "/venus/beauty") ? [[`${signHref}/beauty`, "eye", t("links.beauty")]] : []), ...(on(app ? "/hovapp/venus/school" : "/venus/school") ? [[app ? "/hovapp/venus/school" : "/venus/school", "journal", t("links.school")]] : []), ...(sheetOn ? [[sheetHref, "atelier", t("links.sheet")]] : []), [signHref, "venus", t("links.sign", { sign: data.signsIn[s] ?? "" })], ...(app ? (ui.features?.venusTwin !== false ? [["/hovapp/twin", "users", t("links.twin")]] : []) : [["/wardrobe", "shop", t("links.lab")], ["/venus#world", "globe", t("links.world")]])] as [string, IconName, string][]).map(([href, ic, n]) => <li key={href} className={cn("border-t", line)}><Link href={href} className="group flex min-h-14 items-center gap-4 py-3 text-[17px] leading-snug transition-colors hover:text-gold"><Icon name={ic} className="h-5 w-5 shrink-0 text-gold" /><span className="min-w-0 flex-1">{n}</span><Icon name="arrow" className="h-4 w-4 shrink-0 opacity-50 transition-transform group-hover:translate-x-1" /></Link></li>)}</ul>
      </section>
    </div>
  );
}
