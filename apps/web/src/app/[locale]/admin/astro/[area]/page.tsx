import { normalizeMediaPicks } from "@/lib/media-picks";
import { getDrafts } from "@/lib/drafts";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { HubHead, HubNote, HubPages, HubSwitches, SignSymbols } from "@/components/admin/AstroHub";
import { DeepManager } from "@/components/admin/DeepManager";
import { FeaturesEditor } from "@/components/admin/FeaturesEditor";
import { InteractiveManager } from "@/components/admin/InteractiveManager";
import { LoreEditor } from "@/components/admin/LoreEditor";
import { MediaManager } from "@/components/admin/MediaManager";
import { NoAccess } from "@/components/admin/NoAccess";
import { OracleEditor } from "@/components/admin/OracleEditor";
import { SheetRoomsEditor } from "@/components/admin/SheetRoomsEditor";
import { PageHead } from "@/components/admin/ui";
import { VenusTraitsEditor } from "@/components/admin/VenusTraitsEditor";
import { Link } from "@/i18n/navigation";
import { getAdmin } from "@/lib/admin";
import { ACCESS } from "@/lib/admin-i18n";
import { areaOf, DEEP_OF, HUB_TABS, type HubTab } from "@/lib/astro-hub";
import { cn } from "@/lib/cn";
import type { Deck } from "@/lib/decks";
import { signNames } from "@/lib/i18n-helpers";
import { normalizeMediaDefaults } from "@/lib/media-defaults";
import { minorSlug, RANKS, SUITS } from "@/lib/minor";
import { minorBase } from "@/lib/minor-server";
import { getSettings, savedFeatures, savedSections } from "@/lib/settings";
import { MEDIA_SLOTS, SIGN_KEYS } from "@/lib/site-media";

export const dynamic = "force-dynamic";

