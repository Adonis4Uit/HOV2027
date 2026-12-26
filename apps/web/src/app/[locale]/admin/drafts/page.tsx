import { setRequestLocale } from "next-intl/server";
import { DraftsManager, type DraftItem } from "@/components/admin/DraftsManager";
import { NoAccess } from "@/components/admin/NoAccess";
import { PageHead } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";
import { DRAFT_SETTINGS } from "@/lib/draft-keys";
import { draftOn, draftRows } from "@/lib/drafts";
import { MEDIA_SLOTS } from "@/lib/site-media";
import en from "../../../../../messages/en.json";
import it from "../../../../../messages/it.json";
import pl from "../../../../../messages/pl.json";

export const dynamic = "force-dynamic";
const T = {
  pl: { title: "Szkic i publikacja", lead: "Przygotuj zmiany na boku, obejrzyj je na prawdziwej stronie i pokaż wszystkim naraz." },
  en: { title: "Draft and publish", lead: "Prepare the changes apart, look at them on the real site, and show them to everybody at once." },
  it: { title: "Bozza e pubblica", lead: "Prepara le modifiche a parte, guardale sul sito vero e mostrale a tutti in una volta sola." },
};
const BASE = { pl, en, it } as unknown as Record<string, Record<string, unknown>>;
const words = (key: string, lang: string) => { const v = key.split(".").reduce<unknown>((o, k) => (o && typeof o === "object" ? (o as Record<string, unknown>)[k] : undefined), BASE[lang]); return typeof v === "string" ? v : ""; };

export default async function AdminDrafts({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const L = (locale in T ? locale : "en") as keyof typeof T, { role, supabase, d } = await getAdmin();
  if (role !== "admin") return <NoAccess text={d.common.noAccess} />;
  const [on, rows] = await Promise.all([draftOn(), draftRows()]), of = (w: string) => [...new Set(rows.filter((r) => r.what === w).map((r) => r.key))].slice(0, 300);
  const [ms, ss, md] = await Promise.all([
    of("text").length ? supabase.from("site_messages").select("locale, key, value, updated_at").in("key", of("text")) : { data: [] },
    of("setting").length ? supabase.from("site_settings").select("key, updated_at").in("key", of("setting")) : { data: [] },
    of("media").length ? supabase.from("site_media").select("key, url, updated_at").in("key", of("media")) : { data: [] },
  ]);
  const src = (x: unknown) => (typeof x === "string" ? x : (x as { src?: string } | undefined)?.src ?? "");
  const items: DraftItem[] = rows.map((r) => {
    const newer = (at?: string | null) => !!at && at > r.updated_at;
    if (r.what === "text") { const m = (ms.data ?? []).find((x) => x.key === r.key && x.locale === r.lang), own = words(r.key, r.lang); return { what: r.what, key: r.key, lang: r.lang, at: r.updated_at, name: r.key, href: `/admin/content?q=${encodeURIComponent(r.key)}`, before: m?.value ?? own, after: (r.value as string | null) || own, newer: newer(m?.updated_at) }; }
    if (r.what === "media") { const m = (md.data ?? []).find((x) => x.key === r.key), slot = MEDIA_SLOTS.find((x) => x.key === r.key), first = src(slot?.original); return { what: r.what, key: r.key, lang: "", at: r.updated_at, name: slot?.label ? `${slot.group} · ${slot.label}` : r.key, href: "/admin/media?v=img", before: m?.url ?? first, after: (r.value as string | null) || first, newer: newer(m?.updated_at) }; }
    const s = DRAFT_SETTINGS[r.key]; return { what: r.what, key: r.key, lang: "", at: r.updated_at, name: s?.name[L] ?? r.key, href: s?.href ?? "/admin/site", before: "", after: "", newer: newer((ss.data ?? []).find((x) => x.key === r.key)?.updated_at) };
  });
  return <><PageHead title={T[L].title} lead={T[L].lead} /><DraftsManager on={on} items={items} /></>;
}
