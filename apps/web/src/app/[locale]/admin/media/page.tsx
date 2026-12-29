import { ACCOUNT_PICS } from "@/lib/account-pics";
import { DESKS } from "@/lib/desks";
import { normalizeMediaPicks } from "@/lib/media-picks";
import { getDrafts } from "@/lib/drafts";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { MediaOptimizer } from "@/components/admin/MediaOptimizer";
import { MediaManager } from "@/components/admin/MediaManager";
import { NoAccess } from "@/components/admin/NoAccess";
import { VideoManager } from "@/components/admin/VideoManager";
import { PageHead } from "@/components/admin/ui";
import { Link } from "@/i18n/navigation";
import { getAdmin } from "@/lib/admin";
import { APP_ITEMS } from "@/lib/app-catalog";
import { appPic, SITE_TILE } from "@/lib/tile-pics";
import { ARC_PARTS } from "@/lib/arc-cfg";
import { COVER_KEYS, MEDIA_SLOTS, SIGN_KEYS } from "@/lib/site-media";
import { normalizeMediaDefaults } from "@/lib/media-defaults";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

const T = {
  it: { title: "Immagini e video", lead: "Scegli cosa vuoi cambiare: le immagini del sito o i video (Home e pagine).", img: "Immagini", imgH: "Copertine, ritratti, emblemi, set 1 · 2 · 3 e Mix, foto più leggere.", vid: "Video", vidH: "Video della Home e delle pagine, set dei video (Custom, Moderno, Classico, Mix).", back: "Immagini e video", open: "Apri" },
  en: { title: "Images and video", lead: "Choose what to change: the pictures of the site or the videos (Home and pages).", img: "Images", imgH: "Covers, portraits, emblems, sets 1 · 2 · 3 and Mix, lighter photos.", vid: "Video", vidH: "Home and page videos, video sets (Custom, Modern, Classic, Mix).", back: "Images and video", open: "Open" },
  pl: { title: "Obrazy i wideo", lead: "Wybierz, co chcesz zmienić: obrazy strony czy wideo (strona główna i podstrony).", img: "Obrazy", imgH: "Okładki, portrety, emblematy, zestawy 1 · 2 · 3 i Mix, lżejsze zdjęcia.", vid: "Wideo", vidH: "Wideo strony głównej i podstron, zestawy wideo (Custom, Nowoczesny, Klasyczny, Mix).", back: "Obrazy i wideo", open: "Otwórz" },
};

