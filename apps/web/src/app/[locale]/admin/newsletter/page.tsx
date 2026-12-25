import { setRequestLocale } from "next-intl/server";
import { CsvButton } from "@/components/admin/CsvButton";
import { NoAccess } from "@/components/admin/NoAccess";
import { Empty, PageHead } from "@/components/admin/ui";
import { Link } from "@/i18n/navigation";
import { getAdmin } from "@/lib/admin";
import { getSettings } from "@/lib/settings";

const GO: Record<string, string> = { pl: "Napisz List do całej listy albo do jednej grupy", en: "Write a Letter to the whole list or to one group", it: "Scrivi una Lettera a tutte o a un solo gruppo" };

export default async function AdminNewsletter({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { supabase, d, allowed } = await getAdmin();
  if (!allowed("newsletter")) return <NoAccess text={d.common.noAccess} />;
  const [{ data: list }, { data: fromProfiles }] = await Promise.all([
    supabase.from("newsletter").select("email, locale, created_at").order("created_at", { ascending: false }),
    supabase.from("profiles").select("email, locale, created_at").eq("newsletter", true),
  ]);
  const map = new Map<string, { email: string; locale: string; since: string }>();
  for (const r of [...(fromProfiles ?? []), ...(list ?? [])]) if (r.email) map.set(r.email, { email: r.email, locale: r.locale ?? "", since: String(r.created_at).slice(0, 10) });
  const rows = [...map.values()].sort((a, b) => b.since.localeCompare(a.since));
  return (
    <>
      <PageHead title={d.newsletter.title} lead={`${d.newsletter.lead} · ${rows.length}`} action={rows.length ? <CsvButton rows={rows} filename="houseofvenus-newsletter.csv" label={d.common.export} /> : undefined} />
      {allowed("letters") && (await getSettings()).features.clientGroups !== false && <p className="-mt-3 mb-6"><Link href="/admin/letters" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-black/10 bg-white px-4 text-[15px] transition-colors hover:border-[#B08D57] dark:border-white/15 dark:bg-white/[0.04]">{GO[locale] ?? GO.en}<span aria-hidden>→</span></Link></p>}
      {!rows.length ? (
        <Empty>{d.common.none}</Empty>
      ) : (
        <div className="overflow-hidden rounded-xl border border-black/[0.06] bg-white dark:border-white/10 dark:bg-white/[0.03]">
          <table className="w-full text-sm">
            <thead className="text-left text-[11px] tracking-[0.12em] text-black/45 uppercase dark:text-white/45">
              <tr><th className="px-4 py-3 font-medium">{d.common.email}</th><th className="py-3 font-medium">{d.newsletter.locale}</th><th className="px-4 py-3 text-right font-medium">{d.newsletter.since}</th></tr>
            </thead>
            <tbody className="divide-y divide-black/5 dark:divide-white/10">
              {rows.map((r) => (
                <tr key={r.email}><td className="px-4 py-2.5">{r.email}</td><td className="py-2.5 uppercase">{r.locale}</td><td className="px-4 py-2.5 text-right text-black/60 dark:text-white/60">{r.since}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
