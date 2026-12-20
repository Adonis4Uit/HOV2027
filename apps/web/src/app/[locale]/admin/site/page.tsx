import { getTranslations, setRequestLocale } from "next-intl/server";
import { NoAccess } from "@/components/admin/NoAccess";
import { SiteEditor } from "@/components/admin/SiteEditor";
import { PageHead } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";
import { getSettings } from "@/lib/settings";
import { getAuthPages } from "@/lib/auth-pages";
import type { TextEntry } from "@/components/admin/TextsEditor";
import en from "../../../../../messages/en.json";
import it from "../../../../../messages/it.json";
import pl from "../../../../../messages/pl.json";

type Tree = { [k: string]: string | Tree };
function flat(t: Tree, p = "", out: Record<string, string> = {}) {
  for (const [k, v] of Object.entries(t)) typeof v === "string" ? (out[p + k] = v) : flat(v as Tree, `${p}${k}.`, out);
  return out;
}
/** The texts of the login, sign-up and password pages (site and HOV APP), for the «Login and account» tab. */
const AUTH_NS = ["Auth.", "HovApp.auth."];
import { FOOTER_DEFAULT, NAV_DEFAULT, NAV_EXTRA_DEFAULT, type L } from "@/lib/site-structure";

export const dynamic = "force-dynamic";

export default async function AdminSite({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { d, allowed, supabase } = await getAdmin();
  if (!allowed("site")) return <NoAccess text={d.common.noAccess} />;
  const s = await getSettings();
  const langs: L[] = ["pl", "en", "it"];
  // Default labels in every language, shown as placeholders.
  const nav: Record<string, Record<L, string>> = {};
  const footer: Record<string, Record<L, string>> = {};
  for (const l of langs) {
    const tn = await getTranslations({ locale: l, namespace: "Nav" });
    const tf = await getTranslations({ locale: l, namespace: "Footer" });
    for (const it of [...NAV_DEFAULT, ...NAV_DEFAULT.flatMap((x) => x.children ?? []), ...NAV_EXTRA_DEFAULT]) if (it.key) (nav[it.key] ??= {} as Record<L, string>)[l] = tn(it.key as Parameters<typeof tn>[0]);
    for (const c of FOOTER_DEFAULT) {
      if (c.key) (footer[c.key] ??= {} as Record<L, string>)[l] = tf(c.key as Parameters<typeof tf>[0]);
      for (const x of c.links) if (x.key) (footer[x.key] ??= {} as Record<L, string>)[l] = tf(x.key as Parameters<typeof tf>[0]);
    }
  }
  const base = { pl: flat(pl as unknown as Tree), en: flat(en as unknown as Tree), it: flat(it as unknown as Tree) };
  const { data: msgs } = await supabase.from("site_messages").select("locale, key, value").or(AUTH_NS.map((n) => `key.like.${n}%`).join(","));
  const edits: Record<string, Partial<Record<L, string>>> = {};
  for (const r of msgs ?? []) (edits[r.key] ??= {})[r.locale as L] = r.value;
  const authTexts: TextEntry[] = Object.keys(base.en).filter((k) => AUTH_NS.some((n) => k.startsWith(n))).map((key) => ({ key, base: { pl: base.pl[key] ?? "", en: base.en[key] ?? "", it: base.it[key] ?? "" }, edit: edits[key] ?? {} }));
  return (
    <>
      <PageHead title={d.siteEd.title} lead={d.siteEd.lead} />
      <SiteEditor d={d} locale={locale} defaults={{ nav, footer }} initial={{ nav: s.nav, navExtra: s.navExtra, footer: s.footer, payments: s.paymentMethods, heroVideo: s.heroVideo, videoSet: s.videoSet, pageVideos: s.pageVideos, authPages: await getAuthPages(), authTexts }} />
    </>
  );
}
