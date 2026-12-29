import { EMERGENCY_OFF, normalizeAiCaps, normalizeEmergency, type AiCaps, type Emergency } from "./control";
import { draftable, readDrafts } from "@/lib/draft-keys";
import { normalizeSheets, SHEET_DEFAULT, type SheetRooms } from "./sheet";
import { normalizeTrials, type Trial } from "./trials";
import { normalizeRooms, ROOMS_DEFAULT, type TarotRooms } from "./tarot-rooms";
import { CHAT_DEFAULT, normalizeChatHelp, type ChatHelp } from "./chat-help";
import { LINKS_DEFAULT, normalizeLinks, type LinksPage } from "./links-page";
import { normalizeSkyLines, SKY_LINES, type SkyLines } from "./sky-sentence";
import { MEMBER_LOOK, type MemberLook, normalizeMemberLook } from "@/lib/my-look";
import { normalizePay, PAY_DEFAULT, type PayRule, pointsOn } from "./pay-rule";
import { LIVE_DEFAULT, type LiveCfg, normalizeLive } from "./live-cfg";
import { LIVE_PHRASES_DEFAULT, type LivePhrasesCfg, normalizeLivePhrases } from "./live-phrases";
import { normalizeStyle, STYLE_DEFAULT, type StyleCfg } from "./arc-cfg";
import { BOOK_DEFAULT, type BookCfg, normalizeBook } from "./book-cfg";
import { normalizeSignFeast, SIGN_FEAST, type SignFeastCfg, ACCOUNT_JOIN, type AccountJoinCfg, BAG_MAIL, type BagMail, CLUB_GIFTS, type ClubGiftsCfg, LOOK_PRICE, type LookPrice, normalizeAccountJoin, normalizeBagMail, normalizeClubGifts, normalizeLookPrice, normalizePointGifts, POINT_GIFTS, type PointGiftsCfg } from "./perks";
import { DELICATE_DEFAULT, normalizeDelicate, type DelicateCfg } from "./delicate";
import { AWAY_DEFAULT, dayAfter, normalizeAway, type AwayCfg } from "./away";
import { normalizeCampaigns, type Campaign } from "./campaigns";
import { type BookClub, normalizeBookClub } from "./book-club";
import { normalizeWeekQuestions, type WeekQuestions } from "./week-question";
import { normalizeJournalWeek, type JournalWeek } from "./why";
import { normalizeVintage, type VintagePlaces } from "./vintage-places";
import { normalizeReadingPaths, type ReadingPaths } from "./reading-paths-set";
import { normalizePageLook, PAGE_LOOK_DEFAULT, type PageLook } from "./page-look";
import { normalizePodcast, PODCAST_DEFAULT, type Podcast } from "./podcast";
import { MONTH_DEFAULT, normalizeMonth, type PieceMonthCfg } from "./piece-month";
import { normalizePlus, PLUS_DEFAULT, type VenusPlus } from "./venus-plus";
import { MENU_GROUPS_DEFAULT, normalizeMenuGroups, type MenuGroups } from "./menu-groups";
import { setMatrixSchool } from "./matrix-pro";
import { setMinorsVenus } from "./minor";
import { MM_DEFAULT, normalizeMobileMenu, type MobileMenuCfg } from "./mobile-menu";
import { LEGAL_DEFAULT, normalizeLegal, type LegalSettings } from "./legal";
import { normalizePageVideos, type PageVideos } from "./page-videos";
import { HEADER_DEFAULT, normalizeHeader, type HeaderStyle } from "./header-style";
import { HERO_KEYS, VIDEO_PICKS, type HeroVideoKey, type VideoPick } from "./hero-videos";
import { normalizeUserMenu, USER_MENU_DEFAULT, type UserMenu } from "./user-menu";
import { NOTICE_DEFAULT, normalizeNotices, type NoticeConfig } from "@/lib/notices";
import { normalizeTheme, THEME_DEFAULT, type SiteTheme } from "@/lib/site-themes";
import { CLIENT_NEWS_DEFAULT, normalizeClientNews, type ClientNews } from "@/lib/client-news";
import { setTints, type VenusTraits } from "@/lib/venus-traits";
import { normalizeTraits, tintsOf, TRAITS_DEFAULT } from "@/lib/venus-traits-server";
import { FEATURES_DEFAULT, normalizeFeatures, type Features } from "@/lib/features";
import { atPlace, normalizePlaceOff, type PlaceId, type PlaceOff } from "@/lib/places";
import { EXTRAS_DEFAULT, normalizeExtras, type ExtrasSettings } from "@/lib/extras";
import { TAB_SETS, type TabSet } from "@/components/icons/TabIcons";
import { LAB_DEFAULT, normalizeLab, type LabSettings } from "./lab";
import { DEEP_DEFAULT, normalizeDeep, type DeepSettings } from "./ai-prompts";
import { GEN_DEFAULT, normalizeGen, type GenSettings } from "./gen";
import { normalizeVision, VISION_DEFAULT, type VisionSettings } from "./vision-settings";
import { AI_DEFAULT, normalizeAi, type AiSettings } from "./ai-settings";
import { FOOTER_DEFAULT, NAV_DEFAULT, NAV_EXTRA_DEFAULT, normalizeMethods, PAYMENT_DEFAULT, readNav, type FooterCol, type NavItem, type PaymentMethod } from "./site-structure";
import { ACCOUNT_BLOCKS_DEFAULT, normalizeAccountBlocks, type AccountBlock } from "./account-page";
import { normalizeHome, normalizeSections, SECTIONS_DEFAULT, HOME_DEFAULT, type HomeBlock, type Sections, type ZodiacStyle } from "./sections";
import { createPublicClient } from "./supabase/public";
import { ACCESS_DEFAULT, normalizeGates, normalizeScanFree, SCAN_FREE_DEFAULT, type Gate, type ScanScreen } from "./app-access";
import { APP_OFFLINE_DEFAULT, normalizeAppOffline, type AppOffline } from "./app-offline";
import { APP_SKINS, DEFAULT_SKIN, isSkin, NEW_SKINS, SKINS_V3, SKINS_V4, type AppSkin } from "./app-skins";
import { APP_BRAND_DEFAULT, normalizeAppBrand, type AppBrand } from "./app-brand";
import { APP_AREAS_DEFAULT, normalizeAppAreas, type AppAreas } from "./app-areas";
import { APP_PROMO_DEFAULT, normalizeAppPromo, type AppPromo } from "./app-promo";
import { FILES_DEFAULT, normalizeFiles, normalizeUse, USE_DEFAULT, type FilesSettings, type FilesUse } from "./files-settings";

