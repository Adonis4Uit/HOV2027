import { setRequestLocale } from "next-intl/server";
import { NoAccess } from "@/components/admin/NoAccess";
import { NotificationsManager, type Batch } from "@/components/admin/NotificationsManager";
import { ReminderTextsCard, type PushStats } from "@/components/admin/ReminderTextsCard";
import { StaffPushCard } from "@/components/admin/StaffPushCard";
import { PageHead } from "@/components/admin/ui";
import { TelegramCard } from "@/components/team/TelegramCard";
import { getAdmin } from "@/lib/admin";
import { getSettings } from "@/lib/settings";
import type { ReminderTexts } from "@/lib/reminder-texts";

export const dynamic = "force-dynamic";

const LEAD: Record<string, string> = {
  it: "Messaggi di House of Venus ai membri (campanella del sito), notifiche automatiche ai membri e avvisi per il team nel pannello.",
  en: "Messages from House of Venus to members (the site's bell), automatic member notifications and alerts for the team in the dashboard.",
  pl: "Wiadomości House of Venus do członków (dzwonek na stronie), automatyczne powiadomienia członków i alerty dla zespołu w panelu.",
};

export default async function AdminNotifications({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { supabase, user, d, allowed } = await getAdmin();
  if (!allowed("notifications")) return <NoAccess text={d.common.noAccess} />;
  const [{ data: batches }, { data: stats }, { data: s1 }, { data: s2 }, { data: s3 }, { data: push }, { data: mine }, settings, { data: s4 }] = await Promise.all([
    supabase.from("notification_batches").select("*").order("created_at", { ascending: false }).limit(100),
    supabase.rpc("notification_stats"),
    supabase.from("site_settings").select("value").eq("key", "notifications").maybeSingle(),
    supabase.from("site_settings").select("value").eq("key", "admin_events").maybeSingle(),
    supabase.from("site_settings").select("value").eq("key", "reminder_texts").maybeSingle(),
    supabase.rpc("push_stats" as never),
    supabase.from("admin_prefs").select("*").eq("user_id", user?.id ?? "").maybeSingle(), getSettings(),
    supabase.from("site_settings").select("value").eq("key", "telegram").maybeSingle(),
  ]);
  const tg = (s4?.value ?? {}) as { on?: boolean; detail?: boolean };
  const read = new Map(((stats ?? []) as { batch_id: number; read: number }[]).map((x) => [x.batch_id, x.read]));
  return (
    <>
      <PageHead title={d.nav.notifications ?? "Notifications"} lead={LEAD[locale] ?? LEAD.en} />
      {settings.features.staffPush !== false && settings.features.phonePush !== false && <StaffPushCard chosen={((mine as { push?: string[] | null } | null)?.push ?? []).filter(Boolean)} liveOff={(mine as { live_off?: boolean } | null)?.live_off === true} />}
      <TelegramCard cfg={{ on: tg.on !== false, detail: tg.detail === true }} className="mb-8" />
      <NotificationsManager
        batches={((batches ?? []) as Batch[]).map((b) => ({ ...b, read: read.get(b.id) ?? 0 }))}
        member={(s1?.value ?? {}) as Record<string, boolean>}
        team={(s2?.value ?? {}) as Record<string, boolean>}
        extra={<ReminderTextsCard texts={(s3?.value ?? {}) as ReminderTexts} stats={(push as unknown as PushStats | null) ?? null} />}
      />
    </>
  );
}
