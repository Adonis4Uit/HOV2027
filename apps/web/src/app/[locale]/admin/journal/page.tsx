import Image from "next/image";
import { getFormatter, setRequestLocale } from "next-intl/server";
import { StatusBadge } from "@/components/account/ui";
import { NoAccess } from "@/components/admin/NoAccess";
import { btnPrimary, Empty, PageHead } from "@/components/admin/ui";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { getAdmin } from "@/lib/admin";
import { coverOf, tr } from "@/lib/articles";

export default async function AdminJournal({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { supabase, d, allowed, lang } = await getAdmin();
  if (!allowed("journal")) return <NoAccess text={d.common.noAccess} />;
  const fmt = await getFormatter();
  const { data } = await supabase.from("articles").select("id, slug, category, cover, title, status, published_at").order("published_at", { ascending: false, nullsFirst: true });
  const now = Date.now();
  return (
    <>
      <PageHead title={d.journal.title} lead={d.journal.lead} action={<Link href="/admin/journal/new" className={btnPrimary}><Icon name="plus" className="h-4 w-4" /> {d.journal.newTitle}</Link>} />
      {!data?.length ? (
        <Empty>{d.common.none}</Empty>
      ) : (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {data.map((a) => {
            const c = coverOf(a);
            const scheduled = a.status === "published" && a.published_at && new Date(a.published_at).getTime() > now;
            return (
              <li key={a.id}>
                <Link href={`/admin/journal/${a.id}`} className="group block overflow-hidden rounded-xl border border-black/[0.06] bg-white transition hover:-translate-y-0.5 hover:shadow-md dark:border-white/10 dark:bg-white/[0.03]">
                  <div className="relative aspect-[16/10] bg-[#0C0B0D]">{c && <Image src={c} alt="" fill sizes="400px" className="object-cover" />}</div>
                  <div className="p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[10px] tracking-[0.2em] text-black/45 uppercase dark:text-white/45">{a.category}</p>
                      <StatusBadge status={scheduled ? "pending" : a.status} label={scheduled ? "⏱" : d.status[a.status as "draft" | "published"]} />
                    </div>
                    <p className="mt-2 font-display text-xl leading-snug group-hover:text-[#8A6A33]">{tr(a.title, lang)}</p>
                    <p className="mt-2 flex gap-1.5 text-[10px] uppercase">
                      {["it", "en", "pl"].map((l) => <span key={l} className={(a.title as Record<string, string>)[l] ? "text-black/60 dark:text-white/60" : "text-black/20 line-through dark:text-white/20"}>{l}</span>)}
                      {a.published_at && <span className="ml-auto text-black/45 normal-case dark:text-white/45">{fmt.dateTime(new Date(a.published_at), { dateStyle: "medium" })}</span>}
                    </p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
