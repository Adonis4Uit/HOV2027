import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Addresses } from "@/components/mine/Addresses";
import { getSettings } from "@/lib/settings";
import { getSession } from "@/lib/supabase/server";

/** Idea B29 of N50. */
export default async function AddressesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  if ((await getSettings("acc-addresses")).features.addressBook === false) notFound();
  const { profile } = await getSession();
  return <Addresses start={{ name: profile?.full_name ?? "", phone: profile?.phone ?? "", ...((profile?.address as Record<string, string>) ?? {}) }} />;
}
