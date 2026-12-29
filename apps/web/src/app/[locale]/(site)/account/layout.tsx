import { PauseNote } from "@/components/mine/MondayAndPause";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SearchMineTop } from "@/components/account/SearchMineTop";
import { AccountNav } from "@/components/account/AccountNav";
import { AccountHeader } from "@/components/account/AccountHeader";
import { redirect } from "@/i18n/navigation";
import { pageOn } from "@/lib/places";
import { getSettings } from "@/lib/settings";
import { getSession } from "@/lib/supabase/server";
import type { Sign } from "@hov/astro/zodiac";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false } };

export default async function AccountLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { user, profile } = await getSession();
  if (!user) return redirect({ href: "/login?next=/account", locale });
  const t = await getTranslations("Account");
  const set = await getSettings();
  const lab = set.lab;
  // A section switched off in the dashboard has no page: its entry goes away too.
  const hide = [set.features.styleConsult === false && "consult", set.features.myStylePage === false && "style", set.features.colourDrawer === false && "colours", set.features.addressBook === false && "addresses", set.features.myDevices === false && "devices", set.features.memberTrash === false && "trash", set.features.privacyCentre === false && "privacy", set.features.savedAll === false && "saved", set.features.foundAll === false && "found", !pageOn("/account/tarot", set.features, set.placeOff) && "tarot", (!pageOn("/account/matrix", set.features, set.placeOff) || !(set.sections.matrix || set.sections.numerology)) && "matrix", set.features.myYear === false && "year", !pageOn("/account/venus", set.features, set.placeOff) && "venus", !pageOn("/account/closet", set.features, set.placeOff) && "closet", set.features.reminders === false && "reminders", set.features.skyLine === false && "sky", (!set.shopEnabled || !set.sections.wishlist) && "wishlist", !set.sections.community && "community", !set.sections.community && "messages", !lab.certificate && "certificates", !lab.club && "club", !set.plus.tools.sizeGuide && "size", set.features.myCalendar === false && "calendar", set.features.myYear === false && "year"].filter(Boolean) as string[];
  const ts = await getTranslations("SignsIn");
  const first = (profile?.full_name ?? user.email ?? "").split(" ")[0];
  const venus = profile?.venus_sign as Sign | null;
  const [td, tp, tcal, tclub, tcert, tcom] = await Promise.all([getTranslations("Documents"), getTranslations("Passports"), getTranslations("MyCalendar"), getTranslations("Lab.club"), getTranslations("Lab.certificate"), getTranslations("Community")]);
  const [tmv, tsav] = await Promise.all([getTranslations("MyVenus"), getTranslations("Saved")]), tmt = await getTranslations("MyTarot"), tsm = await getTranslations("Side.mine");
  const [tsky, tcl, trm] = await Promise.all([getTranslations("SkyLine"), getTranslations("Closet"), getTranslations("Remind")]);
  const [tad, tdv, tbs] = await Promise.all([getTranslations("Addresses"), getTranslations("Devices"), getTranslations("Trash")]);
  const [tms, tcd] = await Promise.all([getTranslations("MyStyle"), getTranslations("ColourDrawer")]);
  const tpv = await getTranslations("Privacy");
  const tcn = await getTranslations("StyleMine");
  const tfa = await getTranslations("FoundAll");
  const heads = {
    privacy: { title: tpv("title"), lead: tpv("lead") },
    consult: { title: tcn("title"), lead: tcn("lead") },
    style: { title: tms("title"), lead: tms("lead") },
    colours: { title: tcd("title"), lead: tcd("lead") },
    orders: { title: t("nav.orders"), lead: t("leads.orders") },
    readings: { title: t("nav.readings"), lead: t("leads.readings") },
    reports: { title: t("nav.reports"), lead: t("leads.reports") },
    wishlist: { title: t("nav.wishlist"), lead: t("leads.wishlist") },
    tarot: { title: tmt("title"), lead: tmt("lead") },
    matrix: { title: tsm("title"), lead: tsm("lead") },
    found: { title: tfa("title"), lead: tfa("lead") },
    saved: { title: tsav("title"), lead: tsav("lead") },
    closet: { title: t("nav.closet"), lead: tcl("lead") },
    reminders: { title: t("nav.reminders"), lead: trm("lead") },
    addresses: { title: tad("title"), lead: tad("lead") },
    devices: { title: tdv("title"), lead: tdv("lead") },
    trash: { title: tbs("title"), lead: tbs("lead") },
    settings: { title: t("nav.settings"), lead: t("leads.settings") },
    messages: { title: t("nav.messages"), lead: t("leads.messages") },
    size: { title: t("nav.size") }, // its form carries the explanation
    venus: { title: t("nav.venus"), lead: tmv("lead") },
    profile: { title: t("profile.title"), lead: t("profile.lead") },
    documents: { title: td("title"), lead: td("lead") },
    passports: { title: tp("title"), lead: tp("lead") },
    calendar: { title: tcal("title"), lead: tcal("lead") },
    sky: { title: tsky("title"), lead: tsky("lead") },
    club: { title: tclub("title"), lead: tclub("lead") },
    certificates: { title: tcert("mine"), lead: tcert("mineLead") },
    community: { title: tcom("title"), lead: tcom("lead") },
  };
  return (
    <section className="mx-auto max-w-[1440px] hov-x pt-8 md:pt-16">
      <AccountHeader
        kicker={t("kicker")} hello={t("hello", { name: first })} name={first} venus={venus} venusIn={venus ? t("venusIn", { sign: ts(venus) }) : null} overview={t("nav.overview")} heads={heads}
        groups={{ home: t("groups.home"), sky: t("groups.sky"), texts: t("groups.texts"), shop: t("groups.shop"), people: t("groups.people"), me: t("groups.me") }}
      />
      <PauseNote href={`/${locale}/account/settings#pause`} className="mt-6" />
      <div className="mt-7 grid grid-cols-1 gap-8 md:mt-10 lg:grid-cols-[272px_minmax(0,1fr)] lg:gap-10 xl:grid-cols-[288px_minmax(0,1fr)] xl:gap-14">
        <aside className="hov-noscrollbar min-w-0 lg:sticky lg:top-[calc(var(--hov-header-h)+1.25rem)] lg:max-h-[calc(100dvh-var(--hov-header-h)-2.5rem)] lg:self-start lg:overflow-y-auto lg:rounded-2xl">
          <AccountNav hide={hide} />
        </aside>
        <div className="min-w-0 pb-10"><SearchMineTop />{children}</div>
      </div>
    </section>
  );
}
