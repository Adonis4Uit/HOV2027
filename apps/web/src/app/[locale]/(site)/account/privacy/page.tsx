import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { MyData } from "@/components/account/MyData";
import { PrivacyCentre } from "@/components/account/PrivacyCentre";
import { Link } from "@/i18n/navigation";
import { getSettings } from "@/lib/settings";

/** D42 · What House of Venus knows about a member, to download or delete piece by piece; below, the whole file and the requests. */
export default async function PrivacyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if ((await getSettings("acc-privacy")).features.privacyCentre === false) notFound();
  const [t, tm, tw] = await Promise.all([getTranslations("Privacy"), getTranslations("MyData"), getTranslations("MyWords")]);
  return (
    <>
      <PrivacyCentre />
      <section className="mt-12"><h2 className="mb-5 font-display text-3xl leading-tight">{tm("title")}</h2><MyData /></section>
      <p className="mt-10 flex flex-wrap gap-x-8 text-[16px]"><Link href="/account/words" className="inline-flex min-h-12 items-center underline underline-offset-[6px]">{tw("title")}</Link><Link href="/privacy" className="inline-flex min-h-12 items-center underline underline-offset-[6px]">{t("policy")}</Link></p>
    </>
  );
}