/** One door: ?t=set|on|3d|pages|media. Only the tabs the person may use; the data of a tab are read only when it is open. */
export default async function AdminAstroArea({ params, searchParams }: { params: Promise<{ locale: string; area: string }>; searchParams: Promise<{ t?: string; tab?: string }> }) {
  const { locale, area } = await params;
  setRequestLocale(locale);
  const a = areaOf(area);
  if (!a) notFound();
  const { supabase, d, allowed } = await getAdmin();
  if (!allowed("astro")) return <NoAccess text={d.common.noAccess} />;
  const L = (["pl", "en", "it"].includes(locale) ? locale : "en") as "pl" | "en" | "it", { t, tab: sub } = await searchParams;
  const can = Object.keys(ACCESS).filter((k) => allowed(k)), has = (...k: string[]) => k.some((x) => can.includes(x));
  const OK: Record<HubTab, boolean> = { set: a.id === "astrology" ? has("venustraits", "sections", "oracle") : has("oracle"), ai: has("ai"), on: has("options", "sections", "plus", "lab"), "3d": has("interactive"), pages: true, media: has("media") };
  const tabs = HUB_TABS.filter((k) => OK[k]), tab = tabs.find((k) => k === t) ?? tabs[0]!;

  let body: React.ReactNode = null;
  if (tab === "set" && a.id === "astrology") {
    const list = a.settings.filter((x) => can.includes(x.tab === "palette" ? "venustraits" : x.tab === "symbols" ? "sections" : "oracle")), on = list.find((x) => x.tab === sub) ?? list[0]!, [s, { signs }] = await Promise.all([getSettings(), signNames()]);
    const lk = on.tab === "secrets" ? "stylelore" : "skylore", lore = on.tab === "lore" || on.tab === "secrets" ? Object.fromEntries(((await supabase.from("site_content").select("key, value").like("key", `${lk}.%`)).data ?? []).map((r) => [r.key, r.value as Record<string, unknown>])) : {};
    body = (
      <>
        <nav className="mb-5 flex flex-wrap gap-2">{list.map((x) => <Link key={x.tab} href={`/admin/astro/astrology?t=set&tab=${x.tab}`} aria-current={x === on ? "page" : undefined} className={cn("inline-flex min-h-11 items-center rounded-full border px-4 text-[15px]", x === on ? "border-[#B08D57] bg-[#B08D57]/10" : "border-black/10 dark:border-white/15")}>{x.name[L]}</Link>)}</nav>
        {on.tab === "palette" ? <VenusTraitsEditor initial={s.venusTraits} signs={signs} /> : on.tab === "symbols" ? <SignSymbols value={s.zodiacStyle} /> : on.tab === "sheets" ? <SheetRoomsEditor initial={s.readingRooms} about={["sky"]} /> : <LoreEditor key={lk} book={lk} patches={lore} signs={signs} />}
      </>
    );
  } else if (tab === "set") {
    const [{ data }, { data: decks }, s, features] = await Promise.all([supabase.from("site_content").select("key, value"), supabase.from("tarot_decks").select("*").order("sort").order("slug"), getSettings(), savedFeatures()]);
    const patches = Object.fromEntries((data ?? []).map((r) => [r.key, r.value as Record<string, unknown>]));
    const minor = Object.fromEntries(SUITS.flatMap((x) => RANKS.map((r) => [minorSlug(x, r), { pl: minorBase(x, r, "pl"), en: minorBase(x, r, "en"), it: minorBase(x, r, "it") }])));
    body = <OracleEditor key={sub ?? ""} only={a.oracle} patches={patches} minor={minor} rooms={s.tarotRooms} sheets={s.readingRooms} d={d} decks={(decks ?? []) as Deck[]} decksLimit={s.decksLimit} cardBack={s.cardBack} features={features} />;
  } else if (tab === "ai") {
    body = <DeepManager initial={(await getSettings()).deep} scope={DEEP_OF[a.id]} />;
  } else if (tab === "on") {
    const [s, sections, features] = await Promise.all([getSettings(), savedSections(), savedFeatures()]);
    body = <div className="space-y-6"><HubSwitches area={a.id} can={can} initial={{ sections, plus: s.plus, lab: s.lab, home: s.home }} />{can.includes("options") && <FeaturesEditor initial={features} only={a.topics} />}</div>;
  } else if (tab === "3d") {
    const [s, sections, features] = await Promise.all([getSettings(), savedSections(), savedFeatures()]);
    body = <InteractiveManager initial={{ features, plus: s.plus, lab: s.lab, sections, home: s.home, off: s.placeOff }} only={a.themes} />;
  } else if (tab === "media") {
    const [ts, { data }, { data: def }] = await Promise.all([getTranslations("Signs"), supabase.from("site_media").select("key, url"), supabase.from("site_settings").select("value").eq("key", "media_defaults").maybeSingle()]);
    const picks = normalizeMediaPicks((await supabase.from("site_settings").select("value").eq("key", "media_picks").maybeSingle()).data?.value);
    const dr = await getDrafts(), over = Object.fromEntries((data ?? []).map((r) => [r.key, r.url as string]));
    for (const [k, u] of Object.entries(dr?.media ?? {})) { if (u) over[k] = u; else delete over[k]; }
    const cover = a.id === "astrology" ? ["page.astrology", "page.venus", "page.calculator"] : a.id === "numerology" ? ["page.numerology", "page.matrix"] : ["page.tarot"];
    body = <MediaManager plain picks={picks} slots={MEDIA_SLOTS.filter((x) => a.media.includes(x.group) || cover.includes(x.key)).sort((x, y) => Number(cover.includes(y.key)) - Number(cover.includes(x.key)))} overrides={over} signNames={Object.fromEntries(SIGN_KEYS.map((k) => [k, ts(k)]))} d={d} defaults={normalizeMediaDefaults(dr?.setting.media_defaults ?? def?.value)} />;
  } else body = <HubPages area={a.id} can={can} />;

  return (
    <>
      <PageHead title={a.name[L]} lead={a.lead[L]} />
      <HubHead area={a.id} tab={tab} tabs={tabs} can={can} />
      {body}
      <HubNote />
    </>
  );
}