export type Announcement = { enabled: boolean; en?: string; pl?: string; it?: string };
export type { ReadingKind } from "./reading-kinds";
import type { ReadingKind } from "./reading-kinds";
import { SITE_URL } from "./site-url";
export { READING_KINDS } from "./reading-kinds";
/** EUR is the rate at the time of saving (kept for old readers); EURfix, when set, is the euro price chosen by hand. */
export type ReadingPrices = Record<ReadingKind, { PLN: number; EUR: number; EURfix?: number | null }>;
export type Shipping = { pl: number; eu: number; free_over: number };
export type Contact = { email: string; phone: string; address: string; instagram: string; pinterest: string; tiktok: string; facebook: string; company?: string; nip?: string; regon?: string; legal_visible?: boolean };
export type Fx = { mode: "auto" | "manual"; eur_pln: number; source: string; updated_at: string | null };
/** roles = who may use the site while it is closed (the super admin always can); default admins only. */
export type Maintenance = { enabled: boolean; pl?: string; en?: string; it?: string; roles?: string[] };
export type DockItem = { href: string; icon: string; label: { pl: string; en: string; it: string }; /** Kept in the list but not shown. */ hidden?: boolean };
/** Prices of the HOV app (/hovapp): Premium subscription and credit packs, in PLN (EUR from the rate). */
/** What a credit unlocks in the app, and what each thing costs (Premium opens them all). */
export const APP_COST_KEYS = ["selfscan", "matrix", "compat", "tarot"] as const;
export type AppCostKey = (typeof APP_COST_KEYS)[number];
export type AppPlans = { monthly: number; yearly: number; /** Euro prices chosen by hand; null = the PLN price at the day's rate. */ monthlyEur: number | null; yearlyEur: number | null; packs: { credits: number; pln: number; eur?: number | null }[]; payments: boolean; /** Credits given on the first visit. */ welcome: number; /** Credits added with each Premium purchase. */ premiumCredits: number; /** Reports of the shop included every month in Premium (0 = none; checked by the RPC `gen_order`). */ reportsPerMonth: number; costs: Record<AppCostKey, number>; /** Rule of each feature (free / Premium / credits), see lib/app-access.ts. */ gates: Record<string, Gate>; /** Scan screens shown without paying. */ scanFree: ScanScreen[] };
export const BOTTOM_TABS = ["today", "venus", "oracle", "extra", "readings", "shop", "profile"] as const;
export type BottomTab = (typeof BOTTOM_TABS)[number];
export type BottomNav = { key: BottomTab; on: boolean; /** Another of the house's icons for this tab. */ icon?: string; /** The owner's own icon (a picture in Storage). */ iconUrl?: string }[];
/** Saved order first, then any tab added since (so a new default tab appears by itself). */
export function normalizeBottomNav(v: unknown): BottomNav {
  const out: BottomNav = [];
  if (Array.isArray(v)) for (const x of v as { key?: string; on?: boolean; icon?: string; iconUrl?: string }[]) if (x && (BOTTOM_TABS as readonly string[]).includes(x.key ?? "") && !out.some((o) => o.key === x.key)) out.push({ key: x.key as BottomTab, on: x.on !== false, ...(typeof x.icon === "string" && x.icon ? { icon: x.icon } : {}), ...(typeof x.iconUrl === "string" && /^https?:\/\//.test(x.iconUrl) ? { iconUrl: x.iconUrl } : {}) });
  for (const k of BOTTOM_TABS) if (!out.some((o) => o.key === k)) out.push({ key: k, on: true });
  return out;
}
/** Sign-in with other accounts (site and app). Each provider must also be switched on in Supabase › Authentication. */
export type AuthProviders = { google: boolean; facebook: boolean; apple: boolean };
export const normalizeProviders = (v: unknown): AuthProviders => { const d = (v ?? {}) as Partial<AuthProviders>; return { google: d.google === true, facebook: d.facebook === true, apple: d.apple === true }; };
export const APP_PLANS_DEFAULT: AppPlans = { monthly: 29, yearly: 249, monthlyEur: null, yearlyEur: null, packs: [{ credits: 50, pln: 19 }, { credits: 150, pln: 49 }, { credits: 400, pln: 119 }], payments: false, welcome: 10, premiumCredits: 50, reportsPerMonth: 1, costs: { selfscan: 10, matrix: 20, compat: 10, tarot: 5 }, gates: { ...ACCESS_DEFAULT }, scanFree: [...SCAN_FREE_DEFAULT] };
export function normalizeAppPlans(v: unknown): AppPlans {
  const d = (v ?? {}) as Partial<AppPlans>;
  const n = (x: unknown, f: number) => (Number.isFinite(Number(x)) && Number(x) > 0 ? Math.round(Number(x) * 100) / 100 : f);
  const i = (x: unknown, f: number, max: number) => (Number.isFinite(Number(x)) && Number(x) >= 0 && x !== null && x !== undefined && x !== "" ? Math.min(max, Math.round(Number(x))) : f);
  const packs = Array.isArray(d.packs) ? d.packs.filter((p) => p && Number(p.credits) > 0 && Number(p.pln) > 0).slice(0, 6).map((p) => ({ credits: Math.round(Number(p.credits)), pln: n(p.pln, 1), eur: Number(p.eur) > 0 ? Math.round(Number(p.eur) * 100) / 100 : null })) : APP_PLANS_DEFAULT.packs;
  const fixEur = (v: unknown) => (Number(v) > 0 ? Math.round(Number(v) * 100) / 100 : null);
  return { monthly: n(d.monthly, APP_PLANS_DEFAULT.monthly), yearly: n(d.yearly, APP_PLANS_DEFAULT.yearly), monthlyEur: fixEur(d.monthlyEur), yearlyEur: fixEur(d.yearlyEur), packs: packs.length ? packs : APP_PLANS_DEFAULT.packs, payments: d.payments === true, welcome: i(d.welcome, APP_PLANS_DEFAULT.welcome, 500), premiumCredits: i(d.premiumCredits, APP_PLANS_DEFAULT.premiumCredits, 1000), reportsPerMonth: i(d.reportsPerMonth, APP_PLANS_DEFAULT.reportsPerMonth, 31), costs: Object.fromEntries(APP_COST_KEYS.map((k) => [k, i(d.costs?.[k], APP_PLANS_DEFAULT.costs[k], 1000)])) as Record<AppCostKey, number>, gates: normalizeGates(d.gates, d.costs as Record<string, number> | undefined), scanFree: normalizeScanFree(d.scanFree) };
}
const clamp = (v: unknown, d: number, max: number) => (Number(v) >= 1 ? Math.min(max, Math.round(Number(v))) : d);
export const normalizeAfter = (v: unknown) => ({ days: clamp((v as { days?: unknown } | null)?.days, 2, 60), hours: clamp((v as { hours?: unknown } | null)?.hours, 24, 720) });
/** Money only: nobody can buy points, and what cost points in the app comes with Premium (the same as the functions app_gate and app_order). */
function withoutPoints(p: AppPlans, r: PayRule): AppPlans {
  const gates = pointsOn(r, "app") ? p.gates : (Object.fromEntries(Object.entries(p.gates).map(([k, g]) => [k, g.mode === "credits" || g.mode === "either" ? { ...g, mode: "premium" } : g])) as AppPlans["gates"]);
  return { ...p, gates, packs: r.points ? p.packs : [] };
}
/** The HOV APP on the site: where it is linked from, and how the fitting room opens (Admin › HOV APP). */
export type HovAppSettings = { menu: boolean; banner: boolean; dock: boolean; account: boolean; bannerImage: string; mannequin: "couture" | "classic" | "scan"; ownPieces: boolean; snapshots: boolean; /** The body modelled from a photograph (GLB), offered as a third mannequin. */ scan: boolean; scanFemale: string; scanMale: string; /** Looks of the app members may choose from, and the one it opens with. */ skins: AppSkin[]; skin: AppSkin; skinPicker: boolean; /** The fitting room opens like a real one: two curtains part. */ curtain: boolean; curtainTone: "plum" | "noir" | "ivory" | "emerald"; curtainEvery: boolean; /** A picture instead of the house mark in the app logo. */ logo: string; /** The band on the app home that leads to the scanners and the fitting room. */ homeBanner: boolean; /** The realistic mannequin wears the cloth of the packshot itself (weave and print read from the photo). */ photoCloth: boolean; /** How the fitting room opens: always on the bare female mannequin in photo view ("photo"), or on the last look in 3D ("last"). */ fitOpen: "photo" | "last"; /** The counsel of Venus in the fitting room, and a look composed for each sign (slugs of pieces; empty = the house picks). */ advice: boolean; signLooks: Record<string, string[]>; /** 2 = the list of skins was saved after cobalt, garnet and pearl existed; 3 = after the pro and glass palettes; 4 = after marble, nacre, champagne, damask, linen. */ skinsV?: number; /** When the admin last set the default palette: picks made before it are ignored, so everyone gets the new default. */ skinRev: number; /** Self scanner: the new automatic one (v2) or the first one with points set by hand (classic). */ scanner: "v2" | "classic" };
const SCAN_URL = `${SITE_URL}/gen/tryon/`;
export const HOV_APP_DEFAULT: HovAppSettings = { menu: true, banner: true, dock: true, account: true, bannerImage: "", mannequin: "scan", ownPieces: true, snapshots: true, scan: true, scanFemale: SCAN_URL + "mannequin-f.glb", scanMale: SCAN_URL + "mannequin-m.glb", skins: [...APP_SKINS], skin: DEFAULT_SKIN, skinPicker: true, curtain: true, curtainTone: "plum", curtainEvery: false, logo: "", homeBanner: true, photoCloth: true, fitOpen: "photo", advice: true, signLooks: {}, scanner: "v2", skinRev: 0 };
export function normalizeHovApp(v: unknown): HovAppSettings {
  const d = (v ?? {}) as Partial<HovAppSettings>;
  return { menu: d.menu !== false, banner: d.banner !== false, dock: d.dock !== false, account: d.account !== false, bannerImage: typeof d.bannerImage === "string" ? d.bannerImage : "", mannequin: d.mannequin === "classic" ? "classic" : d.mannequin === "couture" || d.scan === false ? "couture" : "scan", ownPieces: d.ownPieces !== false, snapshots: d.snapshots !== false, scan: d.scan !== false, scanFemale: typeof d.scanFemale === "string" && d.scanFemale ? d.scanFemale : HOV_APP_DEFAULT.scanFemale, scanMale: typeof d.scanMale === "string" && d.scanMale ? d.scanMale : HOV_APP_DEFAULT.scanMale, skins: Array.isArray(d.skins) ? [...(d.skins as unknown[]).filter(isSkin), ...(Number(d.skinsV) >= 2 ? [] : NEW_SKINS.filter((k) => !(d.skins as unknown[]).includes(k))), ...(Number(d.skinsV) >= 3 ? [] : SKINS_V3.filter((k) => !(d.skins as unknown[]).includes(k))), ...(Number(d.skinsV) >= 4 ? [] : SKINS_V4.filter((k) => !(d.skins as unknown[]).includes(k)))] : [...APP_SKINS], skin: isSkin(d.skin) && Number(d.skinsV) >= 2 ? d.skin : isSkin(d.skin) && d.skin !== "venus" ? d.skin : DEFAULT_SKIN, skinPicker: d.skinPicker !== false, curtain: d.curtain !== false, curtainTone: (["plum", "noir", "ivory", "emerald"] as const).find((x) => x === d.curtainTone) ?? "plum", curtainEvery: d.curtainEvery === true, logo: typeof d.logo === "string" ? d.logo : "", homeBanner: d.homeBanner !== false, photoCloth: d.photoCloth !== false, fitOpen: d.fitOpen === "last" ? "last" : "photo", advice: d.advice !== false, signLooks: d.signLooks && typeof d.signLooks === "object" ? Object.fromEntries(Object.entries(d.signLooks as Record<string, unknown>).filter(([, v]) => Array.isArray(v)).map(([k, v]) => [k, (v as unknown[]).filter((x): x is string => typeof x === "string").slice(0, 8)])) : {}, scanner: d.scanner === "classic" ? "classic" : "v2", skinRev: Number.isFinite(Number(d.skinRev)) ? Math.max(0, Math.floor(Number(d.skinRev))) : 0 };
}
export type FloatDock = { top: boolean; orbit: boolean; install: boolean; items: DockItem[]; /** How the spheres open: a rising curve, a straight column, or a quarter circle. */ layout?: "rise" | "column" | "arc"; /** Names beside the spheres. */ labels?: boolean;
  /** Look of the spheres (lib/dock-styles SPHERE_SETS). */ sphereSet?: string;
  /** The button that opens the menu: a preset (TRIGGERS) and what the owner changed. */ trigger?: { preset?: string; shape?: string; icon?: string; anim?: string; speed?: string };
  /** How the spheres come out. */ openAnim?: "spring" | "fade" | "zoom" | "cascade"; /** Arrows on card ribbons on phones too (always on with a mouse). */ ribbonArrows?: boolean;
  /** Space in px between the opening button and the first sphere (0 = automatic for the layout). */ gap?: number;
  /** Space in px between one sphere and the next (0 = automatic). */ spacing?: number;
  /** How far the spheres bend to the left in "rise", or the radius added to "arc" (px, 0 = automatic). */ curve?: number };
export { DOCK_SPACING } from "./dock-spacing";
export const DOCK_DEFAULT: FloatDock = {
  top: true,
  orbit: true,
  install: true,
  items: [
    { href: "/shop", icon: "shop", label: { pl: "Sklep", en: "Shop", it: "Shop" } },
    { href: "/venus", icon: "venus", label: { pl: "Wenus", en: "Venus", it: "Venere" } },
    { href: "/astrology", icon: "star", label: { pl: "Astrologia", en: "Astrology", it: "Astrologia" } },
    { href: "/matrix", icon: "matrix", label: { pl: "Matryca", en: "Matrix", it: "Matrice" } },
    { href: "/journal", icon: "journal", label: { pl: "Journal", en: "Journal", it: "Journal" } },
    { href: "/social", icon: "social", label: { pl: "Social", en: "Social", it: "Social" } },
    { href: "/salon", icon: "users", label: { pl: "Salon", en: "Salon", it: "Salotto" } },
    { href: "/account/profile", icon: "moon", label: { pl: "Mój profil astralny", en: "My astral profile", it: "Mio profilo astrale" } },
    { href: "/account", icon: "account", label: { pl: "Konto", en: "Account", it: "Account" } },
  ],
};
export type Payment = { iban: string; holder: string; blik_phone: string; note: string };

export type SiteSettings = {
  /** Cookies, test notices, withdrawal, AI label, Omnibus (Admin › Legal & cookies). */
  legal: LegalSettings;
  shopEnabled: boolean;
  announcement: Announcement;
  readingPrices: ReadingPrices;
  shipping: Shipping;
  payment: Payment;
  contact: Contact;
  paymentMethods: PaymentMethod[];
  fx: Fx;
  nav: NavItem[];
  navExtra: NavItem[];
  footer: FooterCol[];
  heroVideo: HeroVideoKey;
  /** Video set: custom (choices one by one) or a style for the whole site (site_settings.video_set). */
  videoSet: VideoPick;
  pageVideos: PageVideos;
  /** Phone menu groups: open or closed at first (Admin › Menus › Top menu). */
  menuGroups: MenuGroups;
  /** Phone and tablet menu: entries with sub-menus, look, effects (Admin › Menus › Phone menu). */
  mobileMenu: MobileMenuCfg;
  /** HOV APP design and brand (admin only). */
  appBrand: AppBrand;
  sections: Sections;
  home: HomeBlock[];
  /** Blocks of the account overview, in order (Admin › Sections). */
  accountBlocks: AccountBlock[];
  pageLook: PageLook;
  zodiacStyle: ZodiacStyle;
  mobileNav: "bar" | "menu" | "choice";
  maintenance: Maintenance;
  /** Active tarot decks visitors can choose from (0 = no limit). */
  decksLimit: number;
  /** The back of the cards face down: each deck its own, or one for all. */
  cardBack: "own" | "stripes" | "frame";
  /** Floating buttons: back to top and the orbit menu (Admin › Sections). */
  floatDock: FloatDock;
  /** Look of the site header (Admin › Menus › Header look). */
  headerStyle: HeaderStyle;
  userMenu: UserMenu;
  /** As the site and the app follow them: without points when only money is accepted (setting «pay»). */
  appPlans: AppPlans;
  /** As they were saved: only for the forms of the administration. */
  appPlansSaved: AppPlans;
  pay: PayRule;
  appAreas: AppAreas;
  appPromo: AppPromo;
  appOffline: AppOffline;
  files: FilesSettings;
  filesUse: FilesUse;
  hovApp: HovAppSettings;
  /** AI vision for the scans (Admin › AI). */
  vision: VisionSettings;
  /** Text AI of the dashboard (Admin › AI › Assistant). */
  ai: AiSettings;
  /** AI generators: reports the AI writes on demand, free or paid (Admin › AI › Generators). */
  gen: GenSettings;
  /** The reports as saved: for the editors of the dashboard (with the AI switched off `gen.on` is false for everyone, and saving it would leave them off). */
  genSaved: GenSettings;
  deep: DeepSettings;
  lab: LabSettings;
  plus: VenusPlus;
  podcast: Podcast;
  /** H41: the piece of the month told in full. */ pieceMonth: PieceMonthCfg;
  /** H36: offers for a piece: the least accepted (% of the price), how long an agreed price lasts, how many tries. */ offers: { min: number; days: number; per: number };
  /** The two tarot reading rooms (Admin › Tarot rooms). */ tarotRooms: TarotRooms; /** Rooms of numerology and Matrix (N67). */ readingRooms: SheetRooms;
  /** Cosmic Hold (Admin › Venus Lab): members keep a piece aside for some hours. */
  hold: { enabled: boolean; hours: number; max: number };
  lookPrice: LookPrice;
  bagMail: BagMail;
  clubGifts: ClubGiftsCfg;
  pointGifts: PointGiftsCfg;
  accountJoin: AccountJoinCfg;
  /** «My book»: paid or free, price, offer with dates (lib/book). */
  book: BookCfg;
  /** The Matrix pack and the consultations of style: prices, what is free (lib/arc-cfg). */
  style: StyleCfg;
  /** The live table: background, minutes, hours that can be asked for (lib/live-cfg). */
  live: LiveCfg;
  /** After a reading: days before «how did it go?», hours for one more question (the database reads the same). */
  after: { days: number; hours: number };
  /** The ready words of the live table changed in the administration (lib/live-phrases). */
  livePhrases: LivePhrasesCfg;
  signFeast: SignFeastCfg;
  /** C16: the owner's own sentences of the day. */ skyLines: SkyLines;
  /** Skins and typefaces a member may choose for herself (lib/my-look.ts). */
  memberLook: MemberLook;
  authProviders: AuthProviders;
  /** The tab bar at the foot of the phone: which tabs, in which order (Admin › Sections). */
  bottomNav: BottomNav;
  /** Icon style of the phone tab bar, the same for everyone (Admin › Sections). */
  bottomIconSet: TabSet;
  /** Site skin and colour overrides (Admin › Theme Site). */
  siteTheme: SiteTheme;
  /** Pop-up notices (Admin › Pop-up notices). */
  notices: NoticeConfig;
  /** Simulated payments for the chosen test accounts (Admin › Settings and Admin › HOV APP). */
  testMode: { site: boolean; app: boolean };
  /** Admin, Control: closed for a moment (payments, AI, new accounts). */
  emergency: Emergency;
  /** Admin, Control: ceilings of the AI spending. */
  aiCaps: AiCaps;
  /** Extra features, each with a switch (Admin › HOV APP › Features). */
  features: Features;
  /** Tools switched off in one place only (Admin › 3D and interactive). */
  placeOff: PlaceOff;
  /** Settings of the extra features (Admin › Extras). */
  extras: ExtrasSettings;
  /** Colours, fabrics and silhouette of the twelve Venus signs (Admin › Venus features). */
  venusTraits: VenusTraits;
  /** Public page of the novelties (Admin › What's new). */
  clientNews: ClientNews;
  campaigns: Campaign[];
  /** The questions of the week the house wrote itself (Admin › Salon). */ weekQuestions: WeekQuestions; /** The books of the club written by the team (Admin › Salon › Book club). */ bookClub: BookClub;
  /** Help on WhatsApp and Messenger, with its hours. */ chatHelp: ChatHelp; /** Holiday mode. */ away: AwayCfg; /** Delicate questions. */ delicate: DelicateCfg;
  /** The entrance page for Instagram (/links). */ linksPage: LinksPage;
  /** Vintage near you: hidden, corrected and added places (Admin › Journal). */ vintagePlaces: VintagePlaces;
  /** The reading paths of the Journal; null = the ones of the house (Admin › Journal). */ readingPaths: ReadingPaths;
  /** Pieces with two versions at once (Admin › Pieces › Two versions). */ trials: Trial[];
  /** The word and the story of the week; null = a new one every Monday (Admin › Journal). */ journalWeek: JournalWeek;
};

/** In holiday mode the chat is closed on the same days, until the parcels leave again. */
const withAway = (c: ChatHelp, a: AwayCfg): ChatHelp => (a.on && a.places.reply ? { ...c, away: [a.from, dayAfter(a.ship, -1)] } : c);
export const DEFAULT_SETTINGS: SiteSettings = {
  shopEnabled: true,
  announcement: { enabled: false },
  readingPrices: {
    matrix: { PLN: 149, EUR: 35 },
    astral: { PLN: 149, EUR: 35 },
    numerology: { PLN: 99, EUR: 25 },
    complete: { PLN: 299, EUR: 69 },
  },
  shipping: { pl: 25, eu: 60, free_over: 1500 },
  payment: { iban: "", holder: "House of Venus", blik_phone: "", note: "" },
  fx: { mode: "auto", eur_pln: 4.3, source: "default", updated_at: null },
  paymentMethods: PAYMENT_DEFAULT,
  nav: NAV_DEFAULT,
  navExtra: NAV_EXTRA_DEFAULT,
  footer: FOOTER_DEFAULT,
  heroVideo: "still",
  videoSet: "custom",
  pageVideos: {},
  menuGroups: MENU_GROUPS_DEFAULT,
  mobileMenu: MM_DEFAULT,
  appBrand: APP_BRAND_DEFAULT,
  sections: SECTIONS_DEFAULT,
  home: HOME_DEFAULT,
  accountBlocks: ACCOUNT_BLOCKS_DEFAULT,
  pageLook: PAGE_LOOK_DEFAULT,
  zodiacStyle: "line",
  mobileNav: "choice",
  maintenance: { enabled: false },
  decksLimit: 3,
  cardBack: "own",
  floatDock: DOCK_DEFAULT,
  headerStyle: HEADER_DEFAULT,
  userMenu: USER_MENU_DEFAULT,
  appPlans: APP_PLANS_DEFAULT,
  appPlansSaved: APP_PLANS_DEFAULT,
  pay: PAY_DEFAULT,
  appAreas: APP_AREAS_DEFAULT,
  appPromo: APP_PROMO_DEFAULT,
  appOffline: APP_OFFLINE_DEFAULT,
  files: FILES_DEFAULT,
  filesUse: USE_DEFAULT,
  hovApp: HOV_APP_DEFAULT,
  vision: VISION_DEFAULT,
  ai: AI_DEFAULT,
  gen: GEN_DEFAULT,
  genSaved: GEN_DEFAULT,
  deep: DEEP_DEFAULT,
  lab: LAB_DEFAULT,
  plus: PLUS_DEFAULT,
  podcast: PODCAST_DEFAULT,
  pieceMonth: MONTH_DEFAULT,
  offers: { min: 70, days: 2, per: 3 },
  tarotRooms: ROOMS_DEFAULT,
  readingRooms: SHEET_DEFAULT,
  hold: { enabled: true, hours: 24, max: 1 },
  lookPrice: LOOK_PRICE,
  bagMail: BAG_MAIL,
  clubGifts: CLUB_GIFTS,
  pointGifts: POINT_GIFTS,
  accountJoin: ACCOUNT_JOIN,
  book: BOOK_DEFAULT,
  style: STYLE_DEFAULT,
  live: LIVE_DEFAULT,
  after: { days: 2, hours: 24 },
  livePhrases: LIVE_PHRASES_DEFAULT,
  signFeast: SIGN_FEAST,
  skyLines: SKY_LINES,
  memberLook: MEMBER_LOOK,
  authProviders: { google: false, facebook: false, apple: false },
  bottomNav: normalizeBottomNav(null),
  bottomIconSet: "classic",
  siteTheme: THEME_DEFAULT,
  notices: NOTICE_DEFAULT,
  legal: LEGAL_DEFAULT,
  testMode: { site: false, app: false },
  emergency: EMERGENCY_OFF,
  aiCaps: { on: true },
  features: FEATURES_DEFAULT,
  placeOff: [],
  extras: EXTRAS_DEFAULT,
  venusTraits: TRAITS_DEFAULT,
  clientNews: CLIENT_NEWS_DEFAULT,
  campaigns: [],
  weekQuestions: { own: {} }, bookClub: { own: {} },
  away: AWAY_DEFAULT,
  delicate: DELICATE_DEFAULT,
  chatHelp: CHAT_DEFAULT,
  linksPage: LINKS_DEFAULT,
  vintagePlaces: { off: [], own: [] },
  readingPaths: { list: null },
  trials: [],
  journalWeek: { word: null, house: null },
  contact: { email: "hov@houseofvenus.pl", phone: "", address: "Warszawa, Polska", instagram: "https://www.instagram.com/houseofvenus.pl", pinterest: "", tiktok: "https://www.tiktok.com/@houseofvenus.pl", facebook: "https://www.instagram.com/houseofvenus.pl", company: "House of Venus", nip: "PL0000000000", regon: "", legal_visible: true },
};

/** Site-wide switches, read on the server (cached, refreshed when the admin saves). */
/** All the settings. With a place (lib/places.ts), the tools switched off only there are already off in the answer. */
const int = (v: unknown, a: number, b: number, d: number) => (Number.isFinite(Number(v)) && v !== null && v !== undefined ? Math.min(b, Math.max(a, Math.round(Number(v)))) : d);
const normalizeOffers = (v: unknown) => { const o = (v ?? {}) as Record<string, unknown>; return { min: int(o.min, 10, 95, 70), days: int(o.days, 1, 14, 2), per: int(o.per, 1, 10, 3) }; };
export async function getSettings(place?: PlaceId): Promise<SiteSettings> {
  const s = await readSettings();
  if (!place || !s.placeOff.length) return s;
  return { ...s, features: atPlace(s.features, "feature", s.placeOff, [place]), plus: { ...s.plus, tools: atPlace(s.plus.tools, "plus", s.placeOff, [place]) }, lab: atPlace(s.lab, "lab", s.placeOff, [place]) };
}
async function readSettings(): Promise<SiteSettings> {
  try {
    const { data, error } = await createPublicClient().from("site_settings").select("key, value");
    if (error || !data) throw error;
    const m = Object.fromEntries(data.map((r: { key: string; value: unknown }) => [r.key, r.value]));
    // The open draft, only for the administrator looking at it (lib/drafts).
    const dr = await readDrafts(); if (dr) for (const [k, v] of Object.entries(dr.setting)) if (draftable(k)) m[k] = v;
    // The palettes of the signs, for everything that reads PALETTES and COLOURS on the server.
    const venusTraits = normalizeTraits(m.venus_traits);
    setTints(tintsOf(venusTraits));
    setMatrixSchool((m.features as Record<string, unknown> | undefined)?.matrixFamily !== false);
    setMinorsVenus((m.features as Record<string, unknown> | undefined)?.minorsVenus === true);
    return aiGate({
      shopEnabled: m.shop_enabled !== false,
      announcement: (m.announcement as Announcement) ?? DEFAULT_SETTINGS.announcement,
      readingPrices: { ...DEFAULT_SETTINGS.readingPrices, ...((m.reading_prices as ReadingPrices) ?? {}) },
      shipping: { ...DEFAULT_SETTINGS.shipping, ...((m.shipping as Shipping) ?? {}) },
      payment: { ...DEFAULT_SETTINGS.payment, ...((m.payment as Payment) ?? {}) },
      fx: { ...DEFAULT_SETTINGS.fx, ...((m.fx as Fx) ?? {}), eur_pln: Number((m.fx as Fx)?.eur_pln) || DEFAULT_SETTINGS.fx.eur_pln },
      weekQuestions: normalizeWeekQuestions(m.week_questions), bookClub: normalizeBookClub(m.book_club),
      away: normalizeAway(m.away_mode),
      delicate: normalizeDelicate(m.delicate),
      chatHelp: withAway(normalizeChatHelp(m.chat_help), normalizeAway(m.away_mode)),
      linksPage: normalizeLinks(m.links_page),
      vintagePlaces: normalizeVintage(m.vintage_places),
      readingPaths: normalizeReadingPaths(m.reading_paths),
      trials: normalizeTrials(m.trials),
      journalWeek: normalizeJournalWeek(m.journal_week),
      paymentMethods: normalizeMethods(m.payment_methods),
      nav: Array.isArray(m.nav) && m.nav.length ? readNav(m.nav as NavItem[]) : NAV_DEFAULT,
      navExtra: Array.isArray(m.nav_extra) && m.nav_extra.length ? (m.nav_extra as NavItem[]) : NAV_EXTRA_DEFAULT,
      footer: Array.isArray(m.footer) && m.footer.length ? (m.footer as FooterCol[]) : FOOTER_DEFAULT,
      heroVideo: HERO_KEYS.find((x) => x === m.hero_video) ?? "still",
      videoSet: VIDEO_PICKS.find((x) => x === m.video_set) ?? "custom",
      pageVideos: normalizePageVideos(m.page_videos),
      menuGroups: normalizeMenuGroups(m.menu_groups),
      mobileMenu: normalizeMobileMenu(m.mobile_menu),
      features: normalizeFeatures(m.features),
      placeOff: normalizePlaceOff(m.place_off),
      extras: normalizeExtras(m.extras),
      venusTraits,
      clientNews: normalizeClientNews(m.client_news),
      campaigns: normalizeCampaigns(m.campaigns),
      appBrand: normalizeAppBrand(m.app_brand),
      contact: { ...DEFAULT_SETTINGS.contact, ...((m.contact as Contact) ?? {}) },
      sections: normalizeSections(m.sections),
      home: normalizeHome(m.home_blocks),
      accountBlocks: normalizeAccountBlocks(m.account_page),
      pageLook: normalizePageLook(m.page_look),
      zodiacStyle: m.zodiac_style === "emblem" ? "emblem" : "line",
      mobileNav: (["bar", "menu", "choice"] as const).find((x) => x === m.mobile_nav) ?? "choice",
      cardBack: m.card_back === "stripes" || m.card_back === "frame" ? m.card_back : "own",
      decksLimit: Number.isFinite(Number(m.decks_limit)) && m.decks_limit !== undefined ? Math.max(0, Math.min(50, Math.round(Number(m.decks_limit)))) : 3,
      maintenance: { ...((m.maintenance as Maintenance) ?? {}), enabled: (m.maintenance as Maintenance | undefined)?.enabled === true, roles: Array.isArray((m.maintenance as Maintenance | undefined)?.roles) ? (m.maintenance as Maintenance).roles!.filter((r) => typeof r === "string").slice(0, 8) : ["admin"] },
      floatDock: normalizeDock(m.float_dock),
      headerStyle: normalizeHeader(m.header_style),
      userMenu: normalizeUserMenu(m.user_menu),
      appPlans: withoutPoints(normalizeAppPlans(m.app_plans), normalizePay(m.pay)),
      appPlansSaved: normalizeAppPlans(m.app_plans),
      pay: normalizePay(m.pay),
      appAreas: normalizeAppAreas(m.app_areas),
      appPromo: normalizeAppPromo(m.app_promo),
      appOffline: normalizeAppOffline(m.app_offline),
      files: normalizeFiles(m.files),
      filesUse: normalizeUse(m.files_use),
      hovApp: normalizeHovApp(m.hov_app),
      vision: normalizeVision(m.vision),
      ai: normalizeAi(m.ai),
      gen: normalizeGen(m.ai_gen),
      genSaved: normalizeGen(m.ai_gen),
      /** Deep readings: prompts, models, limits (Admin › AI › Deep readings). Never passed to public pages. */
      deep: normalizeDeep(m.ai_deep),
      lab: normalizeLab(m.lab),
      plus: normalizePlus(m.venus_plus),
      podcast: normalizePodcast(m.podcast),
      pieceMonth: normalizeMonth(m.piece_month),
      offers: normalizeOffers(m.offers),
      tarotRooms: normalizeRooms(m.tarot_rooms),
      readingRooms: normalizeSheets(m.reading_rooms),
      hold: normalizeHold(m.hold),
      lookPrice: normalizeLookPrice(m.look_price),
      bagMail: normalizeBagMail(m.bag_mail),
      clubGifts: normalizeClubGifts(m.club_gifts),
      pointGifts: normalizePointGifts(m.point_gifts),
      accountJoin: normalizeAccountJoin(m.account_join),
      book: normalizeBook(m.book),
      style: normalizeStyle(m.style),
      live: normalizeLive(m.live),
      after: normalizeAfter(m.after),
      livePhrases: normalizeLivePhrases(m.live_phrases),
      signFeast: normalizeSignFeast(m.sign_feast),
      skyLines: normalizeSkyLines(m.sky_lines),
      memberLook: normalizeMemberLook(m.member_look),
      authProviders: normalizeProviders(m.auth_providers),
      bottomNav: normalizeBottomNav(m.bottom_nav),
      siteTheme: normalizeTheme(m.site_theme),
      notices: normalizeNotices(m.notices),
      legal: normalizeLegal(m.legal),
      bottomIconSet: (TAB_SETS as readonly string[]).includes(String(m.bottom_icon_set)) ? (m.bottom_icon_set as TabSet) : "classic",
      emergency: normalizeEmergency(m.emergency),
      aiCaps: normalizeAiCaps(m.ai_caps),
      testMode: { site: (m.test_mode as { site?: boolean } | undefined)?.site === true, app: (m.test_mode as { app?: boolean } | undefined)?.app === true },
    });
  } catch {
    return DEFAULT_SETTINGS;
  }
}

/** The switches as they are saved, without the AI total switch applied: what an editor of the dashboard must start from (saving the others would switch the AI ones off for good). */
export async function savedFeatures(): Promise<Features> {
  const { data } = await createPublicClient().from("site_settings").select("value").eq("key", "features").maybeSingle();
  return normalizeFeatures(data?.value);
}

/** The same for the sections (the AI total switch hides the one of the reports). */
export async function savedSections(): Promise<Sections> {
  const { data } = await createPublicClient().from("site_settings").select("value").eq("key", "sections").maybeSingle();
  return normalizeSections(data?.value);
}

/** Features that need the AI: with Admin › AI «AI total» off they are off everywhere, as if they did not exist. */
export const AI_FEATURES = ["appReports", "voiceReading", "scanLive", "scanCompare", "scanCouple", "wardrobeScan", "scanHistory", "pieceStory", "voiceStory", "weeklyAudio"] as const;
/**
 * The AI total switch, applied once here for every page: `features.ai` (read by the AI parts of the site and app),
 * the generators, the AI features and the AI reports section all follow it.
 */
function aiGate(s: SiteSettings): SiteSettings {
  const on = s.ai.on !== false && !s.emergency.ai;
  const features = { ...s.features, ai: on, aiReports: on && s.gen.on !== false } as typeof s.features;
  if (on) return { ...s, features };
  for (const k of AI_FEATURES) (features as Record<string, boolean>)[k] = false;
  return { ...s, features, gen: { ...s.gen, on: false }, sections: { ...s.sections, reports: false } };
}

const px = (v: unknown, lo: number, hi: number) => (Number.isFinite(Number(v)) ? Math.min(hi, Math.max(lo, Math.round(Number(v)))) : 0);
export function normalizeDock(v: unknown): FloatDock {
  const d = (v ?? {}) as Partial<FloatDock>;
  const items = Array.isArray(d.items) ? d.items.filter((x) => x && typeof x.href === "string" && x.href.startsWith("/")).slice(0, 12) : DOCK_DEFAULT.items;
  return { top: d.top !== false, orbit: d.orbit !== false, install: d.install !== false, ribbonArrows: d.ribbonArrows === true, layout: d.layout === "column" || d.layout === "arc" ? d.layout : "rise", labels: d.labels !== false, sphereSet: typeof d.sphereSet === "string" ? d.sphereSet : "gold", trigger: d.trigger && typeof d.trigger === "object" ? d.trigger : { preset: "venus" }, openAnim: (["spring", "fade", "zoom", "cascade"] as const).find((x) => x === d.openAnim) ?? "spring", gap: px(d.gap, 0, 80), spacing: px(d.spacing, 0, 90), curve: px(d.curve, 0, 160), items: items.length ? items : DOCK_DEFAULT.items };
}

/** Euro price from the PLN price at the official rate (rounded like the database does). */
export const toEur = (pln: number, rate: number) => Math.round(pln / rate);

/** For a section page: is it switched on? (Off pages answer 404.) */
export async function sectionOn(key: keyof Sections): Promise<boolean> {
  return (await getSettings()).sections[key];
}

export function normalizeHold(v: unknown): { enabled: boolean; hours: number; max: number } {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const n = (x: unknown, d: number, lo: number, hi: number) => (Number.isFinite(Number(x)) ? Math.min(hi, Math.max(lo, Math.round(Number(x)))) : d);
  return { enabled: o.enabled !== false, hours: n(o.hours, 24, 1, 72), max: n(o.max, 1, 1, 5) };
}