/** Admin › Images and video: a first screen with two choices, then Images (MediaManager) or Video (hero videos and page videos). */
export default async function AdminMedia({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ v?: string }> }) {
  const { locale } = await params;
  const v = (await searchParams).v;
  setRequestLocale(locale);
  const { supabase, d, allowed } = await getAdmin();
  if (!allowed("media")) return <NoAccess text={d.common.noAccess} />;
  const t = T[(locale in T ? locale : "en") as keyof typeof T];
  const tabs = (
    <div className="mb-6 grid max-w-md grid-cols-3 gap-1 rounded-2xl border border-black/10 p-1 text-xs dark:border-white/15">
      {([["", t.back], ["img", t.img], ["video", t.vid]] as const).map(([k, n]) => (
        <Link key={k} href={k ? `/admin/media?v=${k}` : "/admin/media"} className={`flex min-h-9 min-w-0 items-center justify-center rounded-full px-2 text-center leading-tight ${(v ?? "") === k ? "bg-[#17151A] text-white dark:bg-[#C6A15B] dark:text-black" : "text-black/60 dark:text-white/60"}`}>{n}</Link>
      ))}
    </div>
  );
  if (v === "video") {
    const s = await getSettings();
    return (
      <>
        <PageHead title={t.vid} lead={t.vidH} />
        {tabs}
        <VideoManager locale={locale} heroVideo={s.heroVideo} videoSet={s.videoSet ?? "custom"} pageVideos={s.pageVideos ?? {}} />
      </>
    );
  }
  if (v === "img") {
    const ts = await getTranslations("Signs"), tr = await getTranslations();
    const opens = Object.fromEntries(Object.entries({ "open-images": "ImageSpread", "open-buy": "BuyOrNot", "open-season": "SeasonSpread", "open-travel": "TripMode", "open-day": "DayWhen", "open-year": "YearCards", "open-change": "SeasonChange", "open-family": "FamilyMatrix", "open-home": "HomeNumber" }).map(([k, n]) => [k, tr(`${n}.title` as "ImageSpread.title")]));
    // Every other opening and every tile is called like the tool that shows it.
    const names: Record<string, string> = {}, say = (pic: string | undefined, key: string) => { const k = pic?.replace(".", "-"); if (k && !names[k] && tr.has(key as "Hub.go")) names[k] = String(tr.raw(key as "Hub.go")).replace(/\s*\{\w+\}/g, ""); };
    for (const x of APP_ITEMS) { const [ns, k] = x.t.split("."); say(appPic(x.key), ns === "tools" ? `HovApp.today.tools.${k}.title` : ns === "more" ? `Extras.app.more.${k}.t` : `AppHub.items.${k}.t`); }
    for (const [k, pic] of Object.entries(SITE_TILE)) say(pic, `Hub.t.${k}.n`);
    for (const [k, pic] of Object.entries(ACCOUNT_PICS)) say(`tile.${pic}`, `Account.nav.${k}`);
    const covers: Record<(typeof COVER_KEYS)[number], string> = { calculators: "calculators", energies: "energies", matrixcouture: "matrixCouture", numberscouture: "numbersCouture", chart: "birthChart", chartcouture: "chartCouture", tarotcouture: "tarotCouture", numbers: "numbers", reports: "reports", help: "help", zine: "zine" };
    for (const [k, v] of Object.entries(covers)) if (tr.has(`Hub.t.${v}.n` as "Hub.go")) names[k] = tr(`Hub.t.${v}.n` as "Hub.go");
    const k3 = (locale === "en" || locale === "it" ? locale : "pl") as "pl" | "en" | "it";
    for (const [k, x] of Object.entries(DESKS)) names[`desk-${k}`] = x.name[k3];
    const n3 = { pl: 0, en: 1, it: 2 }[k3], more = { admin: ["Administracja", "Administration", "Amministrazione"], table: ["Stół na żywo", "Live table", "Tavolo dal vivo"], room: ["Pokój stołu na żywo", "Room of the live table", "Stanza del tavolo dal vivo"], door: ["Drzwi do stołu na żywo", "Door of the live table", "Porta del tavolo dal vivo"] };
    for (const [k, x] of Object.entries(more)) names[`desk-${k}`] = x[n3]!;
    // N103: «7 · Office», «7 · piece 3», «7 · hair, front».
    const part = (x: string) => (x.startsWith("top") ? `${["rzecz", "piece", "capo"][n3]} ${x.slice(3)}` : tr.has(`ArcStyle.o.${x}` as "Hub.go") ? tr(`ArcStyle.o.${x}` as "Hub.go") : ({ look: ["ogólna", "general", "generale"], board: ["tkaniny i kolory", "fabrics and colours", "tessuti e colori"], day: ["makijaż dzienny", "day make-up", "trucco giorno"], evening: ["makijaż wieczorowy", "evening make-up", "trucco sera"], front: ["włosy z przodu", "hair, front", "capelli davanti"], back: ["włosy z tyłu", "hair, back", "capelli dietro"] } as Record<string, string[]>)[x]?.[n3] ?? x);
    for (let i = 1; i <= 22; i++) for (const x of ARC_PARTS) names[`arc-${i}-${x}`] = `${i} · ${part(x)}`;
    const { data } = await supabase.from("site_media").select("key, url");
    const dr = await getDrafts(), overrides = Object.fromEntries((data ?? []).map((r) => [r.key, r.url as string]));
    for (const [k, u] of Object.entries(dr?.media ?? {})) { if (u) overrides[k] = u; else delete overrides[k]; }
    const { data: sets } = await supabase.from("site_settings").select("key, value").in("key", ["media_defaults", "media_picks"]), def = sets?.find((x) => x.key === "media_defaults"), picks = normalizeMediaPicks(sets?.find((x) => x.key === "media_picks")?.value);
    return (
      <>
        <PageHead title={d.media.title} lead={d.media.lead} />
        {tabs}
        <MediaOptimizer locale={locale} />
        <MediaManager picks={picks} slots={MEDIA_SLOTS} overrides={overrides} signNames={{ ...Object.fromEntries(SIGN_KEYS.map((s) => [s, ts(s)])), ...names, ...opens }} d={d} defaults={normalizeMediaDefaults(dr?.setting.media_defaults ?? def?.value)} />
      </>
    );
  }
  const card = (href: string, img: string, title: string, hint: string) => (
    <Link href={href} className="group relative block min-h-[220px] overflow-hidden rounded-3xl border border-black/10 bg-[#111014] text-white dark:border-white/10">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={img} alt="" className="absolute inset-0 h-full w-full object-cover opacity-55 transition duration-700 group-hover:scale-105 group-hover:opacity-70" />
      <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
      <span className="relative flex h-full min-h-[220px] flex-col justify-end p-6">
        <span className="font-display text-3xl">{title}</span>
        <span className="mt-2 max-w-sm text-sm text-white/75">{hint}</span>
        <span className="mt-4 inline-flex w-fit items-center rounded-full bg-[#C6A15B] px-4 py-2 text-xs tracking-[0.15em] text-black uppercase">{t.open} →</span>
      </span>
    </Link>
  );
  return (
    <>
      <PageHead title={t.title} lead={t.lead} />
      <div className="grid gap-4 md:grid-cols-2">
        {card("/admin/media?v=img", "/gen/v1/home/hero.jpg", t.img, t.imgH)}
        {card("/admin/media?v=video", "/media/hero/hero-trench-eclipse.jpg", t.vid, t.vidH)}
      </div>
    </>
  );
}
