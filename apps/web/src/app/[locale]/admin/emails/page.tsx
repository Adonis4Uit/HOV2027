import { setRequestLocale } from "next-intl/server";
import { EmailsManager, type MailLogRow, type MailStatus } from "@/components/admin/EmailsManager";
import { NoAccess } from "@/components/admin/NoAccess";
import { PageHead } from "@/components/admin/ui";
import { getAdmin } from "@/lib/admin";
import type { MailSettings } from "@/lib/emails/house-emails";

const LEAD: Record<string, string> = {
  pl: "Wszystkie e-maile House of Venus w trzech językach i trzech stylach: podgląd na żywo, test na twoją skrzynkę, połączenie z Resend i historia wysyłek.",
  en: "Every e-mail of House of Venus in three languages and three designs: live preview, a test to your inbox, the Resend connection and the send history.",
  it: "Tutte le email di House of Venus in tre lingue e tre stili: anteprima dal vivo, test nella tua casella, collegamento a Resend e storico degli invii.",
};

export default async function AdminEmails({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { d, allowed, supabase, role } = await getAdmin();
  if (!allowed("emails")) return <NoAccess text={d.common.noAccess} />;
  const [cfg, status, log] = await Promise.all([
    supabase.from("site_settings").select("value").eq("key", "emails").maybeSingle(),
    role === "admin" ? supabase.rpc("admin_mail_status") : Promise.resolve({ data: null }),
    supabase.from("email_log").select("id, kind, to_email, locale, design, status, error, created_at").order("created_at", { ascending: false }).limit(40),
  ]);
  return (
    <>
      <PageHead title={d.nav.emails} lead={LEAD[locale] ?? LEAD.en} />
      <EmailsManager initial={(cfg.data?.value as Partial<MailSettings>) ?? null} status={(status.data as MailStatus) ?? null} log={(log.data as MailLogRow[]) ?? []} />
    </>
  );
}
