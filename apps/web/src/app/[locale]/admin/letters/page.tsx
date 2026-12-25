import { getMessages, setRequestLocale } from "next-intl/server";
import { SIGNS } from "@hov/astro/zodiac";
import { LettersManager } from "@/components/admin/LettersManager";
import { NoAccess } from "@/components/admin/NoAccess";
import { PageHead } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";
import { designFor, type MailSettings } from "@/lib/emails/house-emails";
import { type Counts, type Letter, LETTERS_PAGE } from "@/lib/letters";
import { type PieceI18n, pieceText } from "@/lib/piece-i18n";
import type { PickPiece } from "@/lib/plan";
import { getSettings } from "@/lib/settings";
import { signWords } from "@/lib/sky-drafts";

export const dynamic = "force-dynamic";

/** Admin › Groups and Letters (idea B41): groups of clients that make themselves, and a Letter for each. */
export default async function AdminLetters({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ l?: string }> }) {
  const { locale } = await params, { l } = await searchParams, lg = locale as "it";
  setRequestLocale(locale);
  const { supabase, d, allowed, role } = await getAdmin(), s = await getSettings();
  if (!allowed("letters") || s.features.clientGroups === false) return <NoAccess text={d.common.noAccess} />;
  const canSend = role === "admin" || role === "shop_manager", t = LETTERS_PAGE[lg] ?? LETTERS_PAGE.en;
  const [{ data: counts }, { data: letters }, { data: pieces }, { data: cfg }, { data: day }, msgs] = await Promise.all([
    supabase.rpc("group_counts" as never),
    supabase.from("house_letters" as never).select("*").order("updated_at", { ascending: false }).limit(60),
    supabase.from("products").select("id, title, i18n, status, price, sale_price, sale_ends_at, images, category").eq("status", "available").order("created_at", { ascending: false }).limit(600),
    supabase.from("site_settings").select("value").eq("key", "emails").maybeSingle(),
    supabase.from("site_settings").select("value").eq("key", "house_letters").maybeSingle(),
    Promise.all((["pl", "en", "it"] as const).map((g) => getMessages({ locale: g }))),
  ]);
  const list = (letters ?? []) as unknown as Letter[], left = list.filter((x) => x.status !== "draft");
  const done = canSend ? await Promise.all(left.map((x) => supabase.from("house_letter_queue" as never).select("id", { count: "exact", head: true }).eq("letter_id", x.id).not("sent_at", "is", null))) : [];
  const pick: PickPiece[] = (pieces ?? []).map((r) => ({ id: r.id, title: pieceText("title", r.title, r.i18n as PieceI18n | null, lg), status: r.status, price: Number(r.price), sale: r.sale_price !== null && (!r.sale_ends_at || Date.parse(r.sale_ends_at) > Date.now()) ? Number(r.sale_price) : null, image: ((r.images ?? []) as string[])[0] ?? "", category: r.category ?? "" }));
  return (
    <>
      <PageHead title={t.title} lead={t.lead} />
      <LettersManager
        counts={(counts as unknown as Counts | null) ?? {}} letters={list} sent={Object.fromEntries(left.map((x, i) => [x.id, done[i]?.count ?? (x.status === "sent" ? x.total : 0)]))} pieces={pick}
        words={signWords({ pl: msgs[0]!, en: msgs[1]!, it: msgs[2]! })} signs={[...SIGNS]} canSend={canSend} boss={role === "admin"} openId={l}
        design={designFor("house_letter", cfg?.value as Partial<MailSettings> | null)} day={Number((day?.value as { day?: number } | null)?.day) || 80}
      />
    </>
  );
}
