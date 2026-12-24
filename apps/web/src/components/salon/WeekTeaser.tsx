import { getFormatter, getTranslations } from "next-intl/server";
import { Icon } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { getSettings } from "@/lib/settings";
import { createPublicClient } from "@/lib/supabase/public";
import { weekList } from "@/lib/week-question";
import { Avatar } from "./Avatar";
import { RichText } from "./RichText";

type Row = { id: string; body: string; author: { display_name: string; avatar_url: string | null } | null };

/** The question of this week on the first page of the Salon, with the last answers. */
export async function WeekTeaser({ locale, img }: { locale: string; img?: string | null }) {
  const [s, t, fmt] = await Promise.all([getSettings("salon"), getTranslations("WeekQuestion"), getFormatter()]);
  if (s.features.weekQuestion === false) return null;
  const w = weekList(s.weekQuestions, locale, fmt, 1)[0]!;
  const { data, count } = await (createPublicClient().from("week_answers" as never) as unknown as ReturnType<ReturnType<typeof createPublicClient>["from"]>).select("id, body, author:community_profiles(display_name, avatar_url)", { count: "exact" }).eq("week", w.week).eq("hidden", false).order("created_at", { ascending: false }).limit(2);
  const rows = (data ?? []) as unknown as Row[];
  return (
    <section className="mx-auto max-w-[1440px] hov-x pt-14 md:pt-20">
      <Link href="/salon/question" className="group relative block overflow-hidden rounded-[26px] bg-[#1A0D16] text-[#F3E9DD]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {img && <img src={img} alt="" loading="lazy" className="absolute inset-y-0 right-0 h-full w-full object-cover opacity-45 transition-transform duration-[1600ms] ease-[var(--hov-ease)] [mask-image:linear-gradient(to_left,#000_10%,transparent_85%)] group-hover:scale-[1.03] md:w-2/3 md:opacity-60" />}
        <span aria-hidden className="absolute inset-0 bg-[radial-gradient(90%_120%_at_0%_0%,rgba(110,35,64,.55),transparent_60%)]" />
        <span className="relative grid gap-9 p-6 pt-8 sm:p-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] lg:items-end lg:p-14">
          <span className="block min-w-0">
            <span className="block text-[16.5px] text-[#E7CB93]">{t("kicker")}, <span className="whitespace-nowrap">{w.dates}</span></span>
            <span className="mt-4 block font-display text-[clamp(2.2rem,6vw,4.4rem)] leading-[1] text-balance">{w.q}</span>
            <span className="mt-8 inline-flex min-h-14 items-center gap-3 rounded-full bg-[#C9A46A] px-8 text-[17px] text-[#1A0A14] transition-colors group-hover:bg-[#d8b67e]">{t("answer")}<Icon name="arrow" className="h-4 w-4" /></span>
          </span>
          {rows.length > 0 && <span className="block min-w-0 space-y-3">
            {rows.map((r) => <span key={r.id} className="flex gap-3.5 rounded-2xl bg-black/35 p-4 backdrop-blur-sm"><Avatar src={r.author?.avatar_url} name={r.author?.display_name ?? "?"} size={36} /><span className="min-w-0"><span className="block text-[14.5px] text-white/70">{r.author?.display_name ?? "—"}</span><span className="mt-0.5 line-clamp-3 text-[16.5px] leading-snug break-words"><RichText text={r.body} /></span></span></span>)}
            {(count ?? 0) > rows.length && <span className="block pt-1 text-[16px] text-white/75">{t("n", { n: count! })}</span>}
          </span>}
        </span>
      </Link>
    </section>
  );
}
