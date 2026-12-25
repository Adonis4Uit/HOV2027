import { setRequestLocale } from "next-intl/server";
import { LegalManager, type ConsentStats, type LegalDocRow, type WithdrawalRow } from "@/components/admin/LegalManager";
import { NoAccess } from "@/components/admin/NoAccess";
import { PageHead } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";
import { LEGAL_SLUGS, legalTemplate, missingCompany } from "@/lib/legal-docs";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

const LEAD: Record<string, string> = {
  it: "Banner dei cookie a norma UE, pagine legali nelle tre lingue con i PDF, avvisi «fase di prova» per negozio e letture, moduli di recesso e registro dei consensi. Tutto si accende, si spegne e si modifica qui.",
  en: "EU-compliant cookie banner, legal pages in three languages with their PDFs, «test phase» notices for the shop and readings, withdrawal forms and the consent log. Everything switches on, off and is edited here.",
  pl: "Baner cookies zgodny z prawem UE, strony prawne w trzech językach z plikami PDF, komunikaty «faza testów» dla sklepu i odczytów, formularze odstąpienia i rejestr zgód. Wszystko włączasz, wyłączasz i edytujesz tutaj.",
};
const e3 = () => ({ pl: "", en: "", it: "" });

export default async function AdminLegal({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ t?: string }> }) {
  const { locale } = await params;
  const { t } = await searchParams;
  setRequestLocale(locale);
  const { d, allowed, supabase, role } = await getAdmin();
  if (!allowed("legal")) return <NoAccess text={d.common.noAccess} />;
  const since = new Date(Date.now() - 30 * 864e5).toISOString();
  const [s, pages, wd, cl] = await Promise.all([
    getSettings(),
    supabase.from("site_pages").select("slug,title,body,updated_at").in("slug", LEGAL_SLUGS.map((x) => `legal-${x}`)),
    supabase.from("withdrawals").select("id,kind,order_ref,name,email,items,note,status,admin_note,created_at,locale,order_id,sent_on,tracking,arrived_on,checked_on,state,refund,refund_currency,refunded_on,reply").order("created_at", { ascending: false }).limit(200),
    supabase.from("consent_log").select("choice,action,created_at").order("created_at", { ascending: false }).limit(5000),
  ]);
  // The orders the returns speak about (the number is written in the form: «HOV-123»).
  const nrs = [...new Set((wd.data ?? []).filter((w) => w.kind === "shop").map((w) => Number(/\d+/.exec(String(w.order_ref ?? ""))?.[0] ?? 0)).filter((n) => n > 0 && n < 2 ** 31))];
  const { data: od } = nrs.length ? await supabase.from("orders").select("id, number, total, currency, status").in("number", nrs) : { data: [] };
  const orders = Object.fromEntries((od ?? []).map((o) => [Number(o.number), { ...o, number: Number(o.number), total: Number(o.total) }]));
  const byPage = new Map((pages.data ?? []).map((p) => [String(p.slug).replace(/^legal-/, ""), p]));
  const docs: LegalDocRow[] = LEGAL_SLUGS.map((slug) => {
    const p = byPage.get(slug) as { title?: Record<string, string>; body?: Record<string, string>; updated_at?: string } | undefined;
    return { slug, title: { ...e3(), ...(p?.title ?? {}) }, body: { ...e3(), ...(p?.body ?? {}) }, tpl: legalTemplate(slug), updated: p?.updated_at ?? null };
  });
  const rows = (cl.data ?? []) as { choice: Record<string, boolean> | null; action: string; created_at: string }[];
  const consent: ConsentStats = { total: rows.length, all: 0, none: 0, custom: 0, days30: 0, byCat: {} };
  for (const r of rows) {
    const c = r.choice ?? {};
    const ks = ["p", "a", "e", "m"].map((k) => !!c[k]);
    if (ks.every(Boolean)) consent.all++; else if (!ks.some(Boolean)) consent.none++; else consent.custom++;
    if (r.created_at >= since) consent.days30++;
    (["preferences", "analytics", "external", "marketing"] as const).forEach((k, i) => { if (ks[i]) consent.byCat[k] = (consent.byCat[k] ?? 0) + 1; });
  }
  return (
    <>
      <PageHead title={d.nav.legal ?? "Legal & cookies"} lead={LEAD[locale] ?? LEAD.en} />
      <LegalManager initial={s.legal} docs={docs} missing={missingCompany(s.contact)} withdrawals={(wd.data ?? []) as WithdrawalRow[]} consent={consent} isAdmin={role === "admin"} startTab={t} orders={orders} address={[s.contact.company || "House of Venus", s.contact.address].filter(Boolean).join("\n")} />
    </>
  );
}
